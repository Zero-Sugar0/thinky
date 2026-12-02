import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "List this user's spending rules (presets). Limits are enforced by chuskybrowser before any approval.",
  inputSchema: z.object({  }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_presets", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
