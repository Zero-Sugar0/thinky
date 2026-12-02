import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Choose an option in a native dropdown (select element). Give the element by ref from the snapshot, or by CSS selector.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "ref": z.string().describe("Element ref from the snapshot, e.g. e4").optional(), "selector": z.string().describe("CSS selector, if no ref").optional(), "option": z.string().describe("Text or value of the option to choose") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_select", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
