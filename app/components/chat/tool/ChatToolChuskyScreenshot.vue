<script setup lang="ts">
const props = defineProps<{
  image: { mimeType: string; data: string };
}>();

const src = computed(() => `data:${props.image.mimeType};base64,${props.image.data}`);
</script>

<template>
  <figure class="my-3 w-full max-w-3xl overflow-hidden rounded-xl border border-default/70 bg-elevated/30">
    <img
      :src="src"
      alt="Screenshot of the browser tab"
      class="block h-auto w-full"
      loading="lazy"
    >
  </figure>
</template>
