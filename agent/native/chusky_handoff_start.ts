import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Hand a tab to the human for a login, a CAPTCHA or a check. Returns a controlUrl: send it to the user only, unchanged. The agent must not act on the tab until the handoff is released.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "reason": z.string().describe("Shown to the user, e.g. \"Sign in to your bank\"").optional(), "idleMs": z.number().describe("Milliseconds of inactivity before control returns to the agent").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_handoff_start", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
