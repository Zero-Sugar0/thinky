import { and, desc, eq, isNull, like } from "drizzle-orm";
import { db, schema } from "@nuxthub/db";

export interface ChatUpdate {
  id: string;
  kind: string;
  content: string;
  createdAt: number;
}

/** Unread updates addressed to the chat, newest first. Check-ins, reviews, and reminders all land here by default. */
export async function listChatUpdates(userId: string, limit = 10): Promise<ChatUpdate[]> {
  const rows = await db.select({
    id: schema.agentNotifications.id,
    kind: schema.agentNotifications.kind,
    content: schema.agentNotifications.content,
    createdAt: schema.agentNotifications.createdAt,
  })
    .from(schema.agentNotifications)
    .where(and(
      eq(schema.agentNotifications.userId, userId),
      like(schema.agentNotifications.channels, "%chat%"),
      isNull(schema.agentNotifications.readAt),
    ))
    .orderBy(desc(schema.agentNotifications.createdAt))
    .limit(limit);

  return rows.map(row => ({ ...row, createdAt: row.createdAt.getTime() }));
}

export async function markChatUpdateRead(userId: string, id: string): Promise<void> {
  await db.update(schema.agentNotifications)
    .set({ readAt: new Date() })
    .where(and(eq(schema.agentNotifications.id, id), eq(schema.agentNotifications.userId, userId)));
}
