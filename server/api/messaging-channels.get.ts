import { requireSessionUserId } from "~~/server/utils/session";

function missingVariables(...variables: string[]) {
  return variables.filter(name => !process.env[name]?.trim());
}

export default defineEventHandler(async (event) => {
  await requireSessionUserId(event);
  setResponseHeader(event, "cache-control", "private, no-store");

  return {
    channels: [
      {
        id: "slack",
        name: "Slack",
        path: "/eve/v1/slack",
        missingVariables: missingVariables("SLACK_BOT_TOKEN", "SLACK_SIGNING_SECRET"),
        configured: missingVariables("SLACK_BOT_TOKEN", "SLACK_SIGNING_SECRET").length === 0,
      },
      {
        id: "telegram",
        name: "Telegram",
        path: "/eve/v1/telegram",
        botUsername: process.env.TELEGRAM_BOT_USERNAME?.trim() || null,
        missingVariables: missingVariables("TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET_TOKEN"),
        configured: missingVariables("TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET_TOKEN").length === 0,
      },
      {
        id: "whatsapp",
        name: "WhatsApp",
        path: "/eve/v1/whatsapp",
        missingVariables: missingVariables(
          "WHATSAPP_ACCESS_TOKEN",
          "WHATSAPP_APP_SECRET",
          "WHATSAPP_PHONE_NUMBER_ID",
          "WHATSAPP_VERIFY_TOKEN",
        ),
        configured: missingVariables(
          "WHATSAPP_ACCESS_TOKEN",
          "WHATSAPP_APP_SECRET",
          "WHATSAPP_PHONE_NUMBER_ID",
          "WHATSAPP_VERIFY_TOKEN",
        ).length === 0,
      },
    ],
  };
});
