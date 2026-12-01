<script setup lang="ts">
import type { ECharts, EChartsCoreOption } from "echarts/core";

type ChartKind = "bar" | "line" | "pie";
type ChartSeries = { name: string; data: number[] };
type ChartDefinition = {
  type: ChartKind;
  title: string;
  labels: string[];
  series: ChartSeries[];
  unit?: string;
};

const props = defineProps<{ source: string }>();
const colorMode = useColorMode();
const chartElement = ref<HTMLDivElement | null>(null);
const chartError = ref("");
const copied = ref(false);
const toast = useToast();
let chart: ECharts | undefined;
let resizeObserver: ResizeObserver | undefined;
let copiedTimer: ReturnType<typeof setTimeout> | undefined;
let renderVersion = 0;

function parseDefinition(source: string): ChartDefinition {
  if (source.length > 10_000) throw new Error("Chart data is too large to render.");
  const value: unknown = JSON.parse(source);
  if (!value || typeof value !== "object") throw new Error("Chart data must be a JSON object.");
  const record = value as Record<string, unknown>;
  const type = record.type;
  if (type !== "bar" && type !== "line" && type !== "pie") {
    throw new Error("Chart type must be bar, line, or pie.");
  }
  if (!Array.isArray(record.labels) || record.labels.length === 0 || record.labels.length > 32
    || !record.labels.every(label => typeof label === "string" && label.length <= 80)) {
    throw new Error("Provide between 1 and 32 short labels.");
  }
  if (!Array.isArray(record.series) || record.series.length === 0 || record.series.length > 4) {
    throw new Error("Provide between 1 and 4 data series.");
  }

  const labels = record.labels as string[];
  const series = record.series.map((candidate) => {
    if (!candidate || typeof candidate !== "object") throw new Error("Each data series needs a name and values.");
    const row = candidate as Record<string, unknown>;
    if (typeof row.name !== "string" || !row.name.trim() || !Array.isArray(row.data)
      || row.data.length !== labels.length
      || !row.data.every(number => typeof number === "number" && Number.isFinite(number))) {
      throw new Error("Each series must contain one finite number for every label.");
    }
    return { name: row.name.trim().slice(0, 80), data: row.data as number[] };
  });
  if (type === "pie" && (series.length !== 1 || series[0]!.data.some(number => number < 0))) {
    throw new Error("Pie charts need one series with non-negative values.");
  }

  return {
    type,
    title: typeof record.title === "string" ? record.title.trim().slice(0, 120) || "Chart" : "Chart",
    labels,
    series,
    unit: typeof record.unit === "string" ? record.unit.slice(0, 16) : undefined,
  };
}

const definition = computed(() => {
  try {
    return parseDefinition(props.source);
  }
  catch {
    return undefined;
  }
});

const chartDescription = computed(() => {
  const value = definition.value;
  if (!value) return "Chart data could not be read.";
  const dataSummary = value.series
    .map(series => `${series.name}: ${series.data.length} values`)
    .join("; ");
  return `${value.title}. ${value.type} chart with ${value.labels.length} categories. ${dataSummary}.`;
});

function buildOption(value: ChartDefinition): EChartsCoreOption {
  const isDark = colorMode.value === "dark";
  const foreground = isDark ? "#e9e6f1" : "#334155";
  const muted = isDark ? "#9a94a8" : "#64748b";
  const grid = isDark ? "rgba(255,255,255,.09)" : "rgba(15,23,42,.10)";
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--thinky-accent").trim() || "#6750c7";
  const palette = [accent, "#56b4c5", "#c084fc", "#eab66a"];

  if (value.type === "pie") {
    const firstSeries = value.series[0]!;
    return {
      animationDuration: 420,
      color: palette,
      tooltip: { trigger: "item", formatter: "{b}: {c}" },
      aria: { enabled: true, description: chartDescription.value },
      series: [{
        name: firstSeries.name,
        type: "pie",
        radius: ["38%", "72%"],
        center: ["50%", "52%"],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: isDark ? "#111016" : "#ffffff", borderWidth: 2, borderRadius: 5 },
        label: { color: foreground, formatter: "{b}  {d}%", fontSize: 11 },
        labelLine: { lineStyle: { color: muted } },
        data: value.labels.map((name, index) => ({ name, value: firstSeries.data[index] })),
      }],
    };
  }

  return {
    animationDuration: 420,
    color: palette,
    tooltip: { trigger: "axis", axisPointer: { type: value.type === "bar" ? "shadow" : "line" } },
    aria: { enabled: true, description: chartDescription.value },
    grid: { left: 12, right: 14, top: 12, bottom: 28, containLabel: true },
    xAxis: {
      type: "category",
      data: value.labels,
      axisLabel: { color: muted, fontSize: 10, hideOverlap: true },
      axisLine: { lineStyle: { color: grid } },
      axisTick: { show: false },
    },
    yAxis: {
      type: "value",
      axisLabel: { color: muted, fontSize: 10, formatter: (number: number) => `${number}${value.unit ?? ""}` },
      splitLine: { lineStyle: { color: grid, type: "dashed" } },
    },
    series: value.series.map(series => ({
      name: series.name,
      type: value.type,
      data: series.data,
      ...(value.type === "bar"
        ? { barMaxWidth: 34, itemStyle: { borderRadius: [4, 4, 0, 0] } }
        : { smooth: true, symbol: "circle", symbolSize: 6, lineStyle: { width: 2.5 } }),
    })),
  };
}

