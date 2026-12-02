import { defineTool } from "eve/tools";
import { z } from "zod";
import { requireUserId } from "../lib/principal.js";
import { scheduleTimer } from "../lib/timers-internal.js";

export default defineTool({
  description:
    "Set a reminder for the owner. It is sent to their channels at the time you choose, without running you again. Use it for things the owner asked to be reminded about, such as a deadline or a call.",
  inputSchema: z.object({
    minutes: z.number().int().min(1).max(10080).describe("How many minutes from now to send the reminder."),
    text: z.string().trim().min(1).max(300).describe("The reminder itself, in plain words."),
  }),
  outputSchema: z.object({
    tag: z.string(),
    dueAt: z.number(),
    message: z.string(),
  }),
  async execute({ minutes, text }, ctx) {
    const userId = requireUserId(ctx.session.auth.current?.principalId);
    const timer = await scheduleTimer({
      userId,
      mode: "remind",
      minutes,
      purpose: text,
      sessionId: null,
      meetingBotId: null,
    });
    return { tag: timer.tag, dueAt: timer.dueAt, message: `Reminder ${timer.tag} set for ${minutes} minutes.` };
  },
});
