import { requireSessionUserId } from "~~/server/utils/session";

export default defineEventHandler(async (event) => {
  await requireSessionUserId(event);

  const origin = getHeader(event, "origin");
  let isSameOrigin = false;
  if (origin) {
    try {
      isSameOrigin = new URL(origin).origin === getRequestURL(event).origin;
    }
    catch {
      isSameOrigin = false;
    }
  }
  if (!isSameOrigin) {
    throw createError({ statusCode: 403, statusMessage: "Webhook setup must be requested from Thinky." });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const secretToken = process.env.TELEGRAM_WEBHOOK_SECRET_TOKEN?.trim();
  if (!botToken || !secretToken) {
    throw createError({ statusCode: 503, statusMessage: "Telegram bot credentials are not configured." });
  }

  if (!/^[A-Za-z0-9_-]{1,256}$/.test(secretToken)) {
    throw createError({ statusCode: 503, statusMessage: "The Telegram webhook secret must use only letters, numbers, underscores, or hyphens." });
  }

  const webhookUrl = new URL("/eve/v1/telegram", getRequestURL(event).origin);
  if (webhookUrl.protocol !== "https:") {
    throw createError({ statusCode: 400, statusMessage: "Deploy Thinky to an HTTPS URL before configuring the Telegram webhook." });
  }

  let response: Response;
  try {
    response = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        url: webhookUrl.toString(),
        secret_token: secretToken,
        allowed_updates: ["message"],
      }),
      signal: AbortSignal.timeout(10_000),
    });
  }
  catch {
    throw createError({ statusCode: 502, statusMessage: "Could not reach Telegram. Try again in a moment." });
  }

  const result = await response.json().catch(() => null) as { ok?: boolean } | null;
  if (!response.ok || !result?.ok) {
    throw createError({ statusCode: 502, statusMessage: "Telegram rejected the webhook setup. Check the bot token and secret, then try again." });
  }

  setResponseHeader(event, "cache-control", "private, no-store");
  return { ok: true, webhookUrl: webhookUrl.toString() };
});
