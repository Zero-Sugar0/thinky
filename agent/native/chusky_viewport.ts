import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Set the page size in pixels, for example to check a mobile or desktop layout.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "width": z.number().int().describe("Width in pixels"), "height": z.number().int().describe("Height in pixels") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_viewport", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
