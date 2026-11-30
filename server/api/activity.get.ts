import { and, asc, eq, gt, isNotNull } from "drizzle-orm";
import { db, schema } from "@nuxthub/db";
import { listActivityForUser } from "~~/server/utils/agent-activity";
import { getProfileForUser } from "~~/server/utils/profile";
import { requireSessionUserId } from "~~/server/utils/session";

/**
 * Everything the activity panel shows for the signed-in user: what was done, what
 * was received, what is waiting, what is being tracked, and the controls in effect.
 */
export default defineEventHandler(async (event) => {
  const userId = await requireSessionUserId(event);

  const [done, events, waiting, profile, upcoming] = await Promise.all([
    listActivityForUser(userId, ["action", "reminder", "notification"], 60),
    listActivityForUser(userId, ["event"], 40),
    listActivityForUser(userId, ["proposal"], 20),
    getProfileForUser(userId),
    db.select({ id: schema.agentTasks.id, title: schema.agentTasks.title, dueAt: schema.agentTasks.dueAt })
      .from(schema.agentTasks)
      .where(and(
        eq(schema.agentTasks.userId, userId),
        eq(schema.agentTasks.status, "open"),
        isNotNull(schema.agentTasks.dueAt),
        gt(schema.agentTasks.dueAt, new Date()),
      ))
      .orderBy(asc(schema.agentTasks.dueAt))
      .limit(20),
  ]);

  return {
    done,
    events,
    waiting,
    watching: upcoming.map(task => ({
      id: task.id,
      title: task.title,
      dueAt: task.dueAt ? task.dueAt.getTime() : null,
    })),
    controls: {
      proactiveEnabled: profile?.proactiveEnabled ?? false,
      proactiveFrequency: profile?.proactiveFrequency ?? null,
      proactiveChannel: profile?.proactiveChannel ?? null,
    },
  };
});
