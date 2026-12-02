import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Get accessibility snapshot of a chuskybrowser page with element refs (e1, e2, etc.) for interaction, plus a visual screenshot. Large pages are truncated with pagination links preserved at the bottom. If the response includes hasMore=true and nextOffset, call again with that offset to see more content.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "offset": z.number().describe("Character offset for paginated snapshots. Use nextOffset from a previous truncated response.").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_snapshot", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
