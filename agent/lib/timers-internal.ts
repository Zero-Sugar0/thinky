import { appOrigin, internalHeaders } from "./internal-api.js";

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

export function scheduleTimer(input: {
  userId: string;
  mode: "wake" | "remind";
  minutes: number;
  purpose: string;
  sessionId: string | null;
  meetingBotId: string | null;
}): Promise<{ id: string; tag: string; dueAt: number }> {
  return postInternal("/api/internal/timers", input);
}

export function cancelTimer(input: { userId: string; tag: string }): Promise<{ ok: boolean; message: string }> {
  return postInternal("/api/internal/timers/cancel", input);
}
