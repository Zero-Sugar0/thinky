import { z } from "zod";
import { callChusky } from "~~/agent/lib/chusky";
import { requireSessionUserId } from "~~/server/utils/session";

const bodySchema = z.object({
  tabId: z.string().trim().min(1).max(200),
});

const VIEWER_TTL_SECONDS = 600;

/**
 * Issues a short-lived live view link for one of the signed-in user's browser tabs. The
 * chuskybrowser service decides whether the tab belongs to this user, so the chat never
 * handles the shared key or another user's tab.
 */
export default defineEventHandler(async (event) => {
  const userId = await requireSessionUserId(event);
  const { tabId } = await readValidatedBody(event, bodySchema.parse);

  const result = await callChusky(
    "chusky_viewer_link",
    { tabId, control: false, ttlSeconds: VIEWER_TTL_SECONDS },
    userId,
  ) as Record<string, unknown>;

  const candidate = [result.url, result.viewerUrl, result.liveViewerUrl, result.liveViewUrl]
    .find((value): value is string => typeof value === "string" && value.length > 0);
  if (!candidate) {
    throw createError({ statusCode: 502, statusMessage: "The browser did not return a live view" });
  }

  let url: URL;
  try {
    url = new URL(candidate);
  }
  catch {
    throw createError({ statusCode: 502, statusMessage: "The browser returned an invalid live view link" });
  }
  if (url.protocol !== "https:") {
    throw createError({ statusCode: 502, statusMessage: "The live view link is not HTTPS" });
  }

  return { url: url.toString(), expiresInSeconds: VIEWER_TTL_SECONDS };
});
