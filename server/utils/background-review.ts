import { runBackgroundReview } from "~~/agent/lib/background-review";
import { listActivityForUser, recordActivity } from "~~/server/utils/agent-activity";
import { enqueueNotification } from "~~/server/utils/notifications";
import { expandChannelPreference } from "#shared/types/delivery";
import type { ProactiveChannel } from "#shared/types/profile";

const REVIEWS_PER_HOUR = 4;
const NO_REPLY = "NO_REPLY";

const BACKGROUND_RULES = [
  "[Background review] You are running without the owner in the conversation.",
  "Read whatever helps: email, calendar, tasks, and any connected app. Do not change, send, delete, or pay for anything. For any change that needs the owner's yes, call propose_action with a clear title, the reason, the tool, and the exact arguments, and reference the tag it returns.",
  `If nothing needs the owner's attention, reply with exactly ${NO_REPLY}. Otherwise write one short message for the owner: what you found, why it matters, and what you suggest. Keep it under four sentences and end with the proposal tag if you made one.`,
].join("\n");

/** How many reviews ran for this user in the last hour. Reviews are logged, so this needs no extra state. */
async function reviewsInLastHour(userId: string): Promise<number> {
  const since = Date.now() - 60 * 60 * 1000;
  const recent = await listActivityForUser(userId, ["review"], REVIEWS_PER_HOUR * 4);
  return recent.filter(entry => entry.createdAt >= since).length;
}

async function deliver(userId: string, channelPref: ProactiveChannel, content: string) {
  await enqueueNotification({
    userId,
    kind: "review",
    content,
    channels: expandChannelPreference(channelPref),
  });
}

/** An app reported an event. Review it once, within the hourly budget. */
export async function reviewConnectedEvent(input: {
  userId: string;
  toolkit: string;
  trigger: string;
  channelPref: ProactiveChannel;
}): Promise<void> {
  if (await reviewsInLastHour(input.userId) >= REVIEWS_PER_HOUR) return;

  await recordActivity({ userId: input.userId, kind: "review", status: "running", source: "event", toolkit: input.toolkit, title: input.trigger });

  const prompt = [
    BACKGROUND_RULES,
    `Event from ${input.toolkit}: ${input.trigger}. Decide whether it matters to the owner right now.`,
  ].join("\n\n");

  const reply = await runBackgroundReview(input.userId, prompt);
  if (reply && reply !== NO_REPLY) {
    await deliver(input.userId, input.channelPref, reply);
  }
}

/** Scheduled review: look across connected apps for anything time-sensitive. Runs at most once per cadence. */
export async function runScheduledReview(input: {
  userId: string;
  channelPref: ProactiveChannel;
  cadenceHours: number;
}): Promise<boolean> {
  const latest = (await listActivityForUser(input.userId, ["review"], 1))[0];
  if (latest && Date.now() - latest.createdAt < input.cadenceHours * 60 * 60 * 1000) return false;
  if (await reviewsInLastHour(input.userId) >= REVIEWS_PER_HOUR) return false;

  await recordActivity({ userId: input.userId, kind: "review", status: "running", source: "schedule", title: "Scheduled review" });

  const prompt = [
    BACKGROUND_RULES,
    "Scheduled review. Check connected email, calendar, and tasks for anything time-sensitive in the next 24 hours, anything the owner promised to follow up on, and anything that needs a decision. Only report what is real and current.",
  ].join("\n\n");

  const reply = await runBackgroundReview(input.userId, prompt);
  if (reply && reply !== NO_REPLY) {
    await deliver(input.userId, input.channelPref, reply);
    return true;
  }
  return false;
}
