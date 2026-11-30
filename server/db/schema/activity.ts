import { relations } from "drizzle-orm";
import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * One generic log of what the agent did, received, or is waiting on for a user.
 * Kinds: action (external side effect), event (a connected app signalled a change),
 * reminder, notification (check-ins and proactive messages), proposal (waiting for approval).
 */
export const agentActivity = pgTable("agent_activity", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  status: text("status").notNull(),
  source: text("source").notNull().default("agent"),
  toolkit: text("toolkit"),
  title: text("title").notNull(),
  detail: text("detail").notNull().default(""),
  externalLogId: text("external_log_id"),
  payload: text("payload"), // JSON for proposals: { toolSlug, arguments }
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, table => [index("agent_activity_user_created_idx").on(table.userId, table.createdAt)]);

export const agentActivityRelations = relations(agentActivity, ({ one }) => ({
  user: one(user, { fields: [agentActivity.userId], references: [user.id] }),
}));
