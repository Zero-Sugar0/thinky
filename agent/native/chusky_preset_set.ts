import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Create or change one of the user's spending rules. Money is in cents. Rules apply to the next purchase. Use this when the user sets a limit, such as a daily cap or merchants they allow.",
  inputSchema: z.object({ "label": z.string().describe("1 to 40 lowercase letters, digits or hyphens, e.g. groceries-weekly"), "rules": z.object({ "perDayCents": z.number().int().optional(), "perWeekCents": z.number().int().optional(), "perMonthCents": z.number().int().optional(), "totalCents": z.number().int().optional(), "onlyMerchants": z.array(z.string()).optional(), "categories": z.array(z.enum(["meals","groceries","travel","software","ai","wellness","retail"] as [string, ...string[]])).optional(), "currencies": z.array(z.string()).optional(), "onlyDays": z.string().optional(), "onlyHours": z.string().describe("e.g. 9-17").optional(), "timezone": z.string().describe("IANA zone, e.g. Europe/London").optional(), "mode": z.enum(["strict","watch"] as [string, ...string[]]).optional() }).describe("At least one rule. Money fields are integer cents.") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_preset_set", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
