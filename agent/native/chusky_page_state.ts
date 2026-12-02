import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Describe the current page: url, title, whether it is loading, and whether a person has control of the tab.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier") }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_page_state", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
