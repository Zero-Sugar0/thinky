import { Client } from "eve/client";

import { appOrigin } from "./internal-api.js";

/**
 * Runs one background review as the owner, in a fresh agent session. The review may
 * read anything it needs, but it cannot change anything: writes become proposals.
 */
export async function runBackgroundReview(userId: string, prompt: string): Promise<string> {
  const secret = process.env.INTERNAL_API_SECRET?.trim();
  if (!secret) {
    throw new Error("INTERNAL_API_SECRET is not configured");
  }

  const client = new Client({
    host: appOrigin(),
    auth: { bearer: () => secret },
    headers: { "x-on-behalf-of": userId },
  });

  const { response } = await client.sessions.create({ message: prompt });
  const result = await response.result();
  return result.message?.trim() ?? "";
}

/** Sends a timer's wake-up into the session that set it, so the report lands in that thread. */
export async function continueSession(userId: string, sessionId: string, prompt: string): Promise<string> {
  const secret = process.env.INTERNAL_API_SECRET?.trim();
  if (!secret) {
    throw new Error("INTERNAL_API_SECRET is not configured");
  }

  const client = new Client({
    host: appOrigin(),
    auth: { bearer: () => secret },
    headers: { "x-on-behalf-of": userId },
  });

  const response = await client.sessions.attach(sessionId).send(prompt);
  const result = await response.result();
  return result.message?.trim() ?? "";
}
