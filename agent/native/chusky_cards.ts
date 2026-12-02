import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "List the cards stored for this user (brand, last4, expiry). Card numbers are never returned.",
  inputSchema: z.object({  }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_cards", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
