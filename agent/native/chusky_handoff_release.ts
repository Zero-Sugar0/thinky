import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Return control of a tab to the agent after a handoff.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_handoff_release", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
