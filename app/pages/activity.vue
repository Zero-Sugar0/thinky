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
  tag: string;
}

interface ActivityResponse {
  done: ActivityEntry[];
  events: ActivityEntry[];
  waiting: ActivityEntry[];
  watching: { id: string; title: string; dueAt: number | null }[];
  controls: { proactiveEnabled: boolean; proactiveFrequency: string | null; proactiveChannel: string | null };
}

const toast = useToast();
const { data, refresh } = await useFetch<ActivityResponse>("/api/activity");

const pending = reactive<Record<string, "approve" | "decline" | undefined>>({});

const frequencyLabel: Record<string, string> = { "2h": "every 2 hours", "4h": "every 4 hours", "8h": "every 8 hours", daily: "daily" };

const formatTime = (value: number | null) => {
  if (!value) return "";
  return new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
};

async function resolve(entry: ActivityEntry, decision: "approve" | "decline") {
  pending[entry.id] = decision;
  try {
    const result = await $fetch<{ ok: boolean; message: string }>(`/api/activity/${entry.id}/resolve`, {
      method: "POST",
      body: { decision },
    });
    toast.add({
      title: result.message,
      color: result.ok ? "success" : "error",
    });
    await refresh();
  }
  catch {
    toast.add({ title: "Could not update this proposal. Try again.", color: "error" });
  }
  finally {
    pending[entry.id] = undefined;
  }
}

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(() => void refresh(), 20_000);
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
      <div class="mx-auto w-full max-w-6xl min-w-0 px-3 pb-8 pt-[calc(var(--ui-header-height,3.5rem)+1.25rem)] sm:px-6 sm:pb-12 sm:pt-[calc(var(--ui-header-height,3.5rem)+1.75rem)]">
        <header class="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
          <div class="min-w-0">
            <h1 class="text-base font-semibold tracking-tight text-highlighted sm:text-lg">
              Activity
            </h1>
            <p class="mt-0.5 text-xs text-muted">
              What Thinky is tracking, what it has done, and what needs your decision.
            </p>
          </div>
          <div class="flex items-center gap-2 text-xs text-muted">
            <span
              class="inline-flex items-center gap-1.5 rounded-full border border-default bg-elevated px-2 py-0.5"
            >
              <span
                class="size-1.5 rounded-full"
                :class="data?.controls.proactiveEnabled ? 'bg-emerald-400' : 'bg-dimmed'"
              />
              Check-ins {{ data?.controls.proactiveEnabled ? "on" : "off" }}
              <template v-if="data?.controls.proactiveEnabled && data.controls.proactiveFrequency">
                · {{ frequencyLabel[data.controls.proactiveFrequency] ?? data.controls.proactiveFrequency }}
              </template>
            </span>
            <NuxtLink
              to="/settings/profile"
              class="text-primary hover:underline"
            >
              Change
            </NuxtLink>
          </div>
        </header>

        <div class="grid min-w-0 gap-4 sm:gap-5 lg:grid-cols-2">
          <div class="min-w-0 space-y-4 sm:space-y-5">
            <!-- Waiting for you -->
            <section class="space-y-2">
              <div class="flex items-center justify-between px-1">
                <h2 class="text-xs font-semibold text-highlighted">
                  Waiting for you
                </h2>
                <span class="rounded-full border border-default bg-elevated px-1.5 py-0.5 text-[10px] text-muted">
                  {{ data?.waiting.length ?? 0 }}
                </span>
              </div>
              <div class="rounded-xl border border-default bg-elevated/20 p-1.5">
                <p
                  v-if="!data?.waiting.length"
                  class="px-2.5 py-6 text-center text-xs text-muted"
                >
                  Nothing needs your decision. Proposals appear here, and you can also reply in chat.
                </p>
                <ul
                  v-else
                  class="space-y-1"
                >
                  <li
                    v-for="entry in data.waiting"
                    :key="entry.id"
                    class="rounded-lg border border-default/60 bg-default p-2.5"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <p class="min-w-0 text-sm font-medium leading-snug text-highlighted">
                        {{ entry.title }}
                      </p>
                      <span class="shrink-0 rounded border border-default px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-toned">
                        {{ entry.tag }}
                      </span>
                    </div>
                    <p
                      v-if="entry.detail"
                      class="mt-1 line-clamp-2 text-xs text-muted"
                    >
                      {{ entry.detail }}
                    </p>
                    <div class="mt-2 flex items-center justify-end gap-1.5">
                      <UButton
                        size="xs"
                        color="neutral"
                        variant="ghost"
                        :loading="pending[entry.id] === 'decline'"
                        :disabled="!!pending[entry.id]"
                        @click="resolve(entry, 'decline')"
                      >
                        Decline
                      </UButton>
                      <UButton
                        size="xs"
                        :loading="pending[entry.id] === 'approve'"
                        :disabled="!!pending[entry.id]"
                        @click="resolve(entry, 'approve')"
                      >
                        Approve
                      </UButton>
                    </div>
                  </li>
                </ul>
              </div>
            </section>

            <!-- Watching -->
            <section class="space-y-2">
              <div class="flex items-center justify-between px-1">
                <h2 class="text-xs font-semibold text-highlighted">
                  Watching
                </h2>
                <span class="rounded-full border border-default bg-elevated px-1.5 py-0.5 text-[10px] text-muted">
                  {{ data?.watching.length ?? 0 }}
                </span>
              </div>
              <div class="rounded-xl border border-default bg-elevated/20 p-1.5">
                <p
                  v-if="!data?.watching.length"
                  class="px-2.5 py-6 text-center text-xs text-muted"
                >
                  No upcoming due dates are being tracked.
                </p>
                <ul
                  v-else
                  class="divide-y divide-default/60"
                >
                  <li
                    v-for="task in data.watching"
                    :key="task.id"
                    class="flex items-center justify-between gap-3 px-2.5 py-2"
                  >
                    <span class="min-w-0 truncate text-xs text-highlighted">{{ task.title }}</span>
                    <span class="shrink-0 font-mono text-[10px] tabular-nums text-muted">{{ formatTime(task.dueAt) }}</span>
                  </li>
                </ul>
              </div>
            </section>
          </div>

          <div class="min-w-0 space-y-4 sm:space-y-5">
            <!-- Done on your behalf -->
            <section class="space-y-2">
              <div class="flex items-center justify-between px-1">
                <h2 class="text-xs font-semibold text-highlighted">
                  Done on your behalf
                </h2>
                <span class="rounded-full border border-default bg-elevated px-1.5 py-0.5 text-[10px] text-muted">
                  {{ data?.done.length ?? 0 }}
                </span>
              </div>
              <div class="rounded-xl border border-default bg-elevated/20 p-1.5">
                <p
                  v-if="!data?.done.length"
                  class="px-2.5 py-6 text-center text-xs text-muted"
                >
                  No actions yet.
                </p>
                <ol
                  v-else
                  class="divide-y divide-default/60"
                >
                  <li
                    v-for="entry in data.done"
                    :key="entry.id"
                    class="px-2.5 py-2"
                  >
                    <div class="flex items-center justify-between gap-3">
                      <span class="min-w-0 truncate text-xs font-medium text-highlighted">{{ entry.title }}</span>
                      <span class="shrink-0 font-mono text-[10px] tabular-nums text-muted">{{ formatTime(entry.createdAt) }}</span>
                    </div>
                    <p class="mt-0.5 text-[11px] text-muted">
                      {{ entry.kind }} · {{ entry.status }}<span v-if="entry.toolkit"> · {{ entry.toolkit }}</span>
                    </p>
                  </li>
                </ol>
              </div>
            </section>

            <!-- Events received -->
            <section class="space-y-2">
              <div class="flex items-center justify-between px-1">
                <h2 class="text-xs font-semibold text-highlighted">
                  Events received
                </h2>
                <span class="rounded-full border border-default bg-elevated px-1.5 py-0.5 text-[10px] text-muted">
                  {{ data?.events.length ?? 0 }}
                </span>
              </div>
              <div class="rounded-xl border border-default bg-elevated/20 p-1.5">
                <p
                  v-if="!data?.events.length"
                  class="px-2.5 py-6 text-center text-xs text-muted"
                >
                  No events from connected apps yet.
                </p>
                <ol
                  v-else
                  class="divide-y divide-default/60"
                >
                  <li
                    v-for="entry in data.events"
                    :key="entry.id"
                    class="flex items-center justify-between gap-3 px-2.5 py-2"
                  >
                    <span class="min-w-0 truncate text-xs text-highlighted">{{ entry.title }}</span>
                    <span class="shrink-0 font-mono text-[10px] tabular-nums text-muted">{{ formatTime(entry.createdAt) }}</span>
                  </li>
                </ol>
              </div>
            </section>
          </div>
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>
