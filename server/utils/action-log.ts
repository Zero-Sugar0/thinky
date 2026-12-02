import type { AgentActionLogEntry } from "#shared/types/tasks";
import { listActivityForUser, recordActivity } from "~~/server/utils/agent-activity";
import { resolveActionTitle, toolkitFromSlug } from "~~/shared/utils/composio-labels";

/** Records an external side effect. Now stored in the generic agent_activity log. */
export async function recordAgentAction(input: {
  userId: string;
  toolSlug: string;
  toolkit?: string | null;
  status: string;
  summary: string;
  externalLogId?: string | null;
}): Promise<void> {
  await recordActivity({
    userId: input.userId,
    kind: "action",
    status: input.status,
    source: "composio",
    toolkit: input.toolkit ?? toolkitFromSlug(input.toolSlug),
    title: resolveActionTitle(input.summary, input.toolSlug),
    detail: input.toolSlug,
    externalLogId: input.externalLogId ?? null,
  });
}

export async function listAgentActionsForUser(userId: string, limit: number): Promise<AgentActionLogEntry[]> {
  const entries = await listActivityForUser(userId, ["action"], limit);
  return entries.map(entry => ({
    id: entry.id,
    toolSlug: entry.detail,
    toolkit: entry.toolkit,
    status: entry.status,
    summary: entry.title,
    externalLogId: entry.externalLogId,
    createdAt: entry.createdAt,
  }));
}
