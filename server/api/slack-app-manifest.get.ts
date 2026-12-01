import { requireSessionUserId } from "~~/server/utils/session";

export default defineEventHandler(async (event) => {
  await requireSessionUserId(event);

  const webhookUrl = new URL("/eve/v1/slack", getRequestURL(event).origin).toString();
  const manifest = {
    display_information: {
      name: "Thinky",
      description: "Your personal AI assistant, available in Slack.",
    },
    features: {
      agent_view: {
        agent_description: "Thinky is your personal AI assistant. Mention Thinky in a channel or message it directly.",
      },
      bot_user: {
        display_name: "Thinky",
        always_online: true,
      },
    },
    oauth_config: {
      scopes: {
        bot: [
          "app_mentions:read",
          "assistant:write",
          "channels:history",
          "channels:read",
          "chat:write",
          "groups:history",
          "groups:read",
          "im:history",
          "im:read",
          "mpim:history",
          "mpim:read",
          "reactions:read",
          "reactions:write",
          "users:read",
        ],
      },
    },
    settings: {
      event_subscriptions: {
        request_url: webhookUrl,
        bot_events: [
          "app_mention",
          "message.channels",
          "message.groups",
          "message.im",
          "message.mpim",
          "member_joined_channel",
          "app_home_opened",
          "app_context_changed",
          "agent_session_stopped",
          "agent_session_title_changed",
          "app_uninstalled",
        ],
      },
      interactivity: { is_enabled: true, request_url: webhookUrl },
      org_deploy_enabled: false,
      socket_mode_enabled: false,
      token_rotation_enabled: false,
    },
  };

  setResponseHeader(event, "cache-control", "private, no-store");
  setResponseHeader(event, "content-type", "application/json; charset=utf-8");
  setResponseHeader(event, "content-disposition", "attachment; filename=thinky-slack-manifest.json");
  return manifest;
});
