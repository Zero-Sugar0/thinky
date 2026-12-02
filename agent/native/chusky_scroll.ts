import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Scroll a chuskybrowser page.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "direction": z.enum(["up","down","left","right"] as [string, ...string[]]), "amount": z.number().describe("Pixels to scroll").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_scroll", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
