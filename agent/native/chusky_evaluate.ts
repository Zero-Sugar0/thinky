import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Execute JavaScript in a chuskybrowser tab's page context. Returns the result of the expression. Use for injecting scripts, reading page state, or calling web app APIs.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "expression": z.string().describe("JavaScript expression to evaluate in the page context") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_evaluate", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
