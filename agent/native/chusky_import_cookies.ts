import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";
import { always } from "eve/tools/approval";

export default defineTool({
  description:
    "Import cookies into the current chuskybrowser session so the site stays signed in without an interactive login. Only use cookies the user gave you for an account they own. Pass the cookies as objects (name, value, domain, path, expires).",
  inputSchema: z.object({
    cookies: z
      .array(
        z.object({
          name: z.string(),
          value: z.string(),
          domain: z.string(),
          path: z.string(),
          expires: z.number().describe("Unix time in seconds; -1 for a session cookie"),
          httpOnly: z.boolean().optional(),
          secure: z.boolean().optional(),
        })
      )
      .describe("Cookies to import"),
  }),
  approval: always(),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_import_cookies", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
