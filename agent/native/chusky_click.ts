import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Click an element in a chuskybrowser tab by ref (e.g., e1) or CSS selector.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "ref": z.string().describe("Element ref from snapshot (e.g., e1)").optional(), "selector": z.string().describe("CSS selector (alternative to ref)").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_click", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
