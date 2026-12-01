<script setup lang="ts">
import { useId } from "vue";

const props = defineProps<{ source: string }>();
const colorMode = useColorMode();
const diagramId = `thinky-diagram-${useId().replace(/[^\w-]/g, "")}`;
const svg = ref("");
const error = ref(false);
const copied = ref(false);
const toast = useToast();
let renderVersion = 0;
let copiedTimer: ReturnType<typeof setTimeout> | undefined;

async function renderDiagram() {
  if (!import.meta.client || !props.source.trim()) return;
  const currentVersion = ++renderVersion;
  if (props.source.length > 20_000) {
    error.value = true;
    return;
  }
  svg.value = "";
  error.value = false;

  try {
    const { default: mermaid } = await import("mermaid");
    const isDark = colorMode.value === "dark";
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: isDark ? "dark" : "default",
      fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif",
      themeVariables: isDark
        ? {
            background: "transparent",
            primaryColor: "#171421",
            primaryTextColor: "#f3f0ff",
            primaryBorderColor: "#7865b8",
            lineColor: "#a78bfa",
            secondaryColor: "#121019",
            tertiaryColor: "#1b1728",
          }
        : {
            background: "transparent",
            primaryColor: "#f5f3ff",
            primaryTextColor: "#1e1b2e",
            primaryBorderColor: "#8b7ac7",
            lineColor: "#6750c7",
            secondaryColor: "#f8f7fc",
            tertiaryColor: "#efedf7",
          },
    });
    const result = await mermaid.render(`${diagramId}-${currentVersion}`, props.source.trim());
    if (currentVersion === renderVersion) svg.value = result.svg;
  }
  catch {
    if (currentVersion === renderVersion) error.value = true;
  }
}

async function copySource() {
  try {
    await navigator.clipboard.writeText(props.source);
    copied.value = true;
    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => { copied.value = false; }, 1800);
  }
  catch {
    toast.add({ title: "Could not copy diagram source", color: "error" });
  }
}

onMounted(() => {
  void renderDiagram();
});

watch(() => [props.source, colorMode.value] as const, () => {
  void renderDiagram();
});

onBeforeUnmount(() => {
  renderVersion++;
  if (copiedTimer) clearTimeout(copiedTimer);
});
</script>

<template>
  <figure class="my-2 min-w-0 overflow-hidden rounded-xl border border-violet-300/20 bg-elevated/35">
    <figcaption class="flex items-center justify-between gap-3 border-b border-default/70 px-3 py-2">
      <span class="inline-flex items-center gap-2 text-xs font-medium text-toned">
        <UIcon name="i-lucide-workflow" class="size-3.5 text-primary" aria-hidden="true" />
        Diagram
      </span>
      <UButton
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
        :aria-label="copied ? 'Diagram source copied' : 'Copy diagram source'"
        @click="copySource"
      >
        <span class="hidden sm:inline">{{ copied ? "Copied" : "Copy source" }}</span>
      </UButton>
    </figcaption>

    <div v-if="svg" class="max-w-full overflow-x-auto p-4" role="img" aria-label="Rendered Mermaid diagram">
      <!-- Mermaid runs with strict security and only its generated SVG, never raw model text, is inserted here. -->
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="mermaid-output mx-auto w-full min-w-0 max-w-full" v-html="svg" />
    </div>
    <div v-else-if="error" class="p-4">
      <UAlert
        color="warning"
        variant="subtle"
        title="This diagram could not be rendered"
        description="The original source is still available with the Copy source button."
      />
      <pre class="mt-3 max-h-72 overflow-auto rounded-lg bg-muted/60 p-3 font-mono text-xs leading-relaxed">{{ source }}</pre>
    </div>
    <div v-else class="flex min-h-28 items-center justify-center gap-2 text-xs text-muted" role="status">
      <UIcon name="i-lucide-loader-circle" class="size-4 animate-spin" aria-hidden="true" />
      Rendering diagram…
    </div>
  </figure>
</template>
