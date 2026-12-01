<script setup lang="ts">
type MessagingChannel = {
  id: "slack" | "telegram" | "whatsapp";
  name: string;
  path: string;
  configured: boolean;
  missingVariables: string[];
  botUsername?: string | null;
};

const { data, error, pending } = await useFetch<{ channels: MessagingChannel[] }>(
  "/api/messaging-channels",
  { key: "messaging-channel-status" },
);
const toast = useToast();
const copiedPath = ref<string>();
const configuringTelegram = ref(false);
const telegramWebhookConfigured = ref(false);
const telegramBotLink = computed(() => {
  const username = data.value?.channels.find(channel => channel.id === "telegram")?.botUsername?.replace(/^@/, "");
  return username ? `https://t.me/${encodeURIComponent(username)}` : undefined;
});

async function configureTelegramWebhook() {
  if (configuringTelegram.value) return;
  configuringTelegram.value = true;
  try {
    await $fetch("/api/telegram-webhook", { method: "POST" });
    telegramWebhookConfigured.value = true;
    toast.add({ title: "Telegram webhook configured", description: "Messages can now reach Thinky.", color: "success" });
  }
  catch {
    toast.add({ title: "Could not configure Telegram", description: "Check the bot credentials and try again from the deployed HTTPS site.", color: "error" });
  }
  finally {
    configuringTelegram.value = false;
  }
}

const details: Record<MessagingChannel["id"], { icon: string; setup: string }> = {
  slack: {
    icon: "i-simple-icons-slack",
    setup: "Download the manifest below; it already points to this deployment. Install the app in your workspace, then add its bot token and signing secret in project Vars.",
  },
  telegram: {
    icon: "i-simple-icons-telegram",
    setup: "Create your bot with BotFather and add the bot token and webhook secret in project Vars. Once configured, Thinky can register the webhook for you.",
  },
  whatsapp: {
    icon: "i-simple-icons-whatsapp",
    setup: "In Meta for Developers, add this callback URL, set the verify token, and subscribe to messages and user_id_update. Add the Cloud API credentials in project Vars, then save the same phone number in your Thinky profile.",
  },
};

async function copyWebhook(path: string) {
  if (!import.meta.client) return;
  const url = `${window.location.origin}${path}`;
  try {
    await navigator.clipboard.writeText(url);
    copiedPath.value = path;
    toast.add({ title: "Webhook URL copied", color: "success" });
    window.setTimeout(() => {
      if (copiedPath.value === path) copiedPath.value = undefined;
    }, 1800);
  }
  catch {
    toast.add({ title: "Could not copy the webhook URL", color: "error" });
  }
}
</script>

<template>
  <div v-if="pending" class="space-y-3 px-4 py-4">
    <USkeleton class="h-14 rounded-xl" />
    <USkeleton class="h-14 rounded-xl" />
    <USkeleton class="h-14 rounded-xl" />
  </div>

  <div v-else-if="error" class="px-4 py-3">
    <UAlert
      color="error"
      variant="subtle"
      title="Messaging status unavailable"
      description="Refresh the page to check provider credentials."
    />
  </div>

  <div v-else class="divide-y divide-default/40">
    <article
      v-for="channel in data?.channels ?? []"
      :key="channel.id"
      class="flex gap-3 px-4 py-4 sm:px-5"
    >
      <div class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-toned">
        <UIcon :name="details[channel.id].icon" class="size-[18px]" aria-hidden="true" />
      </div>

      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 class="text-sm font-medium text-highlighted">{{ channel.name }}</h3>
          <UBadge
            :color="channel.configured ? 'success' : 'neutral'"
            variant="subtle"
            size="xs"
          >
            {{ channel.configured ? "Credentials configured" : "Needs setup" }}
          </UBadge>
        </div>
        <p class="mt-1 text-xs leading-relaxed text-muted">
          {{ details[channel.id].setup }}
        </p>
        <div v-if="channel.missingVariables.length" class="mt-2 flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] text-dimmed">Missing Vars:</span>
          <code v-for="name in channel.missingVariables" :key="name" class="rounded-md border border-default bg-elevated/50 px-1.5 py-0.5 font-mono text-[10px] text-toned">{{ name }}</code>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <UButton
            v-if="channel.id === 'telegram' && channel.configured"
            size="xs"
            color="neutral"
            variant="outline"
            icon="i-simple-icons-telegram"
            :loading="configuringTelegram"
            @click="configureTelegramWebhook"
          >
            {{ telegramWebhookConfigured ? "Webhook configured" : "Configure Telegram webhook" }}
          </UButton>
          <a
            v-if="channel.id === 'telegram' && telegramBotLink"
            :href="telegramBotLink"
            target="_blank"
            rel="noopener noreferrer"
            class="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            Open Telegram bot
          </a>
          <UButton
            v-if="channel.id === 'whatsapp'"
            to="/settings/profile"
            size="xs"
            color="neutral"
            variant="outline"
            icon="i-lucide-phone"
          >
            Link phone number
          </UButton>
        </div>
        <p v-if="!channel.configured" class="mt-1 text-[11px] text-dimmed">
          Add the missing values in project Vars and redeploy to enable this channel.
        </p>

        <div class="mt-3 flex min-w-0 flex-wrap items-center gap-2">
          <code class="min-w-0 truncate rounded-lg bg-muted/70 px-2.5 py-1.5 font-mono text-[11px] text-toned">
            {{ channel.path }}
          </code>
          <a
            v-if="channel.id === 'slack'"
            href="/api/slack-app-manifest"
            class="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            Download Slack manifest
          </a>
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            :icon="copiedPath === channel.path ? 'i-lucide-check' : 'i-lucide-copy'"
            :aria-label="`Copy ${channel.name} webhook URL`"
            @click="copyWebhook(channel.path)"
          />
        </div>
      </div>
    </article>
  </div>
</template>
