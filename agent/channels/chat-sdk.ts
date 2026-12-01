import { createHmac, timingSafeEqual } from "node:crypto";
import { createSlackAdapter } from "@chat-adapter/slack";
import { createPostgresState } from "@chat-adapter/state-pg";
import { createTelegramAdapter } from "@chat-adapter/telegram";
import { createWhatsAppAdapter } from "@chat-adapter/whatsapp";
import type { UserContent } from "ai";
import type { Attachment, Message, Thread } from "chat";
import {
  chatSdkChannel,
  messageToUserContent,
} from "eve/channels/chat-sdk";
import { buildAppSessionAuth } from "../../shared/app-auth.js";
import { isBareStartCommand } from "../../shared/telegram-link.js";
import { saveDeliveryTarget } from "../lib/delivery-targets-internal.js";
import {
  fetchPhoneLink,
} from "../lib/phone-internal.js";
import {
  consumeSlackLinkCodeRemote,
  fetchSlackLinkForMember,
  parseSlackLinkCommand,
} from "../lib/slack-internal.js";
import {
  consumeTelegramLinkCodeRemote,
  fetchTelegramLinkForMember,
  parseTelegramLinkCommand,
} from "../lib/telegram-internal.js";

const TITLE_BY_ADAPTER = {
  slack: "Slack",
  telegram: "Telegram",
  whatsapp: "WhatsApp",
} as const;

const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
function accountLinkHelp(adapterName: string) {
  if (adapterName === "whatsapp") {
    return "This WhatsApp number is not linked to Thinky yet. Add the same number in Settings → Profile to use your profile, memory, and connected services.";
  }
  if (adapterName === "telegram") {
    return "This Telegram account is not linked to Thinky yet. Generate a Telegram link code in Settings → Integrations and send it to your Thinky bot.";
  }
  return "This Slack account is not linked to Thinky yet. Generate a Slack link code in Settings → Integrations and send it to Thinky.";
}

function verifySlackWebhook(request: Request, rawBody: string): boolean {
  const signingSecret = process.env.SLACK_SIGNING_SECRET?.trim();
  const signature = request.headers.get("x-slack-signature");
  const timestamp = request.headers.get("x-slack-request-timestamp");
  const seconds = timestamp ? Number(timestamp) : Number.NaN;

  if (
    !signingSecret
    || !signature
    || !Number.isSafeInteger(seconds)
    || Math.abs(Date.now() / 1000 - seconds) > 300
  ) {
    throw new Error("Slack webhook signature is missing or expired.");
  }

  const expected = Buffer.from(
    `v0=${createHmac("sha256", signingSecret).update(`v0:${seconds}:${rawBody}`).digest("hex")}`,
  );
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw new Error("Slack webhook signature is invalid.");
  }

  return true;
}

function hasCredentials(...names: string[]) {
  return names.every((name) => Boolean(process.env[name]?.trim()));
}

function slackBotToken(): string {
  const token = process.env.SLACK_BOT_TOKEN?.trim();
  if (!token) throw new Error("SLACK_BOT_TOKEN is not configured.");
  return token;
}

const adapters = {
  slack: createSlackAdapter({
    agentView: true,
    botToken: slackBotToken,
    webhookVerifier: verifySlackWebhook,
  }),
  ...(hasCredentials("TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET_TOKEN")
    ? { telegram: createTelegramAdapter({ mode: "webhook", longMessages: "split" }) }
    : {}),
  ...(hasCredentials(
    "WHATSAPP_ACCESS_TOKEN",
    "WHATSAPP_APP_SECRET",
    "WHATSAPP_PHONE_NUMBER_ID",
    "WHATSAPP_VERIFY_TOKEN",
  )
    ? { whatsapp: createWhatsAppAdapter() }
    : {}),
};

const { bot, channel, send } = chatSdkChannel({
  userName: "Thinky",
  adapters,
  state: createPostgresState({
    url: process.env.DATABASE_URL,
    keyPrefix: "thinky-chat-sdk",
  }),
  streaming: true,
  resolveInputAuth: async (event) => {
    if (!event.thread) return null;
    return resolveMessageAuth(event.adapter.name, event.user, event.raw, event.thread);
  },
});

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null
    ? value as Record<string, unknown>
    : undefined;
}

