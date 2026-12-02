import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";
import { always } from "eve/tools/approval";

export default defineTool({
  description: "Start storing the user's card with chuskybrowser. Returns has_card when a card is already stored (nothing to do), otherwise a vault link. Send the link to the user unchanged. The user enters the card on chuskybrowser's page. Card numbers never pass through this tool.",
  inputSchema: z.object({ "addAnother": z.boolean().describe("true to add a second card for this user").optional() }),
  approval: always(),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_card_enrol", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
