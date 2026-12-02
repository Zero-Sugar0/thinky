import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "The test card to type into a checkout for one of this user's stored cards: the card number, security code and expiry that match the card that pays. The real card number is never returned. Use the same cardId as chusky_pay_arm.",
  inputSchema: z.object({ "cardId": z.string().describe("Which stored card; omit for the first one. Pass the same cardId to chusky_pay_arm.").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_card_placeholder", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
