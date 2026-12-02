import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";
import { always } from "eve/tools/approval";

export default defineTool({
  description: "Delete a saved site login for this user.",
  inputSchema: z.object({ "loginId": z.string().describe("Login id from chusky_vault_list_logins") }),
  approval: always(),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_vault_delete_login", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
