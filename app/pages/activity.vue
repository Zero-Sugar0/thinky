<script setup lang="ts">
import { displayActivityTitle, humanizeWords, toolkitFromSlug, toolkitLabel } from "~~/shared/utils/composio-labels";

interface ActivityEntry {
  tag?: string;
  id: string;
  kind: string;
  status: string;
  source: string;
  toolkit: string | null;
  title: string;
  detail: string;
  createdAt: number;
}

interface ActivityResponse {
  done: ActivityEntry[];
  events: ActivityEntry[];
  waiting: ActivityEntry[];
  watching: { id: string; title: string; dueAt: number | null }[];
  controls: { proactiveEnabled: boolean; proactiveFrequency: string | null; proactiveChannel: string | null };
}

const toast = useToast();
const { data, refresh, pending, error } = await useFetch<ActivityResponse>("/api/activity");

// Per-proposal state, so only the pressed button shows a spinner.
const resolving = reactive<Record<string, "approve" | "decline" | undefined>>({});

async function resolve(entry: ActivityEntry, decision: "approve" | "decline") {
  resolving[entry.id] = decision;
  try {
    const result = await $fetch<{ ok: boolean; message: string }>(`/api/activity/${entry.id}/resolve`, {
      method: "POST",
      body: { decision },
    });
    toast.add({ title: result.message, color: result.ok ? "success" : "error" });
    await refresh();
  }
  catch {
    toast.add({ title: "Could not update this proposal. Try again.", color: "error" });
  }
  finally {
    resolving[entry.id] = undefined;
  }
}

const formatTime = (value: number | null) => (value
  ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
  : "");

function activityTitle(entry: ActivityEntry) {
  return displayActivityTitle(entry.title);
}

