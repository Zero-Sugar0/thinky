import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";
import { always } from "eve/tools/approval";

export default defineTool({
  description: "Stop paying on a tab. Any paused card request that is not yet approved is cancelled.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "attachmentId": z.string().describe("From chusky_pay_arm") }),
  approval: always(),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_pay_disarm", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