function asId(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

function readString(record: Record<string, unknown> | undefined, ...keys: string[]) {
  if (!record) return undefined;
  for (const key of keys) {
    const value = asId(record[key]);
    if (value) return value;
  }
  return undefined;
}

function slackTeamId(raw: unknown): string | undefined {
  const root = asRecord(raw);
  const event = asRecord(root?.event);
  const body = asRecord(root?.body);
  const bodyEvent = asRecord(body?.event);
  return readString(root, "teamId", "team_id")
    ?? readString(event, "team", "team_id", "teamId")
    ?? readString(body, "teamId", "team_id")
    ?? readString(bodyEvent, "team", "team_id", "teamId");
}

function telegramChatId(thread: Thread, rawMessage: unknown): string {
  const raw = asRecord(rawMessage);
  const innerMessage = asRecord(raw?.message) ?? raw;
  const chat = asRecord(innerMessage?.chat);
  const fromThread = thread.id.startsWith("telegram:")
    ? thread.id.slice("telegram:".length).split(":")[0]
    : thread.channelId;
  return readString(chat, "id") ?? fromThread;
}

function isTelegramPrivateChat(thread: Thread, message: Message): boolean {
  const raw = asRecord(message.raw);
  const innerMessage = asRecord(raw?.message) ?? raw;
  const chat = asRecord(innerMessage?.chat);
  return chat?.type === "private" || thread.channelId === message.author.userId;
}

function whatsappPhoneNumber(author: Message["author"], raw: unknown): string | undefined {
  const root = asRecord(raw);
  const rawMessage = asRecord(root?.message) ?? root;
  const contacts = Array.isArray(rawMessage?.contacts) ? rawMessage.contacts : [];
  const contact = asRecord(contacts[0]);
  const candidates = [
    author.userId,
    readString(rawMessage, "from", "wa_id", "recipient"),
    readString(contact, "wa_id", "user_id"),
  ];

  for (const candidate of candidates) {
    if (!candidate || !/^\+?[\d\s().-]+$/.test(candidate)) continue;
    const digits = candidate.replace(/\D/g, "");
    if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  }
  return undefined;
}

async function resolveMessageAuth(
  adapterName: string,
  author: Message["author"],
  raw: unknown,
  thread: Thread,
) {
  if (adapterName === "slack") {
    const teamId = slackTeamId(raw);
    if (!teamId) return null;
    const link = await fetchSlackLinkForMember(teamId, author.userId);
    if (!link) return null;
    return buildAppSessionAuth(link.appUserId, {
      email: author.email ?? link.slackEmail,
      name: author.fullName ?? link.slackDisplayName,
      slack_team_id: teamId,
      slack_user_id: author.userId,
      slack_user_name: author.userName ?? link.slackUserName,
      linked: "true",
    });
  }

  if (adapterName === "telegram") {
    const link = await fetchTelegramLinkForMember(author.userId);
    if (!link) return null;
    await saveDeliveryTarget(link.appUserId, "telegram", telegramChatId(thread, raw)).catch(() => undefined);
    return buildAppSessionAuth(link.appUserId, {
      name: author.fullName ?? link.telegramDisplayName,
      telegram_user_id: link.telegramUserId,
      telegram_username: author.userName ?? link.telegramUsername,
      linked: "true",
    });
  }

  if (adapterName === "whatsapp") {
    const phoneNumber = whatsappPhoneNumber(author, raw);
    if (!phoneNumber) return null;
    const link = await fetchPhoneLink(phoneNumber);
    if (!link) return null;
    return buildAppSessionAuth(link.appUserId, {
      name: author.fullName,
      phone_number: link.phoneNumber,
      linked: "true",
    });
  }

  return null;
}

async function toUserContent(message: Message): Promise<string | UserContent> {
  if (message.attachments.length === 0) return messageToUserContent(message);

  const content: Exclude<UserContent, string> = [];
  if (message.text.trim()) {
    content.push({ type: "text", text: message.text });
  }
  else {
    content.push({ type: "text", text: "Please review the attached file." });
  }

  for (const attachment of message.attachments) {
    if (attachment.size && attachment.size > MAX_ATTACHMENT_BYTES) {
      throw new Error("The attachment is larger than Thinky's 25 MB per-file limit.");
    }

    let data: Attachment["data"] | ArrayBuffer | undefined = attachment.data;
    if (!data && attachment.fetchData) {
      data = await attachment.fetchData();
    }
    if (data instanceof Blob) {
      data = await data.arrayBuffer();
    }

    if (data) {
      if (data.byteLength > MAX_ATTACHMENT_BYTES) {
        throw new Error("The attachment is larger than Thinky's 25 MB per-file limit.");
      }
      content.push({
        type: "file",
        data,
        filename: attachment.name,
        mediaType: attachment.mimeType ?? "application/octet-stream",
      });
      continue;
    }

    throw new Error("The provider did not expose attachment data for secure transfer.");
  }

  return content;
}

async function handleLinkCommand(thread: Thread, message: Message): Promise<boolean> {
  const adapterName = thread.id.split(":", 1)[0];
  const text = message.text.trim();

  if (adapterName === "telegram") {
    if (isBareStartCommand(text)) {
      await thread.post(
        "Hi, I'm Thinky. To link this chat, open Settings → Integrations, generate a Telegram link code, and send it to me here.",
      );
      return true;
    }

    const code = parseTelegramLinkCommand(text);
    if (!code) return false;
    if (!isTelegramPrivateChat(thread, message)) {
      await thread.post("To link your account, send the code to me in a private chat.");
      return true;
    }

    const result = await consumeTelegramLinkCodeRemote({
      code,
      telegramUserId: message.author.userId,
      telegramChatId: telegramChatId(thread, message),
      telegramUsername: message.author.userName,
      telegramDisplayName: message.author.fullName,
    });

    await thread.post(
      result.ok
        ? "Your Telegram account is now linked to Thinky. Messages here can use your profile and integrations."
        : result.reason === "expired"
          ? "That link code has expired. Generate a new one in Thinky → Settings → Integrations."
          : result.reason === "unavailable"
            ? "I couldn't verify that link code right now. Please try again in a moment."
            : "That link code is invalid. Generate a fresh code in Thinky → Settings → Integrations.",
    );
    return true;
  }

  if (adapterName === "slack") {
    const code = parseSlackLinkCommand(text);
    if (!code) return false;
    const teamId = slackTeamId(message.raw);
    if (!teamId) {
      await thread.post("I couldn't identify this Slack workspace. Please try the link code again in a direct message.");
      return true;
    }

    const result = await consumeSlackLinkCodeRemote({
      code,
      slackTeamId: teamId,
      slackUserId: message.author.userId,
      slackUserName: message.author.userName,
      slackDisplayName: message.author.fullName,
      slackEmail: message.author.email,
    });

    await thread.post(
      result.ok
        ? "Your Slack account is now linked to Thinky. Mentions and DMs can use your profile and integrations."
        : result.reason === "expired"
          ? "That link code has expired. Generate a new one in Thinky → Settings → Integrations."
          : "That link code is invalid. Generate a fresh code in Thinky → Settings → Integrations.",
    );
    return true;
  }

  return false;
}

async function handleInbound(thread: Thread, message: Message): Promise<void> {
  if (message.author.isBot || message.author.isMe || message.author.isSystem) return;
  if (await handleLinkCommand(thread, message)) return;

  const adapterName = thread.id.split(":", 1)[0];
  const auth = await resolveMessageAuth(adapterName, message.author, message.raw, thread);

  let content: string | UserContent;
  try {
    content = await toUserContent(message);
  }
  catch (error) {
    const tooLarge = error instanceof Error && error.message.includes("25 MB");
    await thread.post(
      tooLarge
        ? "That attachment is larger than Thinky's 25 MB per-file limit. Please send a smaller file."
        : "I couldn't safely read that attachment. Please try sending it again.",
    );
    if (!tooLarge) console.error(`[chat-sdk:${adapterName}] attachment processing failed`, error);
    return;
  }

  if (!auth) {
    const linkContext = `${accountLinkHelp(adapterName)}\n\nTreat the following as the user's message:`;
    content = typeof content === "string"
      ? `${linkContext}\n${content}`
      : [{ type: "text", text: linkContext }, ...content];
  }

  const shouldSubscribe = adapterName !== "telegram" || isTelegramPrivateChat(thread, message);
  if (shouldSubscribe) await thread.subscribe().catch(() => undefined);

  await thread.startTyping().catch(() => undefined);
  await send(content, {
    thread,
    auth,
    title: TITLE_BY_ADAPTER[adapterName as keyof typeof TITLE_BY_ADAPTER] ?? "Thinky",
  });
}

bot.onDirectMessage(handleInbound);
bot.onNewMention(handleInbound);
bot.onSubscribedMessage(handleInbound);

export default channel;
