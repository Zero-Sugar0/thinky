<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: string;
  busy?: boolean;
  canSubmit?: boolean;
  error?: string | null;
  placeholder?: string;
}>(), {
  busy: false,
  canSubmit: undefined,
  error: null,
  placeholder: "Type your message here...",
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
  submit: [event: Event];
  stop: [];
}>();

const formRef = ref<HTMLFormElement | null>(null);
const textareaRef = ref<HTMLTextAreaElement | null>(null);

const ready = computed(() => props.canSubmit ?? props.modelValue.trim().length > 0);

function resize() {
  const el = textareaRef.value;
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
}

watch(() => props.modelValue, () => nextTick(resize));

function onKeydown(event: KeyboardEvent) {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  if (!props.busy && ready.value) formRef.value?.requestSubmit();
}

function onSubmit(event: Event) {
  event.preventDefault();
  if (props.busy) {
    emit("stop");
    return;
  }
  if (ready.value) emit("submit", event);
}

defineExpose({ focus: () => textareaRef.value?.focus() });
</script>

<template>
  <form
    ref="formRef"
    class="w-full min-w-0"
    @submit="onSubmit"
  >
    <div class="rounded-[1.35rem] border border-default/70 bg-elevated/40 p-1.5 shadow-sm shadow-black/5 transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20 sm:p-2">
      <slot name="attachments" />

      <textarea
        ref="textareaRef"
        :value="modelValue"
        rows="1"
        :placeholder="placeholder"
        aria-label="Message"
        class="block max-h-52 min-h-11 w-full resize-none rounded-2xl border border-default/70 bg-default px-3.5 py-2.5 text-[15px] leading-6 text-highlighted outline-none placeholder:text-dimmed focus:border-primary/60 focus:ring-2 focus:ring-primary/30 sm:px-4 sm:py-3"
        @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
        @keydown="onKeydown"
      />

      <div class="mt-1.5 flex items-center justify-between gap-2 px-0.5">
        <div class="flex min-w-0 items-center gap-1">
          <slot name="actions" />
        </div>
        <button
          type="submit"
          :aria-label="busy ? 'Stop response' : 'Send message'"
          :disabled="!busy && !ready"
          class="grid size-9 shrink-0 place-items-center rounded-xl bg-highlighted text-default transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-35"
        >
          <UIcon
            :name="busy ? 'i-lucide-square' : 'i-lucide-arrow-up'"
            class="size-4"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>

    <p
      v-if="error"
      class="mt-2 px-2 text-xs text-error"
      role="alert"
    >
      {{ error }}
    </p>
  </form>
</template>
