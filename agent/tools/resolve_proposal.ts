import { defineTool } from "eve/tools";
import { z } from "zod";
import { requireUserId } from "../lib/principal.js";
import { resolveProposal } from "../lib/activity-internal.js";

export default defineTool({
  description:
    "Approve or decline a waiting proposal by its tag, when the owner replies with something like 'approve 7F3A' or 'decline 7F3A'. Approving runs exactly the stored action. Only call it on the owner's explicit reply.",
  inputSchema: z.object({
    tag: z.string().trim().min(4).max(12).describe("The proposal tag the owner replied with, such as 7F3A."),
    decision: z.enum(["approve", "decline"]),
  }),
  outputSchema: z.object({
    ok: z.boolean(),
    message: z.string(),
  }),
  async execute({ tag, decision }, ctx) {
    const userId = requireUserId(ctx.session.auth.current?.principalId);
    return resolveProposal({ userId, tag, decision });
  },
});
