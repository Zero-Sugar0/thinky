<script setup lang="ts">
type Tone = "neutral" | "success" | "error";

interface ActionSection {
  label: string;
  value: string;
}

defineProps<{
  title: string;
  toolkit: string | null;
  status: string;
  tone: Tone;
  sections: ActionSection[];
}>();

const toneClasses: Record<Tone, string> = {
  neutral: "border-default/70 bg-elevated/60 text-muted",
  success: "border-success/25 bg-success/10 text-success",
  error: "border-error/25 bg-error/10 text-error",
};
</script>

<template>
  <details
    data-no-tap
    class="group w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-default/70 bg-elevated/30"
  >
    <summary class="flex min-w-0 cursor-pointer list-none items-center gap-3 px-3 py-2.5 outline-none transition-colors hover:bg-elevated/50 focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
      <span
        class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
        aria-hidden="true"
      >
        <UIcon
          name="i-lucide-plug"
          class="size-4"
        />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-xs text-muted">{{ toolkit ?? "App action" }}</span>
        <span class="block truncate text-sm font-medium text-highlighted">{{ title }}</span>
      </span>
      <span
        class="shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium"
        :class="toneClasses[tone]"
      >
        {{ status }}
      </span>
      <UIcon
        name="i-lucide-chevron-down"
        class="size-4 shrink-0 text-dimmed transition-transform group-open:rotate-180"
        aria-hidden="true"
      />
    </summary>

    <dl
      v-if="sections.length"
      class="space-y-2.5 border-t border-default/60 px-3 py-2.5"
    >
      <div
        v-for="section in sections"
        :key="section.label"
        class="min-w-0"
      >
        <dt class="text-[11px] font-medium uppercase tracking-wider text-dimmed">
          {{ section.label }}
        </dt>
        <dd class="mt-1 min-w-0">
          <pre class="max-h-56 overflow-auto rounded-lg bg-default/60 p-2 font-mono text-xs whitespace-pre-wrap break-words text-muted">{{ section.value }}</pre>
        </dd>
      </div>
    </dl>
  </details>
</template>
