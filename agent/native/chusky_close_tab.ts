import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Close a chuskybrowser browser tab.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_close_tab", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
