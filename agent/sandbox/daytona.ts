import { Buffer } from "node:buffer";

import { Daytona, type Sandbox as DaytonaSandbox } from "@daytonaio/sdk";
import { buildWorkspacePaths, VIRTUAL_ROOT, type WorkspacePaths } from "./workspace-paths.js";
import type {
  SandboxBackend,
  SandboxBackendCreateInput,
  SandboxBackendHandle,
  SandboxBackendPrewarmInput,
  SandboxSeedFile,
  SandboxSession,
} from "eve/sandbox";

/**
 * Daytona sandbox backend for eve. Each eve session gets its own Daytona sandbox,
 * named after the session and reattached on the next turn.
 *
 * Eve always addresses files as /workspace. Some Daytona users cannot create that
 * directory, so the backend finds a root it can write to (see resolveWorkspaceRoot)
 * and maps every /workspace path onto it. The agent's tools never see the difference.
 *
 * Configuration (environment):
 * - DAYTONA_API_KEY: required. Its presence selects this backend (see sandbox.ts).
 * - DAYTONA_API_URL / DAYTONA_TARGET: optional, for a self-hosted API or a region.
 * - DAYTONA_IMAGE: optional Docker image. Without it, Daytona's default snapshot is used.
 * - DAYTONA_AUTO_STOP_MINUTES: optional idle timeout before Daytona stops a sandbox. Default 60.
 */

const DEFAULT_AUTO_STOP_MINUTES = 60;
const COMMAND_TIMEOUT_SECONDS = 600;
const QUICK_TIMEOUT_SECONDS = 60;

type SeedTable = Map<string, SandboxSeedFile[]>;

type Paths = WorkspacePaths & { root: string };

export function daytona(): SandboxBackend {
  const seeds: SeedTable = new Map();

  return {
    name: "daytona",

    async create(input: SandboxBackendCreateInput): Promise<SandboxBackendHandle> {
      const client = createClient();
      const name = sandboxNameFor(input.sessionKey);
      const existingName =
        typeof input.existingMetadata?.sandboxName === "string"
          ? (input.existingMetadata.sandboxName as string)
          : name;

      let sandbox: DaytonaSandbox | undefined;
      try {
        sandbox = await client.get(existingName);
      }
      catch {
        sandbox = undefined;
      }

      const reattached = Boolean(sandbox);
      if (sandbox) {
        if (sandbox.state !== "started") {
          await sandbox.start();
        }
      }
      else {
        sandbox = await createSandbox(client, name, input);
      }

      const paths = await pathsFor(sandbox);
      if (!reattached) {
        const templateSeeds = input.templateKey ? seeds.get(input.templateKey) : undefined;
        if (templateSeeds?.length) {
          await writeSeeds(sandbox, templateSeeds, paths.root);
        }
      }
      return createHandle(client, sandbox, input.sessionKey, existingName, paths);
    },

    async prewarm(input: SandboxBackendPrewarmInput): Promise<{ reused: boolean }> {
      // Daytona has no snapshot-per-template step here. Seed files are applied when a
      // new sandbox for this template is created, so they are kept in memory.
      if (input.bootstrap) {
        input.log?.("Daytona backend does not run sandbox bootstrap functions; skipping.");
      }
      seeds.set(input.templateKey, [...input.seedFiles]);
      return { reused: false };
    },
  };
}

function createClient(): Daytona {
  const apiKey = process.env.DAYTONA_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("DAYTONA_API_KEY is required to use the Daytona sandbox backend.");
  }

  return new Daytona({
    apiKey,
    apiUrl: process.env.DAYTONA_API_URL?.trim() || undefined,
    target: process.env.DAYTONA_TARGET?.trim() || undefined,
  });
}

async function createSandbox(
  client: Daytona,
  name: string,
  input: SandboxBackendCreateInput,
): Promise<DaytonaSandbox> {
  const autoStopInterval = Number(process.env.DAYTONA_AUTO_STOP_MINUTES) || DEFAULT_AUTO_STOP_MINUTES;
  const base = {
    name,
    labels: { ...(input.tags ?? {}), eve: "true", sessionKey: input.sessionKey },
    autoStopInterval,
  };

  const image = process.env.DAYTONA_IMAGE?.trim();
  if (image) {
    return client.create({ ...base, image }, { timeout: 300 });
  }
  return client.create(base, { timeout: 300 });
}

/**
 * Finds a directory the sandbox user can write to, for /workspace. Tries /workspace
 * directly, then /workspace via passwordless sudo, then the user's home directory.
 * Runs once per sandbox; the result is kept with the session.
 */
async function resolveWorkspaceRoot(sandbox: DaytonaSandbox): Promise<string> {
  const direct = await sandbox.process.executeCommand(
    `mkdir -p ${VIRTUAL_ROOT} && test -w ${VIRTUAL_ROOT} && echo ok`,
    undefined,
    undefined,
    QUICK_TIMEOUT_SECONDS,
  );
  if (direct.exitCode === 0) return VIRTUAL_ROOT;

  const viaSudo = await sandbox.process.executeCommand(
    `sudo -n mkdir -p ${VIRTUAL_ROOT} && sudo -n chown "$(id -u):$(id -g)" ${VIRTUAL_ROOT} && test -w ${VIRTUAL_ROOT} && echo ok`,
    undefined,
    undefined,
    QUICK_TIMEOUT_SECONDS,
  );
  if (viaSudo.exitCode === 0) return VIRTUAL_ROOT;

  const home = (await sandbox.getUserHomeDir().catch(() => undefined)) ?? "/home/daytona";
  const fallback = `${home.replace(/\/$/, "")}/workspace`;
  await runOrThrow(sandbox, `mkdir -p ${shellQuote(fallback)}`);
  return fallback;
}

