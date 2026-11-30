import { z } from "zod";
import { recordActivity, activityTag } from "~~/server/utils/agent-activity";
import { requireInternalRequest } from "~~/server/utils/internal-api";

const bodySchema = z.object({
  userId: z.string().trim().min(1),
  kind: z.enum(["proposal"]),
  status: z.enum(["waiting"]),
  source: z.string().trim().max(50).default("agent"),
  toolkit: z.string().trim().max(100).nullable().optional(),
  title: z.string().trim().min(1).max(200),
  detail: z.string().max(1000).default(""),
  payload: z.object({
    toolSlug: z.string().trim().min(1).max(200),
    arguments: z.record(z.string(), z.unknown()).default({}),
  }),
});

/** The agent records a proposal for an action that needs the owner's yes. It never runs the action itself. */
export default defineEventHandler(async (event) => {
  requireInternalRequest(event);
  const body = await readValidatedBody(event, bodySchema.parse);

  const id = await recordActivity(body);
  if (!id) {
    throw createError({ statusCode: 500, statusMessage: "Could not record the proposal" });
  }
  return { id, tag: activityTag(id) };
});
