<script setup lang="ts">
type Segment =
  | { type: "markdown"; key: string; value: string }
  | { type: "mermaid" | "chart"; key: string; value: string };

const props = defineProps<{
  value: string;
  streaming?: boolean;
}>();

const segments = computed<Segment[]>(() => {
  const result: Segment[] = [];
  const blockPattern = /```(mermaid|chart)[^\S\r\n]*\r?\n([\s\S]*?)```/gi;
  let cursor = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = blockPattern.exec(props.value)) !== null) {
    const before = props.value.slice(cursor, match.index);
    if (before) result.push({ type: "markdown", key: `markdown-${key++}`, value: before });
    result.push({
      type: match[1]!.toLowerCase() as "mermaid" | "chart",
      key: `visual-${key++}`,
      value: match[2]!.trim(),
    });
    cursor = match.index + match[0].length;
  }

  const remainder = props.value.slice(cursor);
  if (remainder || result.length === 0) {
    result.push({ type: "markdown", key: `markdown-${key}`, value: remainder });
  }
  return result;
});
</script>

<template>
  <div class="flex min-w-0 flex-col gap-3">
    <template v-for="segment in segments" :key="segment.key">
      <ChatComark
        v-if="segment.type === 'markdown'"
        :value="segment.value"
        :streaming="streaming"
      />
      <ChatMermaidBlock
        v-else-if="segment.type === 'mermaid'"
        :source="segment.value"
      />
      <ChatChartBlock
        v-else
        :source="segment.value"
      />
    </template>
  </div>
</template>
