import { getComposioClient, isComposioConfigured } from "~~/server/utils/composio";
import { recordComposioSignal } from "~~/server/utils/signals";
import { recordActivity } from "~~/server/utils/agent-activity";
import { reviewConnectedEvent } from "~~/server/utils/background-review";
import { getProfileForUser } from "~~/server/utils/profile";

export default defineEventHandler(async (event) => {
  if (!isComposioConfigured()) throw createError({ statusCode: 503, statusMessage: "Composio is not configured" });
  // Without the secret the SDK would skip signature checks, so refuse every event instead.
  const secret = process.env.COMPOSIO_WEBHOOK_SECRET?.trim();
  if (!secret) throw createError({ statusCode: 503, statusMessage: "COMPOSIO_WEBHOOK_SECRET is not set" });
  const composio = getComposioClient();
  if (!composio) throw createError({ statusCode: 503, statusMessage: "Composio is not configured" });

  try {
    const webRequest = toWebRequest(event);
    const parsed = await composio.triggers.parse(webRequest, {
      verifySecret: secret,
    });

    const version = parsed.version;
    const normalizedPayload = parsed.payload;
    const rawPayload = parsed.rawPayload;

    console.info("[composio] trigger received", {
      version,
      triggerSlug: normalizedPayload.triggerSlug,
      triggerId: normalizedPayload.id,
      userId: normalizedPayload.userId,
      toolkitSlug: normalizedPayload.toolkitSlug,
      timestamp: (rawPayload as { timestamp?: string })?.timestamp,
    });

    // Keep a sanitized record (toolkit, trigger, time) so check-ins can mention real activity.
    // Message content is never stored. A failure here must not reject the webhook.
    if (normalizedPayload.userId && normalizedPayload.toolkitSlug) {
      await recordComposioSignal({
        userId: normalizedPayload.userId,
        toolkit: normalizedPayload.toolkitSlug,
        triggerSlug: normalizedPayload.triggerSlug,
      }).catch(error => console.warn("[composio] could not record signal", error instanceof Error ? error.message : error));

      await recordActivity({
        userId: normalizedPayload.userId,
        kind: "event",
        status: "seen",
        source: "composio",
        toolkit: normalizedPayload.toolkitSlug,
        title: `${normalizedPayload.toolkitSlug}: ${normalizedPayload.triggerSlug}`,
        externalLogId: normalizedPayload.id ?? null,
      });

      // Let the agent look at what changed and decide whether the owner needs to know.
      const profile = await getProfileForUser(normalizedPayload.userId);
      if (profile && profile.proactiveEnabled) {
        const review = reviewConnectedEvent({
          userId: normalizedPayload.userId,
          toolkit: normalizedPayload.toolkitSlug,
          trigger: normalizedPayload.triggerSlug,
          channelPref: profile.proactiveChannel,
        }).catch(error => console.warn("[composio] event review failed", error instanceof Error ? error.message : error));

        if (typeof event.waitUntil === "function") {
          event.waitUntil(review);
        }
      }
    }

    return {
      received: true,
      triggerSlug: normalizedPayload.triggerSlug,
      triggerId: normalizedPayload.id,
    };
  } catch (error) {
    throw createError({
      statusCode: 401,
      statusMessage: error instanceof Error ? error.message : "Invalid Composio webhook",
    });
  }
});
