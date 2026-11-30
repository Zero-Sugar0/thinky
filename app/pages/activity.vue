<script setup lang="ts">
interface ActivityEntry {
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

const { data, refresh } = await useFetch<ActivityResponse>("/api/activity");

const formatTime = (value: number | null) => (value ? new Date(value).toLocaleString() : "");

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(() => void refresh(), 15_000);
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
      <div class="mx-auto w-full max-w-4xl space-y-8 px-3 pb-8 pt-[calc(var(--ui-header-height,3.5rem)+1.5rem)] sm:px-6 sm:pb-12 sm:pt-[calc(var(--ui-header-height,3.5rem)+2rem)]">
        <header>
          <h1 class="text-lg font-semibold tracking-tight text-highlighted sm:text-xl">
            Activity
          </h1>
          <p class="mt-1 text-sm text-muted">
            What Thinky is tracking, what it has done for you, and what needs your decision.
          </p>
        </header>

        <section class="space-y-3">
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
              class="rounded-lg border border-default/50 bg-elevated/20 p-3"
            >
              <p class="text-sm font-medium text-highlighted">
                {{ entry.title }}
              </p>
              <p class="text-xs text-muted">
                {{ entry.detail }}
              </p>
              <NuxtLink
                to="/"
                class="mt-1 inline-block text-xs text-primary"
              >
                Review in chat
              </NuxtLink>
            </li>
          </ul>
        </section>

        <section class="space-y-3">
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
              class="flex items-center justify-between gap-3 rounded-lg border border-default/50 bg-elevated/20 p-3"
            >
              <span class="text-sm text-highlighted">{{ task.title }}</span>
              <span class="shrink-0 font-mono text-[11px] text-muted">{{ formatTime(task.dueAt) }}</span>
            </li>
          </ul>
        </section>

        <section class="space-y-3">
          <h2 class="text-sm font-semibold text-highlighted">
            Done on your behalf
          </h2>
          <p
            v-if="!data?.done.length"
            class="text-sm text-muted"
          >
            No actions yet.
          </p>
          <ol
            v-else
            class="space-y-2"
          >
            <li
              v-for="entry in data.done"
              :key="entry.id"
              class="rounded-lg border border-default/50 bg-elevated/20 p-3"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-highlighted">{{ entry.title }}</span>
                <span class="shrink-0 font-mono text-[11px] text-muted">{{ formatTime(entry.createdAt) }}</span>
              </div>
              <p class="text-xs text-muted">
                {{ entry.kind }} · {{ entry.status }}<span v-if="entry.toolkit"> · {{ entry.toolkit }}</span>
              </p>
            </li>
          </ol>
        </section>

        <section class="space-y-3">
          <h2 class="text-sm font-semibold text-highlighted">
            Events received
          </h2>
          <p
            v-if="!data?.events.length"
            class="text-sm text-muted"
          >
            No events from connected apps yet.
          </p>
          <ol
            v-else
            class="space-y-2"
          >
            <li
              v-for="entry in data.events"
              :key="entry.id"
              class="flex items-center justify-between gap-3 rounded-lg border border-default/50 bg-elevated/20 p-3"
            >
              <span class="text-sm text-highlighted">{{ entry.title }}</span>
              <span class="shrink-0 font-mono text-[11px] text-muted">{{ formatTime(entry.createdAt) }}</span>
            </li>
          </ol>
        </section>

        <section class="space-y-3">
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
    </template>
  </UDashboardPanel>
</template>
