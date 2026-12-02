import { z } from "zod";
import { requireInternalRequest } from "~~/server/utils/internal-api";
import { TIMER_MAX_MINUTES, scheduleAgentTimer } from "~~/server/utils/agent-timers";

const bodySchema = z.object({
  userId: z.string().trim().min(1),
  mode: z.enum(["wake", "remind"]),
  minutes: z.number().int().min(1).max(TIMER_MAX_MINUTES),
  purpose: z.string().trim().min(1).max(300),
  sessionId: z.string().trim().max(200).nullable().optional(),
  meetingBotId: z.string().trim().max(200).nullable().optional(),
});

/** The agent schedules a wake-up for itself, or a reminder for the owner. */
export default defineEventHandler(async (event) => {
  requireInternalRequest(event);
  const body = await readValidatedBody(event, bodySchema.parse);

  return scheduleAgentTimer({
    userId: body.userId,
    minutes: body.minutes,
    purpose: body.purpose,
    payload: { mode: body.mode, sessionId: body.sessionId ?? null, meetingBotId: body.meetingBotId ?? null },
  });
});
