import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "List recorded session traces for the current user, for debugging a run.",
  inputSchema: z.object({  }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_list_traces", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