async function renderChart() {
  if (!import.meta.client || !chartElement.value) return;
  const currentVersion = ++renderVersion;
  chartError.value = "";
  const value = definition.value;
  if (!value) {
    chart?.dispose();
    chart = undefined;
    chartError.value = "This chart needs valid chart JSON. Copy the source to edit it.";
    return;
  }

  try {
    const [core, charts, components, renderers] = await Promise.all([
      import("echarts/core"),
      import("echarts/charts"),
      import("echarts/components"),
      import("echarts/renderers"),
    ]);
    if (currentVersion !== renderVersion || !chartElement.value) return;

    core.use([
      charts.BarChart,
      charts.LineChart,
      charts.PieChart,
      components.GridComponent,
      components.LegendComponent,
      components.TooltipComponent,
      components.AriaComponent,
      renderers.CanvasRenderer,
    ]);
    if (!chart) chart = core.init(chartElement.value, undefined, { renderer: "canvas" });
    chart.setOption(buildOption(value), { notMerge: true });
  }
  catch {
    if (currentVersion === renderVersion) chartError.value = "This chart could not be rendered.";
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
    toast.add({ title: "Could not copy chart data", color: "error" });
  }
}

onMounted(() => {
  void renderChart();
  if (chartElement.value) {
    resizeObserver = new ResizeObserver(() => chart?.resize());
    resizeObserver.observe(chartElement.value);
  }
});

watch(() => [props.source, colorMode.value] as const, () => {
  void renderChart();
});

onBeforeUnmount(() => {
  renderVersion++;
  resizeObserver?.disconnect();
  chart?.dispose();
  if (copiedTimer) clearTimeout(copiedTimer);
});
</script>

<template>
  <figure class="my-2 min-w-0 overflow-hidden rounded-xl border border-violet-300/20 bg-elevated/35">
    <figcaption class="flex items-center justify-between gap-3 border-b border-default/70 px-3 py-2">
      <span class="inline-flex min-w-0 items-center gap-2 text-xs font-medium text-toned">
        <UIcon name="i-lucide-chart-no-axes-combined" class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span class="truncate">{{ definition?.title ?? "Chart" }}</span>
      </span>
      <UButton
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
        :aria-label="copied ? 'Chart source copied' : 'Copy chart source'"
        @click="copySource"
      >
        <span class="hidden sm:inline">{{ copied ? "Copied" : "Copy data" }}</span>
      </UButton>
    </figcaption>

    <div v-if="definition" class="p-2 sm:p-4">
      <div
        ref="chartElement"
        class="h-56 w-full sm:h-64"
        role="img"
        :aria-label="chartDescription"
      />
      <p class="sr-only">{{ chartDescription }}</p>
      <p v-if="chartError" class="mt-2 text-xs text-error" role="alert">
        {{ chartError }}
      </p>
    </div>
    <div v-else class="p-4">
      <UAlert color="warning" variant="subtle" title="Chart data could not be read" :description="chartError || 'Use the documented chart JSON format.'" />
      <pre class="mt-3 max-h-72 overflow-auto rounded-lg bg-muted/60 p-3 font-mono text-xs leading-relaxed">{{ source }}</pre>
    </div>
  </figure>
</template>
