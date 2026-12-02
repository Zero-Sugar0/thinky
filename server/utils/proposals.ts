import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@nuxthub/db";
import { activityTag, recordActivity } from "~~/server/utils/agent-activity";
import { getComposioClient } from "~~/server/utils/composio";

export interface ProposalPayload {
  toolSlug: string;
  arguments: Record<string, unknown>;
}

export type ProposalResult = { ok: true; message: string } | { ok: false; message: string };

async function loadWaitingProposal(userId: string, id: string) {
  const [row] = await db.select()
    .from(schema.agentActivity)
    .where(and(
      eq(schema.agentActivity.id, id),
      eq(schema.agentActivity.userId, userId),
      eq(schema.agentActivity.kind, "proposal"),
    ))
    .limit(1);

  if (!row || row.status !== "waiting") return undefined;
  return row;
}

/** Finds a waiting proposal by the short tag shown to the owner, such as 7F3A. */
export async function findWaitingProposalByTag(userId: string, tag: string) {
  const wanted = tag.replace(/[^a-z0-9]/gi, "").toUpperCase();
  const rows = await db.select()
    .from(schema.agentActivity)
    .where(and(
      eq(schema.agentActivity.userId, userId),
      eq(schema.agentActivity.kind, "proposal"),
      eq(schema.agentActivity.status, "waiting"),
    ))
    .orderBy(desc(schema.agentActivity.createdAt))
    .limit(50);

  return rows.find(row => activityTag(row.id) === wanted);
}

/** Runs an approved action for the owner. Only the stored tool and arguments are executed. */
export async function approveProposal(userId: string, id: string): Promise<ProposalResult> {
  const row = await loadWaitingProposal(userId, id);
  if (!row) {
    return { ok: false, message: "That proposal is no longer waiting for a decision." };
  }

  let payload: ProposalPayload;
  try {
    payload = JSON.parse(row.payload ?? "{}") as ProposalPayload;
  }
  catch {
    return { ok: false, message: "That proposal has no runnable action." };
  }

  await db.update(schema.agentActivity).set({ status: "running" }).where(eq(schema.agentActivity.id, id));

  const client = getComposioClient();
  if (!client) {
    await db.update(schema.agentActivity).set({ status: "waiting" }).where(eq(schema.agentActivity.id, id));
    return { ok: false, message: "Composio is not configured, so the action could not run." };
  }

  try {
    const session = await client.create(userId);
    const response = await session.execute(payload.toolSlug, payload.arguments ?? {}) as {
      successful?: boolean;
      error?: string | null;
      logId?: string | null;
    };
    const succeeded = response.successful ?? !response.error;
    const status = succeeded ? "done" : "failed";
    const detail = succeeded ? `${payload.toolSlug} ran.` : (response.error ?? `${payload.toolSlug} failed.`);

    await db.update(schema.agentActivity)
      .set({ status, detail: detail.slice(0, 1000) })
      .where(eq(schema.agentActivity.id, id));

    await recordActivity({
      userId,
      kind: "action",
      status,
      source: "proposal",
      toolkit: row.toolkit,
      title: row.title,
      detail: payload.toolSlug,
      externalLogId: response.logId ?? null,
    });

    return succeeded
      ? { ok: true, message: `Done: ${row.title}.` }
      : { ok: false, message: `${row.title} did not go through: ${detail}` };
  }
  catch (error) {
    await db.update(schema.agentActivity)
      .set({ status: "failed", detail: (error instanceof Error ? error.message : "Action failed.").slice(0, 1000) })
      .where(eq(schema.agentActivity.id, id));
    return { ok: false, message: `${row.title} could not run. Try again or ask me to re-check it.` };
  }
}

export async function declineProposal(userId: string, id: string): Promise<ProposalResult> {
  const row = await loadWaitingProposal(userId, id);
  if (!row) {
    return { ok: false, message: "That proposal is no longer waiting for a decision." };
  }
  await db.update(schema.agentActivity).set({ status: "declined" }).where(eq(schema.agentActivity.id, id));
  return { ok: true, message: `Declined: ${row.title}.` };
}
