import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Pull structured data from the page as JSON. Give a schema describing the fields you want and get the extracted values back. Prefer this to reading the whole snapshot when you only need specific fields.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "schema": z.record(z.string(), z.unknown()).describe("JSON Schema of the fields to extract").optional(), "kinds": z.array(z.string()).describe("Optional kinds of content to look at, e.g. [\"links\",\"tables\"]").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_extract", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
