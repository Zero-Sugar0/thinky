import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Wait until an element appears on the page, or for a fixed time. Use after an action that loads new content.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "selector": z.string().describe("CSS selector to wait for").optional(), "timeout": z.number().describe("Milliseconds to wait before giving up").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_wait", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
