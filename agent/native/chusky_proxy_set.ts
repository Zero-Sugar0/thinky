import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Choose where the current user's traffic exits: a two-letter country (for example us or gb), optional state, city or zip, and how long one IP is kept (1 to 1440 minutes). Applies to the next session the user opens. Send no fields to go back to the default.",
  inputSchema: z.object({ "country": z.string().describe("Two-letter country code.").optional(), "state": z.string().optional(), "city": z.string().optional(), "zip": z.string().optional(), "sessionDurationMinutes": z.number().int().optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_proxy_set", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
