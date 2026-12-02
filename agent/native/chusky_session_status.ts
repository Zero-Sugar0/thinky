import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Check what is still open for the current user: the tab ids to continue with, their URLs and titles, who holds each tab, and when the idle session closes. Use this after a restart or a dropped connection, before opening new tabs.",
  inputSchema: z.object({  }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_session_status", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
