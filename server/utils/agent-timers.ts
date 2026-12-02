import { Client } from "@upstash/qstash";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@nuxthub/db";
import { continueSession, runBackgroundReview } from "~~/agent/lib/background-review";
import { getPublicApiBaseUrl } from "~~/agent/lib/recall";
import { activityTag, recordActivity } from "~~/server/utils/agent-activity";
import { enqueueNotification } from "~~/server/utils/notifications";
import { getProfileForUser } from "~~/server/utils/profile";
import { expandChannelPreference } from "#shared/types/delivery";

export const TIMER_MAX_MINUTES = 7 * 24 * 60;
const NO_REPLY = "NO_REPLY";

export type TimerMode = "wake" | "remind";

export interface TimerPayload {
  mode: TimerMode;
  sessionId?: string | null;
  meetingBotId?: string | null;
}

/**
 * Schedules one timer through QStash. The timer row is the source of truth, so a late or
 * duplicate delivery checks its status before acting.
 */
export async function scheduleAgentTimer(input: {
  userId: string;
  minutes: number;
  purpose: string;
  payload: TimerPayload;
}): Promise<{ id: string; tag: string; dueAt: number }> {
  const minutes = Math.min(Math.max(Math.round(input.minutes), 1), TIMER_MAX_MINUTES);
  const base = getPublicApiBaseUrl();
  const token = process.env.QSTASH_TOKEN;
  if (!base || !token) {
    throw new Error("Timers need PUBLIC_API_BASE_URL and QSTASH_TOKEN.");
  }

  const id = await recordActivity({
    userId: input.userId,
    kind: "timer",
    status: "scheduled",
    source: input.payload.mode === "wake" ? "agent" : "reminder",
    title: input.purpose,
    detail: `${minutes} min`,
    payload: input.payload,
  });
  if (!id) throw new Error("Could not record the timer.");

  try {
    await new Client({ token }).publishJSON({
      url: `${base}/api/cron/agent-timer`,
      body: { timerId: id },
      delay: minutes * 60,
    });
  }
  catch (error) {
    await db.update(schema.agentActivity).set({ status: "failed" }).where(eq(schema.agentActivity.id, id));
    throw error;
  }

  return { id, tag: activityTag(id), dueAt: Date.now() + minutes * 60_000 };
}

export async function cancelAgentTimer(userId: string, tag: string): Promise<boolean> {
  const wanted = tag.replace(/[^a-z0-9]/gi, "").toUpperCase();
  const rows = await db.select().from(schema.agentActivity).where(and(
    eq(schema.agentActivity.userId, userId),
    eq(schema.agentActivity.kind, "timer"),
    eq(schema.agentActivity.status, "scheduled"),
  ));
  const row = rows.find(item => activityTag(item.id) === wanted);
  if (!row) return false;

  await db.update(schema.agentActivity).set({ status: "cancelled" }).where(eq(schema.agentActivity.id, row.id));
  return true;
}

/** Runs when QStash delivers a timer. Does nothing unless the timer is still scheduled. */
export async function fireAgentTimer(timerId: string): Promise<"fired" | "skipped"> {
  const [row] = await db.select().from(schema.agentActivity).where(and(
    eq(schema.agentActivity.id, timerId),
    eq(schema.agentActivity.kind, "timer"),
  )).limit(1);
  if (!row || row.status !== "scheduled") return "skipped";

  await db.update(schema.agentActivity).set({ status: "firing" }).where(eq(schema.agentActivity.id, timerId));

  const payload = JSON.parse(row.payload ?? "{}") as TimerPayload;
  const profile = await getProfileForUser(row.userId);
  const channels = expandChannelPreference(profile?.proactiveChannel ?? "chat");

  try {
    if (payload.mode === "remind") {
      await enqueueNotification({ userId: row.userId, kind: "reminder", content: `Reminder: ${row.title}`, channels });
    }
    else {
      const meetingNote = payload.meetingBotId
        ? ` The meeting bot ID is ${payload.meetingBotId}; ask the meetings specialist for its status.`
        : "";
      const prompt = [
        `[Timer] You set a timer for this: "${row.title}". It is due now.${meetingNote}`,
        "Check the current state of that work with your tools or a specialist, then report briefly: what is done, what changed, and what needs the owner.",
        "If it still needs time, set another timer. Do not change anything without the owner's yes; use propose_action for changes.",
        `If there is nothing new to report, reply exactly ${NO_REPLY}.`,
      ].join("\n");

      const reply = payload.sessionId
        ? await continueSession(row.userId, payload.sessionId, prompt)
        : await runBackgroundReview(row.userId, prompt);

      if (reply && reply !== NO_REPLY) {
        await enqueueNotification({ userId: row.userId, kind: "review", content: reply, channels });
      }
    }

    await db.update(schema.agentActivity).set({ status: "fired" }).where(eq(schema.agentActivity.id, timerId));
    return "fired";
  }
  catch (error) {
    await db.update(schema.agentActivity).set({
      status: "failed",
      detail: (error instanceof Error ? error.message : "Timer failed").slice(0, 1000),
    }).where(eq(schema.agentActivity.id, timerId));
    throw error;
  }
}