// One readable line per entry: the app name, the state, and when it happened.
function activityMeta(entry: ActivityEntry) {
  const app = toolkitLabel(entry.toolkit ?? toolkitFromSlug(entry.title));
  return [app, humanizeWords(entry.status), formatTime(entry.createdAt)].filter(Boolean).join(" · ");
}

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(() => {
    if (document.visibilityState === "visible") void refresh();
  }, 15_000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <UDashboardPanel
    id="activity"
    class="min-h-0 overflow-x-hidden"
    :ui="{ body: 'p-0 sm:p-0' }"
  >
    <template #header>
      <AppNavbar />
    </template>
    <template #body>
      <div class="dashboard-page-content max-w-5xl space-y-5 pt-[calc(var(--ui-header-height,3.5rem)+1.25rem)] sm:pt-[calc(var(--ui-header-height,3.5rem)+1.5rem)]">
        <header class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <p class="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
              Your workspace
            </p>
            <h1 class="mt-1 text-lg font-semibold tracking-tight text-highlighted sm:text-xl">
              Activity
            </h1>
            <p class="mt-1 max-w-xl text-sm leading-5 text-muted">
              What Thinky is tracking, what it has done for you, and what needs your decision.
            </p>
          </div>
          <UButton
            icon="i-lucide-refresh-cw"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Refresh activity"
            title="Refresh activity"
            :loading="pending"
            @click="refresh()"
          />
        </header>

        <UAlert
          v-if="error"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          title="Could not load activity"
          description="Try refreshing the panel in a moment."
          role="alert"
        />
        <div
          v-else-if="pending && !data"
          class="flex min-h-40 items-center justify-center gap-2 text-sm text-muted"
          role="status"
        >
          <UIcon
            name="i-lucide-loader-circle"
            class="size-4 animate-spin"
            aria-hidden="true"
          />
          Loading activity…
        </div>
        <div
          v-else
          class="grid gap-3 sm:grid-cols-2"
        >
          <section class="min-w-0 space-y-2.5 overflow-hidden rounded-xl border border-default/70 bg-elevated/20 p-3.5 sm:col-span-2 sm:p-4">
            <h2 class="text-sm font-semibold text-highlighted">
              Waiting for you
            </h2>
            <p
              v-if="!data?.waiting.length"
              class="text-sm text-muted"
            >
              Nothing is waiting. Actions that need your yes appear here, and you can also answer them in the chat.
            </p>
            <ul
              v-else
              class="space-y-2"
            >
              <li
                v-for="entry in data.waiting"
                :key="entry.id"
                class="min-w-0 rounded-lg border border-default/50 bg-default/30 px-3 py-2.5"
              >
                <p class="text-sm font-medium break-words text-highlighted">
                  {{ activityTitle(entry) }}
                </p>
                <p class="text-xs break-words text-muted">
                  {{ entry.detail }}
                </p>
                <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <NuxtLink
                    to="/chat"
                    class="text-xs text-primary"
                  >
                    Review in chat
                  </NuxtLink>
                  <div class="flex items-center gap-1">
                    <span
                      v-if="entry.tag"
                      class="rounded border border-default px-1 py-px font-mono text-[10px] tracking-wider text-muted"
                    >{{ entry.tag }}</span>
                    <UButton
                      size="xs"
                      color="neutral"
                      variant="ghost"
                      :loading="resolving[entry.id] === 'decline'"
                      :disabled="!!resolving[entry.id]"
                      @click="resolve(entry, 'decline')"
                    >
                      Decline
                    </UButton>
                    <UButton
                      size="xs"
                      :loading="resolving[entry.id] === 'approve'"
                      :disabled="!!resolving[entry.id]"
                      @click="resolve(entry, 'approve')"
                    >
                      Approve
                    </UButton>
                  </div>
                </div>
              </li>
            </ul>
          </section>

          <section class="min-w-0 space-y-2.5 overflow-hidden rounded-xl border border-default/70 bg-elevated/20 p-3.5 sm:p-4">
            <h2 class="text-sm font-semibold text-highlighted">
              Watching
            </h2>
            <p
              v-if="!data?.watching.length"
              class="text-sm text-muted"
            >
              No upcoming due dates are being tracked.
            </p>
            <ul
              v-else
              class="space-y-2"
            >
              <li
                v-for="task in data.watching"
                :key="task.id"
                class="min-w-0 rounded-lg border border-default/50 bg-default/30 px-3 py-2.5"
              >
                <p class="text-sm break-words text-highlighted">
                  {{ task.title }}
                </p>
                <p class="mt-0.5 text-xs text-muted">
                  Due {{ formatTime(task.dueAt) }}
                </p>
              </li>
            </ul>
          </section>

          <section class="min-w-0 space-y-2.5 overflow-hidden rounded-xl border border-default/70 bg-elevated/20 p-3.5 sm:p-4">
            <h2 class="text-sm font-semibold text-highlighted">
              Done on your behalf
            </h2>
            <p
              v-if="!data?.done.length"
              class="text-sm text-muted"
            >
              No actions yet.
            </p>
            <ul
              v-else
              class="space-y-2"
            >
              <li
                v-for="entry in data.done"
                :key="entry.id"
                class="min-w-0 rounded-lg border border-default/50 bg-default/30 px-3 py-2.5"
              >
                <p class="text-sm font-medium break-words text-highlighted">
                  {{ activityTitle(entry) }}
                </p>
                <p class="mt-0.5 text-xs break-words text-muted">
                  {{ activityMeta(entry) }}
                </p>
              </li>
            </ul>
          </section>

          <section class="min-w-0 space-y-2.5 overflow-hidden rounded-xl border border-default/70 bg-elevated/20 p-3.5 sm:p-4">
            <h2 class="text-sm font-semibold text-highlighted">
              Events received
            </h2>
            <p
              v-if="!data?.events.length"
              class="text-sm text-muted"
            >
              No events from connected apps yet.
            </p>
            <ul
              v-else
              class="space-y-2"
            >
              <li
                v-for="entry in data.events"
                :key="entry.id"
                class="min-w-0 rounded-lg border border-default/50 bg-default/30 px-3 py-2.5"
              >
                <p class="text-sm font-medium break-words text-highlighted">
                  {{ activityTitle(entry) }}
                </p>
                <p class="mt-0.5 text-xs break-words text-muted">
                  {{ activityMeta(entry) }}
                </p>
              </li>
            </ul>
          </section>

          <section class="min-w-0 space-y-2.5 overflow-hidden rounded-xl border border-default/70 bg-elevated/20 p-3.5 sm:p-4">
            <h2 class="text-sm font-semibold text-highlighted">
              Controls
            </h2>
            <div class="rounded-lg border border-default/50 bg-elevated/20 p-3 text-sm">
              <p class="text-highlighted">
                Check-ins are {{ data?.controls.proactiveEnabled ? "on" : "off" }}
                <span
                  v-if="data?.controls.proactiveEnabled"
                  class="text-muted"
                >· {{ data.controls.proactiveFrequency }} · {{ data.controls.proactiveChannel }}</span>
              </p>
              <NuxtLink
                to="/settings/profile"
                class="mt-1 inline-block text-xs text-primary"
              >
                Change in settings
              </NuxtLink>
            </div>
          </section>
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>
