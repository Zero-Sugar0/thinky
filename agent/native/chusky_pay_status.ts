import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Read a payment attachment. approvalUrl appears once a card request is paused: send it to the user unchanged. phase is idle, pending or completed.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "attachmentId": z.string().describe("From chusky_pay_arm") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_pay_status", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
