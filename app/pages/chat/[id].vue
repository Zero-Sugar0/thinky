<script setup lang="ts">
import type { DropdownMenuItem } from "@nuxt/ui";
import type { ThreadRecord } from "#shared/types/thread";
import { useChatNavigation, refreshThreadList } from "~/composables/chat/navigation";
import { useAuthorizationChallenges } from "~/composables/chat/useAuthorizationChallenges";
import { useStreamLog } from "~/composables/chat/stream-log";
import { useChatSession } from "~/composables/chat/useChatSession";

const route = useRoute();
const chatId = computed(() => route.params.id as string);

// Fetched during the server render too, so the thread's durable session id is
// known before the chat session binds to it.
const requestFetch = useRequestFetch();

const { data, error, pending: resumePending } = await useAsyncData(
  () => `thread-${chatId.value}`,
  () => requestFetch<{ thread: ThreadRecord }>(`/api/threads/${chatId.value}`),
  { watch: [chatId] },
);

if (error.value || !data.value?.thread) {
  await navigateTo("/chat");
}

const thread = computed(() => data.value!.thread);

const {
  messages,
  status,
  error: chatError,
  isBusy,
  send,
  respond,
  cancel,
  retry,
} = useChatSession(thread.value);

const { consumePendingOnMount } = useChatNavigation(chatId);
const { resetTurnEventCounts } = useStreamLog();
const { pendingChallenges, failedChallenges, tryResumeConnectedChallenges } = useAuthorizationChallenges();

const input = ref("");
const attachmentInput = ref<HTMLInputElement>();
const attachments = ref<Array<{
  data: string;
  filename: string;
  mediaType: string;
  previewUrl?: string;
  size: number;
}>>([]);
const preparingAttachments = ref(false);
const canSubmitNow = computed(() => (input.value.trim().length > 0 || attachments.value.length > 0) && !preparingAttachments.value);
const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
const MAX_ATTACHMENT_COUNT = 5;

function openAttachmentPicker() {
  if (!preparingAttachments.value) attachmentInput.value?.click();
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The selected file could not be read."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("The selected file could not be read."));
    reader.readAsDataURL(file);
  });
}

async function handleAttachmentChange(event: Event) {
  const fileInput = event.target as HTMLInputElement;
  const files = Array.from(fileInput.files ?? []);
  fileInput.value = "";
  if (files.length === 0) return;

  const existingSize = attachments.value.reduce((total, file) => total + file.size, 0);
  const selectedSize = files.reduce((total, file) => total + file.size, 0);
  if (attachments.value.length + files.length > MAX_ATTACHMENT_COUNT) {
    toast.add({ title: `Choose up to ${MAX_ATTACHMENT_COUNT} files per message`, color: "warning" });
    return;
  }
  if (existingSize + selectedSize > MAX_ATTACHMENT_BYTES) {
    toast.add({ title: "Attachments must total 25 MB or less", color: "warning" });
    return;
  }

  preparingAttachments.value = true;
  const staged: typeof attachments.value = [];
  try {
    for (const file of files) {
      staged.push({
        data: await readFileAsDataUrl(file),
        filename: file.name,
        mediaType: file.type || "application/octet-stream",
        previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        size: file.size,
      });
    }
    attachments.value = [...attachments.value, ...staged];
  }
  catch {
    staged.forEach(file => file.previewUrl && URL.revokeObjectURL(file.previewUrl));
    toast.add({ title: "Could not read the selected files", color: "error" });
  }
  finally {
    preparingAttachments.value = false;
  }
}

function removeAttachment(index: number) {
  const [removed] = attachments.value.splice(index, 1);
  if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
}

