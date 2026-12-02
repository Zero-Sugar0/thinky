import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@nuxthub/db";

export type ActivityKind = "action" | "event" | "reminder" | "notification" | "proposal" | "review" | "timer";

export interface ActivityEntry {
  id: string;
  kind: ActivityKind;
  status: string;
  source: string;
  toolkit: string | null;
  title: string;
  detail: string;
  externalLogId: string | null;
  createdAt: number;
  tag: string;
}

/** Records one thing the agent did, received, or is waiting on. Never throws: logging must not break the caller. */
export function activityTag(id: string): string {
  return id.replace(/-/g, "").slice(0, 6).toUpperCase();
}

/** Records one thing the agent did, received, or is waiting on. Returns the id, or null if logging failed. */
export async function recordActivity(input: {
  userId: string;
  kind: ActivityKind;
  status: string;
  source?: string;
  toolkit?: string | null;
  title: string;
  detail?: string;
  externalLogId?: string | null;
  payload?: unknown;
}): Promise<string | null> {
  const id = crypto.randomUUID();
  try {
    await db.insert(schema.agentActivity).values({
      id,
      userId: input.userId,
      kind: input.kind,
      status: input.status,
      source: input.source ?? "agent",
      toolkit: input.toolkit ?? null,
      title: input.title.slice(0, 200),
      detail: (input.detail ?? "").slice(0, 1000),
      externalLogId: input.externalLogId ?? null,
      payload: input.payload === undefined ? null : JSON.stringify(input.payload),
    });
    return id;
  }
  catch (error) {
    console.error("[agent-activity] failed to record:", error);
    return null;
  }
}

export async function listActivityForUser(userId: string, kinds: ActivityKind[], limit: number): Promise<ActivityEntry[]> {
  const rows = await db.select()
    .from(schema.agentActivity)
    .where(and(eq(schema.agentActivity.userId, userId), inArray(schema.agentActivity.kind, kinds)))
    .orderBy(desc(schema.agentActivity.createdAt))
    .limit(limit);

  return rows.map(row => ({
    id: row.id,
    kind: row.kind as ActivityKind,
    status: row.status,
    source: row.source,
    toolkit: row.toolkit,
    title: row.title,
    detail: row.detail,
    externalLogId: row.externalLogId,
    createdAt: row.createdAt.getTime(),
    tag: activityTag(row.id),
  }));
}
