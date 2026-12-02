import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Attach a file to a file input on the page. The file must already be in the server uploads folder; give its name or path inside that folder. Target the input by ref from the snapshot, or by CSS selector.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "path": z.string().describe("File name or path inside the server uploads folder"), "ref": z.string().describe("Element ref of the file input").optional(), "selector": z.string().describe("CSS selector of the file input, if no ref").optional(), "timeout": z.number().describe("Milliseconds to wait for the input").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_upload", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