async function pathsFor(sandbox: DaytonaSandbox): Promise<Paths> {
  const root = await resolveWorkspaceRoot(sandbox);
  const home = (await sandbox.getUserHomeDir().catch(() => undefined)) ?? "/home/daytona";
  return { ...buildWorkspacePaths(root, home), root };
}

function createHandle(
  client: Daytona,
  sandbox: DaytonaSandbox,
  sessionKey: string,
  sandboxName: string,
  paths: Paths,
): SandboxBackendHandle {
  return {
    session: buildSession(sandbox, sessionKey, paths),
    useSessionFn: async () => buildSession(sandbox, sessionKey, paths),
    async captureState() {
      return {
        backendName: "daytona",
        metadata: { sandboxName },
        sessionKey,
      };
    },
    async delete() {
      await client.delete(sandbox);
    },
    async stop() {
      await sandbox.stop();
    },
    async shutdown() {
      try {
        await sandbox.stop();
      }
      catch {
        // Process-wide shutdown continues even when a sandbox is already gone.
      }
    },
  };
}

function buildSession(sandbox: DaytonaSandbox, sessionKey: string, paths: Paths): SandboxSession {
  const exec = (command: string, cwd: string | undefined, env: Record<string, string> | undefined) =>
    sandbox.process.executeCommand(
      `bash -lc ${shellQuote(paths.command(command))}`,
      cwd ? paths.real(cwd) : paths.root,
      env,
      COMMAND_TIMEOUT_SECONDS,
    );

  return {
    id: sessionKey,
    description: `Daytona sandbox ${sandbox.id} (${VIRTUAL_ROOT} at ${paths.root})`,

    resolvePath(path: string) {
      return paths.virtual(paths.real(path));
    },

    async run({ command, workingDirectory, env }) {
      const response = await exec(command, workingDirectory, env);
      return { exitCode: response.exitCode, stdout: response.result ?? "", stderr: "" };
    },

    async spawn({ command, workingDirectory, env }) {
      // Runs to completion and exposes its output as a process handle. Long-running
      // servers need a Daytona session; this backend does not manage them yet.
      const response = await exec(command, workingDirectory, env);
      const output = Buffer.from(response.result ?? "");
      return {
        pid: undefined,
        stdout: bytesStream(output),
        stderr: bytesStream(Buffer.alloc(0)),
        wait: async () => ({ exitCode: response.exitCode }),
        kill: async () => {},
      };
    },

    async readFile({ path }) {
      return bytesStream(await sandbox.fs.downloadFile(paths.real(path)));
    },

    async readBinaryFile({ path }) {
      return new Uint8Array(await sandbox.fs.downloadFile(paths.real(path)));
    },

    async readTextFile({ path, startLine, endLine }) {
      const text = (await sandbox.fs.downloadFile(paths.real(path))).toString("utf8");
      if (startLine === undefined && endLine === undefined) return text;
      const lines = text.split("\n");
      return lines.slice((startLine ?? 1) - 1, endLine ?? lines.length).join("\n");
    },

    async writeFile({ path, content }) {
      await writeBytes(sandbox, paths.real(path), await readStream(content));
    },

    async writeBinaryFile({ path, content }) {
      await writeBytes(sandbox, paths.real(path), Buffer.from(content));
    },

    async writeTextFile({ path, content }) {
      await writeBytes(sandbox, paths.real(path), Buffer.from(content, "utf8"));
    },

    async setNetworkPolicy() {
      // Daytona sets egress policy when the sandbox is created. Changing it mid-session is not supported here.
    },

    async removePath({ path, force, recursive }) {
      const flags = [force ? "-f" : "", recursive ? "-r" : ""].filter(Boolean).join(" ");
      await runOrThrow(sandbox, `rm ${flags} ${shellQuote(paths.real(path))}`.replace(/\s+/g, " "));
    },
  } as SandboxSession;
}

async function writeBytes(sandbox: DaytonaSandbox, path: string, bytes: Buffer): Promise<void> {
  const dir = path.slice(0, path.lastIndexOf("/")) || "/";
  await runOrThrow(sandbox, `mkdir -p ${shellQuote(dir)}`);
  await sandbox.fs.uploadFile(bytes, path, COMMAND_TIMEOUT_SECONDS);
}

async function writeSeeds(sandbox: DaytonaSandbox, files: SandboxSeedFile[], root: string): Promise<void> {
  for (const file of files) {
    const path = file.path.startsWith("/") ? file.path.replace(VIRTUAL_ROOT, root) : `${root}/${file.path}`;
    const bytes = typeof file.content === "string" ? Buffer.from(file.content, "utf8") : Buffer.from(file.content);
    await writeBytes(sandbox, path, bytes);
  }
}

async function runOrThrow(sandbox: DaytonaSandbox, command: string): Promise<string> {
  const response = await sandbox.process.executeCommand(command, undefined, undefined, COMMAND_TIMEOUT_SECONDS);
  if (response.exitCode !== 0) {
    throw new Error(`Daytona command failed (${response.exitCode}): ${command}\n${response.result ?? ""}`);
  }
  return response.result ?? "";
}

function sandboxNameFor(sessionKey: string): string {
  const safe = sessionKey.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  return `eve-${safe}`.slice(0, 63);
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

async function readStream(content: ReadableStream<Uint8Array> | Uint8Array | string): Promise<Buffer> {
  if (typeof content === "string") return Buffer.from(content, "utf8");
  if (content instanceof Uint8Array) return Buffer.from(content);

  const chunks: Uint8Array[] = [];
  const reader = content.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

function bytesStream(bytes: Buffer): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (bytes.length > 0) controller.enqueue(new Uint8Array(bytes));
      controller.close();
    },
  });
}
