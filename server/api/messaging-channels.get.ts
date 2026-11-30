import { requireSessionUserId } from "~~/server/utils/session";

function configured(...variables: string[]) {
  return variables.every((name) => Boolean(process.env[name]?.trim()));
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
        configured: configured("SLACK_BOT_TOKEN", "SLACK_SIGNING_SECRET"),
      },
      {
        id: "telegram",
        name: "Telegram",
        path: "/eve/v1/telegram",
        configured: configured("TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET_TOKEN"),
      },
      {
        id: "whatsapp",
        name: "WhatsApp",
        path: "/eve/v1/whatsapp",
        configured: configured(
          "WHATSAPP_ACCESS_TOKEN",
          "WHATSAPP_APP_SECRET",
          "WHATSAPP_PHONE_NUMBER_ID",
          "WHATSAPP_VERIFY_TOKEN",
        ),
      },
    ],
  };
});
