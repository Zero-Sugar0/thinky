import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Show how many bytes the current user's traffic has used through the proxy, and how many requests.",
  inputSchema: z.object({  }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_proxy_usage", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
