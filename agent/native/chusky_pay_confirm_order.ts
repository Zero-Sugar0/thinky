import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";
import { always } from "eve/tools/approval";

export default defineTool({
  description: "Record the merchant order after the checkout has finished. The order counts as complete only after this call. Pass orderId from the store confirmation page, or confirmedWithoutOrderId true only when the store shows no order number.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "attachmentId": z.string().describe("From chusky_pay_arm"), "orderId": z.string().describe("The order number the store shows").optional(), "confirmedWithoutOrderId": z.boolean().describe("true only when the store shows no order number").optional() }),
  approval: always(),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_pay_confirm_order", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
