import { z } from "zod";
import { getComposioClient, isComposioConfigured } from "~~/server/utils/composio";
import { requireSessionUserId } from "~~/server/utils/session";
import { isSupportedTrigger } from "~~/server/utils/composio-trigger-catalog";

const bodySchema = z.object({
  slug: z.string().min(1).max(180),
  connectedAccountId: z.string().min(1).optional(),
  triggerConfig: z.record(z.string(), z.unknown()).default({}),
});

export default defineEventHandler(async (event) => {
  const userId = await requireSessionUserId(event);
  if (!isComposioConfigured()) throw createError({ statusCode: 503, statusMessage: "Composio is not configured" });
  const composio = getComposioClient();
  if (!composio) throw createError({ statusCode: 503, statusMessage: "Composio is not configured" });

  const input = bodySchema.parse(await readBody(event));
  if (!isSupportedTrigger(input.slug)) {
    throw createError({ statusCode: 400, statusMessage: "This event is not supported" });
  }
  try {
    const result = await composio.triggers.create(userId, input.slug, {
      connectedAccountId: input.connectedAccountId,
      triggerConfig: input.triggerConfig,
    });
    return {
      triggerId: result.triggerId,
      triggerSlug: input.slug,
      success: true,
    };
  } catch (error) {
    // Pass Composio's own reason through so the owner can fix the settings. Log the full error for us.
    const reason = error instanceof Error ? error.message : "Composio did not accept this trigger.";
    console.error("[composio] trigger create failed", { slug: input.slug, reason });
    throw createError({
      statusCode: 502,
      statusMessage: reason.slice(0, 300),
    });
  }
});
