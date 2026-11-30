<script setup lang="ts">
type MessagingChannel = {
  id: "slack" | "telegram" | "whatsapp";
  name: string;
  path: string;
  configured: boolean;
};

const { data, error, pending } = await useFetch<{ channels: MessagingChannel[] }>(
  "/api/messaging-channels",
  { key: "messaging-channel-status" },
);
const toast = useToast();
const copiedPath = ref<string>();

const details: Record<MessagingChannel["id"], { icon: string; setup: string }> = {
  slack: {
    icon: "i-simple-icons-slack",
    setup: "Create a Slack app from the sample manifest below, replace its placeholder host, install it to your workspace, then add the bot token and signing secret to project environment variables.",
  },
  telegram: {
    icon: "i-simple-icons-telegram",
    setup: "Create a bot with BotFather, add its token and webhook secret to project environment variables, then register this endpoint with Telegram setWebhook.",
  },
  whatsapp: {
    icon: "i-simple-icons-whatsapp",
    setup: "In Meta for Developers, configure this callback URL and your verify token, subscribe to messages and user_id_update, then add the WhatsApp Cloud API credentials to project environment variables. Link the same sender number in Settings → Profile to use your Thinky account.",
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
            {{ channel.configured ? "Credentials ready" : "Needs credentials" }}
          </UBadge>
        </div>
        <p class="mt-1 text-xs leading-relaxed text-muted">
          {{ details[channel.id].setup }}
        </p>
        <p v-if="!channel.configured" class="mt-1 text-[11px] text-dimmed">
          The webhook activates after credentials are added and the agent is rebuilt.
        </p>

        <div class="mt-3 flex min-w-0 flex-wrap items-center gap-2">
          <code class="min-w-0 truncate rounded-lg bg-muted/70 px-2.5 py-1.5 font-mono text-[11px] text-toned">
            {{ channel.path }}
          </code>
          <a
            v-if="channel.id === 'slack'"
            href="/slack-app-manifest.yaml"
            download
            class="text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            Download manifest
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
