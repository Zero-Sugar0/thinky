import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Take a screenshot of a chuskybrowser page.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_screenshot", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
