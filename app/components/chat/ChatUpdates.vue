<script setup lang="ts">
interface ChatUpdate {
  id: string;
  kind: string;
  content: string;
  createdAt: number;
}

const { data, refresh } = await useFetch<{ updates: ChatUpdate[] }>("/api/updates", { key: "chat-updates" });
const updates = computed(() => data.value?.updates ?? []);

const kindLabels: Record<string, string> = {
  review: "Update",
  reminder: "Reminder",
  check_in: "Check-in",
};

function labelFor(kind: string) {
  return kindLabels[kind] ?? "Update";
}

function timeFor(value: number) {
  return new Date(value).toLocaleString(undefined, { hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" });
}

async function dismiss(id: string) {
  // Remove it locally first so the card disappears at once.
  if (data.value) {
    data.value = { updates: data.value.updates.filter(update => update.id !== id) };
  }
  await $fetch(`/api/updates/${id}/read`, { method: "POST" }).catch(() => undefined);
  await refresh();
}
</script>

<template>
  <div
    v-if="updates.length"
    class="mx-auto w-full max-w-3xl min-w-0 space-y-1.5 px-3 pt-3 sm:px-4"
  >
    <article
      v-for="update in updates"
      :key="update.id"
      class="rounded-lg border border-default/70 bg-elevated/40 px-3 py-2.5 shadow-sm shadow-black/5"
    >
      <div class="flex items-center justify-between gap-2">
        <p class="text-[11px] text-muted">
          <span class="font-medium text-toned">{{ labelFor(update.kind) }}</span>
          · {{ timeFor(update.createdAt) }}
        </p>
        <UButton
          size="xs"
          color="neutral"
          variant="ghost"
          icon="i-lucide-x"
          aria-label="Dismiss update"
          @click="dismiss(update.id)"
        />
      </div>
      <p class="mt-1 whitespace-pre-line text-sm leading-relaxed text-highlighted">
        {{ update.content }}
      </p>
    </article>
  </div>
</template>
