import { defineTool } from "eve/tools";
import { z } from "zod";
import { requireUserId } from "../lib/principal.js";
import { scheduleTimer } from "../lib/timers-internal.js";

export default defineTool({
  description:
    "Set a timer so you wake up later and check on work you left running, such as a build, a meeting, or a task that takes time. At the wake-up you re-check the state, report to the owner in this thread, and can set another timer. Use the purpose to say exactly what to check.",
  inputSchema: z.object({
    minutes: z.number().int().min(1).max(10080).describe("How many minutes until you wake up."),
    purpose: z.string().trim().min(1).max(300).describe("What to check when you wake up, for example 'the build in /workspace/app finished?'."),
    meetingBotId: z.string().trim().min(1).max(200).optional().describe("Set this when the timer is about a live meeting, so you check its status."),
  }),
  outputSchema: z.object({
    tag: z.string(),
    dueAt: z.number(),
    message: z.string(),
  }),
  async execute({ minutes, purpose, meetingBotId }, ctx) {
    const userId = requireUserId(ctx.session.auth.current?.principalId);
    const timer = await scheduleTimer({
      userId,
      mode: "wake",
      minutes,
      purpose,
      sessionId: ctx.session.id,
      meetingBotId: meetingBotId ?? null,
    });
    return {
      tag: timer.tag,
      dueAt: timer.dueAt,
      message: `Timer ${timer.tag} set for ${minutes} minutes. You will wake up then to check: ${purpose}`,
    };
  },
});
