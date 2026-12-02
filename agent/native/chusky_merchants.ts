import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Check whether chuskybrowser can pay at a store before sending the user there. supported is true (a real purchase went through), false (cannot pay there) or null (not known yet). For direct merchants such as DoorDash, link_status shows whether the user still has to connect.",
  inputSchema: z.object({ "kind": z.string().describe("e.g. catalog or direct").optional(), "q": z.string().describe("Part of a store name or domain (max 100 characters)").optional(), "limit": z.number().int().describe("1 to 100").optional(), "cursor": z.string().describe("next_cursor from the previous page").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_merchants", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