function formatFileSize(size: number) {
  return size < 1024 * 1024
    ? `${Math.max(1, Math.round(size / 1024))} KB`
    : `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

watch(status, (value) => {
  if (value === "submitted") {
    resetTurnEventCounts();
  }
});

onMounted(() => {
  void refreshThreadList();
  void tryResumeConnectedChallenges({ skipIfBusy: isBusy.value });

  if (import.meta.client) {
    const onFocus = () => {
      void tryResumeConnectedChallenges({ skipIfBusy: isBusy.value });
    };
    window.addEventListener("focus", onFocus);
    onUnmounted(() => window.removeEventListener("focus", onFocus));
  }

  consumePendingOnMount(send);
});

const toast = useToast();
const recording = ref(false);
const transcribing = ref(false);
let recorder: MediaRecorder | undefined;
let recordedChunks: Blob[] = [];

// Records a short clip, transcribes it on the server, and places the text in the composer for review.
async function toggleRecording() {
  if (transcribing.value) return;

  if (recording.value) {
    recorder?.stop();
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    toast.add({ title: "Voice input is not supported in this browser", color: "error" });
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
    ].find(type => MediaRecorder.isTypeSupported(type));
    recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recordedChunks = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) recordedChunks.push(event.data);
    };

    recorder.onstop = async () => {
      stream.getTracks().forEach(track => track.stop());
      recording.value = false;

      const blob = new Blob(recordedChunks, { type: recorder?.mimeType || mimeType || "audio/webm" });
      if (blob.size === 0) return;

      transcribing.value = true;
      try {
        const response = await fetch("/api/voice/transcribe", {
          method: "POST",
          headers: { "content-type": blob.type },
          body: blob,
        });
        if (!response.ok) {
          const payload = await response.json().catch(() => null) as { statusMessage?: string; message?: string } | null;
          throw new Error(payload?.statusMessage || payload?.message || `Transcription failed (${response.status})`);
        }

        const { text } = await response.json() as { text: string };
        if (text) {
          input.value = input.value.trim() ? `${input.value.trim()} ${text}` : text;
        }
        else {
          toast.add({ title: "No speech detected", color: "warning" });
        }
      }
      catch (error) {
        toast.add({
          title: "Could not transcribe that recording",
          description: error instanceof Error ? error.message : "Please check your microphone and try again.",
          color: "error",
        });
      }
      finally {
        transcribing.value = false;
      }
    };

    recorder.start();
    recording.value = true;
  }
  catch {
    toast.add({ title: "Microphone access was blocked", color: "error" });
  }
}

onUnmounted(() => {
  if (recording.value) recorder?.stop();
  attachments.value.forEach(file => file.previewUrl && URL.revokeObjectURL(file.previewUrl));
});

function handleSubmit(e: Event) {
  e.preventDefault();
  const text = input.value.trim();
  if ((!text && attachments.value.length === 0) || isBusy.value || preparingAttachments.value) return;

  const selectedAttachments = attachments.value.map(({ data, mediaType, filename }) => ({
    data,
    mediaType,
    filename,
  }));
  attachments.value.forEach(file => file.previewUrl && URL.revokeObjectURL(file.previewUrl));
  attachments.value = [];
  input.value = "";
  void send(text, selectedAttachments);
}

function handleInputResponses(responses: Parameters<typeof respond>[0]) {
  void respond(responses);
}

const composerMenuItems = computed<DropdownMenuItem[][]>(() => [[
  {
    label: "Add photos & files",
    icon: "i-lucide-paperclip",
    onSelect: openAttachmentPicker,
  },
  {
    label: recording.value ? "Stop voice recording" : "Dictate a message",
    icon: recording.value ? "i-lucide-square" : "i-lucide-mic",
    onSelect: toggleRecording,
  },
]]);
</script>

<template>
  <UDashboardPanel
    id="chat"
    class="relative min-h-0 min-w-0 chat-workspace"
    :ui="{ body: 'p-0 sm:p-0 overscroll-none' }"
  >
    <template #header>
      <AppNavbar>
        <template #title>
          <p class="truncate text-sm font-medium text-highlighted">
            {{ thread.title }}
          </p>
        </template>
      </AppNavbar>
    </template>

    <template #body>
      <ChatUpdates />
      <div
        v-if="resumePending"
        class="flex flex-1 items-center justify-center text-sm text-dimmed"
      >
        Loading chat…
      </div>

      <div
        v-else
        class="flex min-h-0 min-w-0 flex-1 overflow-hidden"
      >
        <UContainer class="mx-auto flex h-full w-full max-w-6xl min-h-0 min-w-0 flex-1 flex-col gap-3 px-3 pb-[env(safe-area-inset-bottom)] sm:px-6">
          <UChatMessages
            should-auto-scroll
            :messages="messages"
            :status="status"
            :spacing-offset="72"
            :assistant="{
              side: 'left',
              variant: 'naked',
              ui: {
                container: 'me-auto flex w-full min-w-0 max-w-2xl items-start gap-2 pb-1.5',
                content: 'w-full min-w-0 space-y-1 text-sm leading-relaxed',
                body: 'w-full min-w-0',
              },
            }"
            :user="{
              side: 'right',
              variant: 'naked',
              ui: {
                container: 'ms-auto flex w-full max-w-full justify-end pb-2',
                content: 'flex w-full max-w-full justify-end space-y-1',
                body: 'flex w-full max-w-full justify-end',
                header: 'mb-1 justify-end',
              },
            }"
            class="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-(--ui-header-height) pb-3"
          >
            <template #indicator>
              <ChatActivityIndicator />
            </template>

            <template #content="{ message }">
              <ChatMessageContentEve
                :message="message"
                :status="status"
                :is-last="message.id === messages.at(-1)?.id"
                :can-respond="!isBusy"
                @input-responses="handleInputResponses"
                @retry="retry()"
                @edit="(text: string) => { input = text }"
              />
            </template>
          </UChatMessages>

          <ProactiveSuggestionBanner
            :thread-id="chatId"
            @select="(text: string) => { input = text; }"
          />

          <div
            v-if="pendingChallenges.length || failedChallenges.length"
            class="space-y-2"
          >
            <AgentAuthorizationRequest
              v-for="challenge in pendingChallenges"
              :key="`pending-${challenge.name}`"
              :challenge="challenge"
            />
            <AgentAuthorizationRequest
              v-for="challenge in failedChallenges"
              :key="`failed-${challenge.name}`"
              :challenge="challenge"
            />
          </div>

          <p
            v-if="recording || transcribing || preparingAttachments"
            class="px-3 text-xs text-muted"
            role="status"
            aria-live="polite"
          >
            {{ recording ? "Recording… tap the microphone again to finish." : transcribing ? "Transcribing audio…" : "Preparing attachments…" }}
          </p>
          <ChatComposer
            v-model="input"
            class="chat-composer sticky bottom-1 z-10 [view-transition-name:chat-prompt]"
            :busy="isBusy"
            :can-submit="canSubmitNow"
            :error="chatError?.message ?? null"
            @submit="handleSubmit"
            @stop="cancel()"
          >
            <template #attachments>
              <div
                v-if="attachments.length"
                class="flex flex-wrap gap-1.5 px-1 pb-2 pt-1"
              >
                <span
                  v-for="(file, index) in attachments"
                  :key="`${file.filename}-${index}`"
                  class="inline-flex max-w-56 min-w-0 items-center gap-2 rounded-xl border border-default/70 bg-default px-2 py-1.5"
                >
                  <img
                    v-if="file.previewUrl"
                    :src="file.previewUrl"
                    :alt="`Preview of ${file.filename}`"
                    class="size-8 shrink-0 rounded-lg object-cover"
                  >
                  <UIcon
                    v-else
                    :name="file.mediaType.startsWith('audio/') ? 'i-lucide-file-audio' : file.mediaType.startsWith('video/') ? 'i-lucide-file-video' : 'i-lucide-file'"
                    class="ms-0.5 size-4 shrink-0 text-dimmed"
                    aria-hidden="true"
                  />
                  <span class="min-w-0">
                    <span
                      class="block max-w-36 truncate text-xs font-medium text-highlighted"
                      :title="file.filename"
                    >
                      {{ file.filename }}
                    </span>
                    <span class="block text-[10px] text-dimmed">
                      {{ formatFileSize(file.size) }}
                    </span>
                  </span>
                  <UButton
                    icon="i-lucide-x"
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    :aria-label="`Remove ${file.filename}`"
                    @click="removeAttachment(index)"
                  />
                </span>
              </div>
            </template>

            <template #voice>
              <UButton
                :icon="recording ? 'i-lucide-square' : 'i-lucide-mic'"
                :color="recording ? 'error' : 'neutral'"
                :variant="recording ? 'soft' : 'ghost'"
                size="sm"
                class="size-8 rounded-full p-0"
                :loading="transcribing"
                :disabled="transcribing || preparingAttachments"
                :aria-label="recording ? 'Stop voice recording' : 'Dictate a message'"
                :title="recording ? 'Stop recording' : 'Dictate a message'"
                @click="toggleRecording"
              />
            </template>

            <template #actions>
              <input
                ref="attachmentInput"
                type="file"
                accept="*/*"
                multiple
                class="sr-only"
                :disabled="preparingAttachments"
                @change="handleAttachmentChange"
              >
              <UDropdownMenu
                :items="composerMenuItems"
                :content="{ align: 'start', side: 'top', collisionPadding: 12 }"
                :ui="{ content: 'min-w-48 p-1' }"
              >
                <UButton
                  icon="i-lucide-plus"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  class="rounded-full"
                  :loading="preparingAttachments"
                  :disabled="preparingAttachments"
                  aria-label="Add to message"
                  title="Add to message"
                />
              </UDropdownMenu>
              <ChatStreamInspector :status="status" />
            </template>
          </ChatComposer>
        </UContainer>
      </div>
    </template>
  </UDashboardPanel>
</template>
