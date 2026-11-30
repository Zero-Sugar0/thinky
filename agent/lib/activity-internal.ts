import { appOrigin, internalHeaders } from "./internal-api.js";

export interface ProposalInput {
  userId: string;
  title: string;
  detail: string;
  toolkit: string | null;
  toolSlug: string;
  arguments: Record<string, unknown>;
}

async function postInternal<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${appOrigin()}${path}`, {
    method: "POST",
    headers: { ...internalHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await response.json().catch(() => ({})) as T & { statusMessage?: string; message?: string };
  if (!response.ok) {
    throw new Error(json.statusMessage ?? json.message ?? `Request failed (${response.status})`);
  }
  return json;
}

export function recordProposal(input: ProposalInput): Promise<{ id: string; tag: string }> {
  return postInternal("/api/internal/activity", {
    userId: input.userId,
    kind: "proposal",
    status: "waiting",
    source: "agent",
    toolkit: input.toolkit,
    title: input.title,
    detail: input.detail,
    payload: { toolSlug: input.toolSlug, arguments: input.arguments },
  });
}

export function resolveProposal(input: { userId: string; tag: string; decision: "approve" | "decline" }): Promise<{ ok: boolean; message: string }> {
  return postInternal("/api/internal/activity/resolve", input);
}
