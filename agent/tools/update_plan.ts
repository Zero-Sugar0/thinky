import { defineTool } from "eve/tools";
import { z } from "zod";

/**
 * Shows the owner a plan for a multi-step task and its live progress. The agent calls it
 * again whenever a step starts or finishes. The chat renders the latest plan.
 */
export default defineTool({
  description:
    "Show the owner a plan for a task with three or more steps, and its progress. Call it once with every step pending, then call it again each time a step starts or finishes, with exactly one step running at a time. Keep each step title short and concrete.",
  inputSchema: z.object({
    title: z.string().trim().min(1).max(120),
    steps: z.array(z.object({
      title: z.string().trim().min(1).max(160),
      status: z.enum(["pending", "running", "done", "blocked"]),
    })).min(1).max(12),
  }),
  outputSchema: z.object({ ok: z.literal(true) }),
  async execute() {
    return { ok: true as const };
  },
});
