import { z } from "zod";
import { declineProposal, approveProposal, findWaitingProposalByTag } from "~~/server/utils/proposals";
import { requireInternalRequest } from "~~/server/utils/internal-api";

const bodySchema = z.object({
  userId: z.string().trim().min(1),
  tag: z.string().trim().min(4).max(12),
  decision: z.enum(["approve", "decline"]),
});

/** Resolves a proposal the owner replied to in chat, by its tag, such as "approve 7F3A". */
export default defineEventHandler(async (event) => {
  requireInternalRequest(event);
  const body = await readValidatedBody(event, bodySchema.parse);

  const proposal = await findWaitingProposalByTag(body.userId, body.tag);
  if (!proposal) {
    return { ok: false, message: `No waiting proposal has the tag ${body.tag.toUpperCase()}.` };
  }

  return body.decision === "approve"
    ? approveProposal(body.userId, proposal.id)
    : declineProposal(body.userId, proposal.id);
});
