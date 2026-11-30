<script setup lang="ts">
import type { FileUIPart } from "ai";

const props = defineProps<{ part: FileUIPart }>();
const isImage = computed(() => props.part.mediaType.startsWith("image/"));
const isVideo = computed(() => props.part.mediaType.startsWith("video/"));
const isAudio = computed(() => props.part.mediaType.startsWith("audio/"));
const label = computed(() => props.part.filename || "Attached file");
</script>

<template>
  <div
    v-if="isAudio || isVideo"
    class="flex max-w-full flex-col gap-2 rounded-xl bg-elevated/70 p-2 shadow-sm shadow-black/5"
  >
    <video
      v-if="isVideo"
      :src="part.url"
      controls
      preload="metadata"
      :aria-label="`Video attachment: ${label}`"
      class="max-h-40 max-w-full rounded-lg"
    />
    <audio
      v-else
      :src="part.url"
      controls
      preload="metadata"
      :aria-label="`Audio attachment: ${label}`"
      class="h-9 max-w-full"
    />
    <span class="min-w-0 px-1">
      <span class="block max-w-64 truncate text-xs font-medium text-highlighted">{{ label }}</span>
      <span class="block text-[11px] text-dimmed">{{ part.mediaType }}</span>
    </span>
  </div>

  <a
    v-else
    :href="part.url"
    :download="part.filename"
    target="_blank"
    rel="noopener noreferrer"
    class="group inline-flex max-w-full items-center gap-2 rounded-xl bg-elevated/70 p-1.5 text-left shadow-sm shadow-black/5 transition-colors hover:bg-accented"
  >
    <img
      v-if="isImage"
      :src="part.url"
      :alt="label"
      loading="lazy"
      decoding="async"
      class="size-14 rounded-lg object-cover"
    >
    <span
      v-else
      class="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted text-dimmed"
      aria-hidden="true"
    >
      <UIcon name="i-lucide-file" class="size-6" />
    </span>
    <span class="min-w-0 pe-2">
      <span class="block max-w-48 truncate text-xs font-medium text-highlighted">{{ label }}</span>
      <span class="block text-[11px] text-dimmed">{{ part.mediaType }}</span>
    </span>
  </a>
</template>
