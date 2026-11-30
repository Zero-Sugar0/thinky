import { z } from "zod";
import { approveProposal, declineProposal } from "~~/server/utils/proposals";
import { requireSessionUserId } from "~~/server/utils/session";

const bodySchema = z.object({ decision: z.enum(["approve", "decline"]) });

/** The Activity panel's Approve and Decline buttons. */
export default defineEventHandler(async (event) => {
  const userId = await requireSessionUserId(event);
  const id = getRouterParam(event, "id");
  if (!id) throw createError({ statusCode: 400, statusMessage: "Proposal ID required" });

  const body = await readValidatedBody(event, bodySchema.parse);
  return body.decision === "approve"
    ? approveProposal(userId, id)
    : declineProposal(userId, id);
});
