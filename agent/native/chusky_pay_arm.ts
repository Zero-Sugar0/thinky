import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";
import { always } from "eve/tools/approval";

export default defineTool({
  description: "Pay on this tab with the user's own card. Arms payment on the page: when the checkout sends its card request, it is paused until the user approves on their device with their passkey. The user never gives the card number, and the agent never sees it. Returns attachmentId; then call chusky_pay_status to get the approval link to send to the user.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier of the checkout page"), "merchant": z.string().describe("Store name, shown on the approval screen (max 120 characters)"), "amount": z.number().int().describe("Most the user can be charged, in minor units (cents). 2306 is $23.06"), "currency": z.string().describe("Lowercase ISO 4217 code, e.g. usd"), "checkoutOrigin": z.string().describe("https origin of the checkout page, e.g. https://shop.example.com").optional(), "cardId": z.string().describe("Which stored card to use; omit for the first one").optional() }),
  approval: always(),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_pay_arm", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
