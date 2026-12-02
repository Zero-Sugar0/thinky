import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Close cookie banners, pop-ups and overlays that cover the page.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "maxClicks": z.number().int().describe("Most close or accept clicks to make").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_dismiss_overlays", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
