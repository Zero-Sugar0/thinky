<script setup lang="ts">
// Live view of one browser tab. The server signs a short-lived link for the signed-in
// user's tab, and this card refreshes it while the agent is still working on the tab.
const props = defineProps<{
  tabId: string;
  active?: boolean;
  errorText?: string | null;
}>();

const viewerUrl = ref<string>();
const refreshing = ref(false);
const refreshFailed = ref(false);

const REFRESH_MS = 75_000;

async function refreshLink() {
  if (refreshing.value) return;
  refreshing.value = true;
  try {
    const result = await $fetch<{ url: string; expiresInSeconds: number }>("/api/browser/live-viewer", {
      method: "POST",
      body: { tabId: props.tabId },
    });
    viewerUrl.value = result.url;
    refreshFailed.value = false;
  }
  catch {
    refreshFailed.value = true;
  }
  finally {
    refreshing.value = false;
  }
}

let timer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  void refreshLink();
  timer = setInterval(() => {
    if (props.active) void refreshLink();
  }, REFRESH_MS);
});

onBeforeUnmount(() => clearInterval(timer));

watch(() => props.tabId, () => {
  viewerUrl.value = undefined;
  void refreshLink();
});
</script>

<template>
  <section
    class="my-3 w-full max-w-3xl overflow-hidden rounded-xl border border-default/70 bg-elevated/30"
    aria-label="Live browser view"
  >
    <header class="flex items-center justify-between gap-2 border-b border-default/60 px-3 py-2">
      <span class="flex items-center gap-1.5 text-xs font-medium text-highlighted">
        <span
          class="size-1.5 rounded-full"
          :class="active ? 'animate-pulse bg-emerald-400' : 'bg-dimmed'"
        />
        Live browser
      </span>
      <a
        v-if="viewerUrl"
        :href="viewerUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="text-[11px] text-primary hover:underline"
      >Open</a>
    </header>

    <div
      v-if="viewerUrl"
      class="h-[min(60dvh,360px)] min-h-[220px] w-full bg-default"
    >
      <iframe
        :key="viewerUrl"
        :src="viewerUrl"
        title="Live view of the browser tab"
        class="h-full w-full border-0"
        referrerpolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-forms"
      />
    </div>

    <p
      v-else
      class="p-3 text-xs"
      :class="errorText ? 'text-error' : 'text-muted'"
      role="status"
    >
      <template v-if="errorText">
        {{ errorText }}
      </template>
      <template v-else-if="refreshFailed">
        Could not load the live view. It will retry while the browser is active.
      </template>
      <template v-else>
        Preparing live view...
      </template>
    </p>
  </section>
</template>
