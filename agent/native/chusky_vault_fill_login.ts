import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Fill a saved login into the sign-in form on the current tab. The password goes straight into the page and is never returned to you. Works on the page's own sign-in form only; refuses any page outside the login's allowed sites. If the site asks for a verification code, returns status 'needs_code' and the person must enter it in the live view before you continue.",
  inputSchema: z.object({ "tabId": z.string().describe("Tab identifier"), "loginId": z.string().describe("Login id from chusky_vault_list_logins"), "submit": z.boolean().describe("Press Enter after the password is filled").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_vault_fill_login", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
