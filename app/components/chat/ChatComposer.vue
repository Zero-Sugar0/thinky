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
    <!-- The whole box is the input: no inner border, and every control lives inside it. -->
    <div class="flex flex-col overflow-hidden rounded-[1.5rem] border border-default bg-elevated/40 shadow-sm shadow-black/5 transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15">
      <slot name="attachments" />

      <textarea
        ref="textareaRef"
        :value="modelValue"
        rows="1"
        :placeholder="placeholder"
        aria-label="Message"
        class="block max-h-52 min-h-12 w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-[15px] leading-6 text-highlighted outline-none placeholder:text-dimmed"
        @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
        @keydown="onKeydown"
      />

      <div class="flex items-center justify-between gap-2 px-2 pb-2 pt-1">
        <div class="flex min-w-0 items-center gap-0.5">
          <slot name="actions" />
        </div>
        <div class="flex shrink-0 items-center gap-0.5">
          <slot name="voice" />
          <button
            type="submit"
            :aria-label="busy ? 'Stop response' : 'Send message'"
            :disabled="!busy && !ready"
            class="grid size-8 place-items-center rounded-full bg-highlighted text-default transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-35"
          >
            <UIcon
              :name="busy ? 'i-lucide-square' : 'i-lucide-arrow-up'"
              class="size-4"
              aria-hidden="true"
            />
          </button>
        </div>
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
