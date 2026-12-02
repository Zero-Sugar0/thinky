import { defineTool } from "eve/tools";
import { z } from "zod";
import { NATIVE_TOOLS } from "../native/registry.js";
import { isStandardSchema } from "../native/types.js";

/**
 * Runs a native tool by name. Arguments are validated against the tool's schema, so
 * read it with find_native_tool first.
 */
export default defineTool({
  description:
    "Run a native Thinky tool found with find_native_tool. Pass the tool's `name` and an `arguments` object that matches the schema returned by find_native_tool. Invalid arguments are returned with the validation issues so you can fix them.",
  inputSchema: z.object({
    name: z.string().trim().min(1).max(100),
    arguments: z.record(z.string(), z.unknown()).default({}),
  }),
  outputSchema: z.object({
    ok: z.boolean(),
    result: z.unknown().optional(),
    error: z.string().optional(),
    issues: z.unknown().optional(),
  }),
  async execute({ name, arguments: args }, ctx) {
    const entry = NATIVE_TOOLS[name];
    if (!entry) {
      return { ok: false, error: `No native tool named "${name}". Search with find_native_tool.` };
    }
    // Approval gates run inside Eve for tools it calls itself. A native tool is called here,
    // so a gated tool is refused and the owner has to approve it through a proposal instead.
    if (entry.tool.approval) {
      return {
        ok: false,
        error: `${name} needs the owner's approval. Create a proposal with propose_action and let the owner approve it.`,
      };
    }

    let input: unknown = args;
    if (isStandardSchema(entry.tool.inputSchema)) {
      const validated = (await entry.tool.inputSchema["~standard"].validate(args)) as {
        value?: unknown;
        issues?: unknown;
      };
      if (validated.issues) {
        return { ok: false, error: "The arguments do not match the schema.", issues: validated.issues };
      }
      input = validated.value;
    }

    try {
      const run = entry.tool.execute as unknown as (input: unknown, context: unknown) => Promise<unknown>;
      const result = await run(input, ctx);
      return { ok: true, result };
    }
    catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : `${name} failed.` };
    }
  },
});
