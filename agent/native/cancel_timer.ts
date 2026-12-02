import { defineTool } from "eve/tools";
import { z } from "zod";
import { requireUserId } from "../lib/principal.js";
import { cancelTimer } from "../lib/timers-internal.js";

export default defineTool({
  description: "Cancel a scheduled wake-up or reminder by its tag. Use it when the work is finished or no longer needed.",
  inputSchema: z.object({
    tag: z.string().trim().min(4).max(12).describe("The timer tag returned when it was set, such as 7F3A."),
  }),
  outputSchema: z.object({
    ok: z.boolean(),
    message: z.string(),
  }),
  async execute({ tag }, ctx) {
    const userId = requireUserId(ctx.session.auth.current?.principalId);
    return cancelTimer({ userId, tag });
  },
});
