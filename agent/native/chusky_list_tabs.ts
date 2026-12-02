import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "List all open Chusky tabs for the current session.",
  inputSchema: z.object({  }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_list_tabs", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
