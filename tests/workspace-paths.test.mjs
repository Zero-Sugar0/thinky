import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWorkspacePaths } from "../agent/sandbox/workspace-paths.ts";

const home = "/home/daytona";

test("keeps /workspace when the sandbox can use it directly", () => {
  const p = buildWorkspacePaths("/workspace", home);
  assert.equal(p.real("/workspace/app/main.py"), "/workspace/app/main.py");
  assert.equal(p.command("cd /workspace && ls"), "cd /workspace && ls");
});

test("maps /workspace paths onto the home fallback", () => {
  const p = buildWorkspacePaths("/home/daytona/workspace", home);
  assert.equal(p.real("/workspace/images/a.png"), "/home/daytona/workspace/images/a.png");
  assert.equal(p.real("notes.md"), "/home/daytona/workspace/notes.md");
  assert.equal(p.real("$HOME/projects/x"), "/home/daytona/projects/x");
  assert.equal(p.real("/tmp/x"), "/tmp/x");
});

test("rewrites /workspace in commands only at path boundaries", () => {
  const p = buildWorkspacePaths("/home/daytona/workspace", home);
  assert.equal(p.command("cd /workspace && python app.py"), "cd /home/daytona/workspace && python app.py");
  assert.equal(p.command("cat '/workspace/a.txt'"), "cat '/home/daytona/workspace/a.txt'");
  assert.equal(p.command("echo /workspaces-are-not-this"), "echo /workspaces-are-not-this");
});

test("maps real paths back to the virtual root for the agent", () => {
  const p = buildWorkspacePaths("/home/daytona/workspace", home);
  assert.equal(p.virtual("/home/daytona/workspace/images/a.png"), "/workspace/images/a.png");
  assert.equal(p.virtual("/tmp/x"), "/tmp/x");
});
