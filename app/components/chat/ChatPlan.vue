<script setup lang="ts">
type StepStatus = "pending" | "running" | "done" | "blocked";

interface PlanStep {
  title: string;
  status: StepStatus;
}

const props = defineProps<{
  invocation: { input?: unknown; state?: string };
  streaming?: boolean;
}>();

const plan = computed<{ title: string; steps: PlanStep[] } | null>(() => {
  const input = props.invocation.input as { title?: unknown; steps?: unknown } | undefined;
  if (!input || typeof input.title !== "string" || !Array.isArray(input.steps)) return null;

  const steps = input.steps
    .filter((step): step is PlanStep => {
      const candidate = step as Partial<PlanStep>;
      return typeof candidate?.title === "string" && typeof candidate?.status === "string";
    });
  return steps.length ? { title: input.title, steps } : null;
});

const done = computed(() => plan.value?.steps.filter(step => step.status === "done").length ?? 0);
const total = computed(() => plan.value?.steps.length ?? 0);
const allDone = computed(() => total.value > 0 && done.value === total.value);

const icons: Record<StepStatus, string> = {
  done: "i-lucide-circle-check",
  running: "i-lucide-loader-circle",
  pending: "i-lucide-circle",
  blocked: "i-lucide-circle-alert",
};

const iconClass: Record<StepStatus, string> = {
  done: "text-emerald-500",
  running: "animate-spin text-primary",
  pending: "text-dimmed",
  blocked: "text-error",
};
</script>

<template>
  <section
    v-if="plan"
    class="chat-tool-step w-full min-w-0 rounded-xl border border-default/70 bg-elevated/30 p-3"
    :aria-label="`Plan: ${plan.title}`"
  >
    <header class="flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-2">
        <UIcon
          name="i-lucide-list-checks"
          class="size-4 shrink-0 text-muted"
          aria-hidden="true"
        />
        <h3 class="truncate text-sm font-medium text-highlighted">
          {{ plan.title }}
        </h3>
      </div>
      <span class="shrink-0 font-mono text-[11px] tabular-nums text-muted">
        {{ allDone ? "Done" : `${done} of ${total}` }}
      </span>
    </header>

    <div
      class="mt-2 h-1 w-full overflow-hidden rounded-full bg-elevated"
      role="progressbar"
      :aria-valuenow="done"
      :aria-valuemax="total"
    >
      <div
        class="h-full rounded-full bg-primary transition-[width] duration-300"
        :style="{ width: total ? `${(done / total) * 100}%` : '0%' }"
      />
    </div>

    <ol class="mt-3 space-y-2">
      <li
        v-for="(step, index) in plan.steps"
        :key="`${index}-${step.title}`"
        class="flex items-start gap-2.5 text-sm"
        :class="step.status === 'done' ? 'text-muted line-through decoration-dimmed/60' : 'text-default'"
      >
        <UIcon
          :name="icons[step.status]"
          :class="[iconClass[step.status], 'mt-0.5 size-4 shrink-0']"
          :aria-label="step.status"
        />
        <span class="min-w-0 leading-snug">{{ step.title }}</span>
      </li>
    </ol>
  </section>
</template>
