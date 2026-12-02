import { z } from "zod";
import { cancelAgentTimer } from "~~/server/utils/agent-timers";
import { requireInternalRequest } from "~~/server/utils/internal-api";

/** Cancels a scheduled timer by its tag. A cancelled timer does nothing when QStash delivers it. */
export default defineEventHandler(async (event) => {
  requireInternalRequest(event);
  const body = await readValidatedBody(event, z.object({
    userId: z.string().trim().min(1),
    tag: z.string().trim().min(4).max(12),
  }).parse);

  const cancelled = await cancelAgentTimer(body.userId, body.tag);
  return { ok: cancelled, message: cancelled ? "Timer cancelled." : "No scheduled timer has that tag." };
});
