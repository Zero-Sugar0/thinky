import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";
import { always } from "eve/tools/approval";

export default defineTool({
  description: "Shop for the user at real stores through chuskybrowser: products, food delivery, table reservations (action reserve) and flights (action book). Pass the shopper's words in ask. Pass product_id or store_id only when the user picked one from a previous result. Set confirm true only when the user said yes to the cart. The response has links for the user: send them exactly as given, never change or summarise them. Read status: needs_input (ask the user, or show the cart), needs_card (the user must add a card from the link first), approval_sent (the user must approve on their device from the link), placing (approved, the order is going through), order_placed (done), declined (not bought; reply says why). A purchase above $100 is refused. If total_changed is true, the price changed after the user said yes: show the new total and ask again before anything else. Never confirm on the user's behalf.",
  inputSchema: z.object({ "ask": z.string().describe("What the user said, in their own words (max 2000 characters)"), "threadId": z.string().describe("The chat, so one purchase stays in one chat (max 128 characters)").optional(), "confirm": z.boolean().describe("true only when the user said yes to the cart or asks to check out").optional(), "new_order": z.boolean().describe("true only when the user drops the cart to start a new order").optional(), "product_id": z.string().describe("The product the user picked from the last result").optional(), "store_id": z.string().describe("The store the user picked from the last result").optional() }),
  approval: always(),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_buy", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
