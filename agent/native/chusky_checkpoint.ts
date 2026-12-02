import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Check the page for something that needs a person (a login, a CAPTCHA, a confirmation). If one is found, the tab is handed to the user and the response includes a controlUrl to send them unchanged.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "idleMs": z.number().describe("Milliseconds of inactivity before control returns to the agent").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_checkpoint", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
