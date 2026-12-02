import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Get a live view link for a tab so the user can watch it. Set control to true to let the user click and type too (the agent is paused on the tab until released). Send the url to the user only, unchanged. Needs CHUSKY_ACCESS_KEY on the server.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "control": z.boolean().describe("true to let the user control the tab").optional(), "ttlSeconds": z.number().describe("How long the link stays valid, in seconds").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_viewer_link", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
