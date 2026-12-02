import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Attach one of the user's spending rules to one of their cards (default: the first card).",
  inputSchema: z.object({ "label": z.string().describe("The rule's label"), "cardId": z.string().describe("Which stored card").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_preset_attach", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
