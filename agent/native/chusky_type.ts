import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Type text into an element in a chuskybrowser tab.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "ref": z.string().describe("Element ref from snapshot (e.g., e2)").optional(), "selector": z.string().describe("CSS selector (alternative to ref)").optional(), "text": z.string().describe("Text to type"), "pressEnter": z.boolean().describe("Press Enter after typing").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_type", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
