import type { EveMessageData } from "eve/vue";
import type { UIMessage, UserContent } from "ai";
import type { ThreadRecord } from "#shared/types/thread";
import type { AgentInputResponse } from "~/components/AgentInputRequest.vue";
import { recordAuthorizationEvent } from "~/composables/chat/useAuthorizationChallenges";
import { persistThreadSession, resumeOptionsFromThread } from "~/composables/chat/thread-session";
import { recordStreamEvent } from "~/composables/chat/stream-log";
import { clearTurnFailure, recordTurnFailure, turnFailure } from "~/composables/chat/turn-errors";

/** The four statuses the Nuxt UI chat components understand. */
export type ChatStatus = "ready" | "submitted" | "streaming" | "error";

function lastUserMessageContent(data: EveMessageData): Exclude<UserContent, string> | undefined {
  for (let index = data.messages.length - 1; index >= 0; index -= 1) {
    const message = data.messages[index];
    if (message?.role !== "user") continue;

    const content: Exclude<UserContent, string> = [];
    for (const part of message.parts) {
      if (part.type === "text" && part.text.trim()) {
        content.push({ type: "text", text: part.text });
      }
      else if (part.type === "file" && part.url) {
        content.push({
          type: "file",
          data: part.url,
          mediaType: part.mediaType,
          filename: part.filename,
        });
      }
    }

    if (content.length > 0) return content;
  }
}

/**
 * Binds one durable eve session to one thread, for the lifetime of the page.
 *
 * `useEveAgent` attaches to the calling component's scope, so this must run in
 * setup and the agent must not outlive it — the thread's stored session id is
 * what carries the conversation across visits.
 */
export function useChatSession(thread: ThreadRecord) {
  const chatId = thread.id;
  const initial = resumeOptionsFromThread(thread);

  const agent = useEveAgent({
    ...initial,
    onSessionChange: (session) => {
      // eve mints the session on the first message; bind it once.
      if (session && session.sessionId !== thread.sessionId) {
        void persistThreadSession(chatId, session.sessionId);
      }
    },
    onEvent: (event) => {
      if (event.type === "authorization.required" || event.type === "authorization.completed") {
        recordAuthorizationEvent(event);
      }

      if (event.type === "turn.failed" || event.type === "session.failed") {
        recordTurnFailure(chatId, event);
      }

      if (import.meta.dev) recordStreamEvent(event.type);
    },
  });

  // Text held while a send waits for a replay to finish. eve only projects a
  // user message once the turn is handed over, so it is shown here instead —
  // in the transcript, where a sent message belongs.
  const queued = ref<string>();
  const cancelError = ref<Error>();

  const messages = computed(() => {
    const sent = [...agent.data.value.messages] as UIMessage[];
    if (!queued.value) return sent;

    return [...sent, {
      id: `pending:${chatId}`,
      role: "user",
      parts: [{ type: "text", text: queued.value }],
    } as UIMessage];
  });

  const status = computed<ChatStatus>(() => {
    if (queued.value !== undefined) return "submitted";
    // Replaying a stored session is not an in-flight turn.
    return agent.status.value === "resuming" ? "ready" : agent.status.value;
  });

  const error = computed(() => {
    if (cancelError.value) return cancelError.value;
    if (agent.error.value) return agent.error.value;
    const failure = turnFailure(chatId);
    return failure ? new Error(failure) : undefined;
  });

  const isBusy = computed(() => status.value === "submitted" || status.value === "streaming");

  /** eve rejects sends while a session replays; wait rather than drop them. */
  async function whenSendable(text?: string) {
    if (agent.status.value !== "resuming") return;

    queued.value = text ?? "";
    try {
      await new Promise<void>((resolve) => {
        const stop = watch(agent.status, (value) => {
          if (value === "resuming") return;
          stop();
          resolve();
        });
      });
    }
    finally {
      queued.value = undefined;
    }
  }

  async function send(text: string, attachments: { data: string; mediaType: string; filename: string }[] = []) {
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;

    cancelError.value = undefined;
    clearTurnFailure(chatId);
    const queuedLabel = trimmed || attachments.map(file => file.filename).join(", ");
    await whenSendable(queuedLabel);

    const content: UserContent = attachments.length > 0
      ? [
          ...(trimmed ? [{ type: "text" as const, text: trimmed }] : []),
          ...attachments.map(file => ({
            type: "file" as const,
            data: file.data,
            mediaType: file.mediaType,
            filename: file.filename,
          })),
        ]
      : trimmed;

    await agent.send(content);
  }

  async function respond(responses: AgentInputResponse[]) {
    cancelError.value = undefined;
    clearTurnFailure(chatId);
    await whenSendable();
    await agent.respond(responses);
  }

  async function retry() {
    if (isBusy.value) return;

    const content = lastUserMessageContent(agent.data.value);
    if (!content) return;

    cancelError.value = undefined;
    clearTurnFailure(chatId);
    const queuedLabel = content
      .map(part => part.type === "text" ? part.text : part.type === "file" ? part.filename ?? "Attached file" : "Image attachment")
      .join(" ");
    await whenSendable(queuedLabel);
    await agent.send(content);
  }

  async function cancel() {
    cancelError.value = undefined;
    try {
      await agent.cancel();
    } catch (error) {
      cancelError.value = error instanceof Error
        ? error
        : new Error("Unable to stop the active response. Please try again.");
    }
  }

  return {
    messages,
    status,
    error,
    isBusy,
    send,
    respond,
    retry,
    cancel,
  };
}
