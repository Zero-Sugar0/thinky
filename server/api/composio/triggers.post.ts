import { z } from "zod";
import { getComposioClient, isComposioConfigured } from "~~/server/utils/composio";
import { listActiveConnections } from "~~/server/utils/composio-connections";
import { COMPOSIO_TRIGGER_CATALOG, isSupportedTrigger, normalizeToolkitKey } from "~~/server/utils/composio-trigger-catalog";
import { requireSessionUserId } from "~~/server/utils/session";

const bodySchema = z.object({
  slug: z.string().min(1).max(180),
  connectedAccountId: z.string().min(1).optional(),
  triggerConfig: z.record(z.string(), z.unknown()).default({}),
});

/** Turns a trigger's settings into the values Composio accepts: no blank strings, no nulls. */
function cleanConfig(config: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(config).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );
}

export default defineEventHandler(async (event) => {
  const userId = await requireSessionUserId(event);
  if (!isComposioConfigured()) throw createError({ statusCode: 503, statusMessage: "Composio is not configured" });
  const composio = getComposioClient();
  if (!composio) throw createError({ statusCode: 503, statusMessage: "Composio is not configured" });

  const input = bodySchema.parse(await readBody(event));
  if (!isSupportedTrigger(input.slug)) {
    throw createError({ statusCode: 400, statusMessage: "This event is not supported" });
  }

  const toolkitSlug = COMPOSIO_TRIGGER_CATALOG.find(entry => entry.triggers.includes(input.slug))?.toolkit ?? "";

  // Apps that need a login must be connected first. Apps that need none are always ready.
  const [toolkitMeta] = await composio.toolkits.getMany([toolkitSlug.toLowerCase()]).catch(() => []);
  const requiresConnection = !toolkitMeta?.noAuth;
  const connections = await listActiveConnections(userId);
  const connected = connections.some(connection => normalizeToolkitKey(connection.toolkitSlug) === normalizeToolkitKey(toolkitSlug));
  if (requiresConnection && !connected && !input.connectedAccountId) {
    throw createError({
      statusCode: 409,
      statusMessage: `Connect ${toolkitMeta?.name ?? toolkitSlug} in Apps before you add its events.`,
    });
  }

  // Check the settings against the trigger's own schema, so the message names the missing field.
  const triggerConfig = cleanConfig(input.triggerConfig);
  const triggerType = await composio.triggers.getType(input.slug).catch(() => {
    throw createError({ statusCode: 400, statusMessage: "Composio does not recognise this event." });
  });
  const required = (triggerType.config as { required?: string[] } | undefined)?.required ?? [];
  const missing = required.filter(key => triggerConfig[key] === undefined);
  if (missing.length > 0) {
    throw createError({ statusCode: 400, statusMessage: `Fill in: ${missing.join(", ")}.` });
  }

  try {
    const result = await composio.triggers.create(userId, input.slug, {
      connectedAccountId: input.connectedAccountId,
      triggerConfig,
    });
    return {
      triggerId: result.triggerId,
      triggerSlug: input.slug,
      success: true,
    };
  }
  catch (error) {
    // Pass Composio's own reason through so the owner can fix it. Log the full error for us.
    const reason = error instanceof Error ? error.message : "Composio did not accept this trigger.";
    console.error("[composio] trigger create failed", { slug: input.slug, reason });
    throw createError({ statusCode: 502, statusMessage: reason.slice(0, 300) });
  }
});
