<script setup lang="ts">
import {
  getToolName,
  isDynamicToolUIPart,
  isReasoningUIPart,
  isTextUIPart,
  isToolUIPart,
} from "ai";
import type { FileUIPart, UIMessage } from "ai";
import type { EveDynamicToolPart } from "eve/vue";
import { isPartStreaming, isToolStreaming } from "@nuxt/ui/utils/ai";
import type { AgentInputResponse } from "~/components/AgentInputRequest.vue";
import type { ChatStatus } from "~/composables/chat/useChatSession";
import { getMergedParts } from "~/utils/chat/ai";
import { hasVisibleParts, getToolDisplayName, getToolNamespace, normalizeEveParts, shouldShowToolInput } from "~/utils/chat/eve";
import { actionLabel, isToolSlug, toolkitFromSlug, toolkitLabel } from "~~/shared/utils/composio-labels";
import type { WeatherUIToolInvocation } from "~~/shared/utils/tools/weather";

const props = defineProps<{
  message: UIMessage;
  status: ChatStatus;
  isLast?: boolean;
  canRespond?: boolean;
}>();

const emit = defineEmits<{
  inputResponses: [responses: AgentInputResponse[]];
  retry: [];
  edit: [text: string];
}>();

const copied = ref(false);
// Touch screens have no hover: tapping a message reveals its actions.
const actionsOpen = ref(false);
function onMessageTap(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  if (target?.closest("a, button, pre, code, input, textarea, [data-no-tap]")) return;
  actionsOpen.value = !actionsOpen.value;
}
const actionsVisibility = (alwaysVisible: boolean) =>
  alwaysVisible
    ? "opacity-100"
    : actionsOpen.value
      ? "opacity-100"
      : "opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100";
const copyText = computed(() =>
  props.message.parts
    .filter(part => part.type === "text")
    .map(part => (part as { text: string }).text)
    .join("\n\n")
    .trim(),
);

async function copyReply() {
  if (!copyText.value) return;
  await navigator.clipboard?.writeText(copyText.value).catch(() => undefined);
  copied.value = true;
  setTimeout(() => (copied.value = false), 1500);
}

const rawParts = computed(() => props.message.parts);
const displayParts = computed(() => getMergedParts(normalizeEveParts(rawParts.value)));

const isBusy = computed(
  () => props.status === "submitted" || props.status === "streaming",
);
const specialistProfiles: Record<string, { name: string; team: string }> = {
  communicator: { name: "Alice Morgan", team: "Writing" },
  growth: { name: "Marcus Lee", team: "Growth" },
  meetings: { name: "Priya Shah", team: "Meetings" },
  planner: { name: "Jordan Ellis", team: "Planning" },
  researcher: { name: "Maya Chen", team: "Research" },
  seo: { name: "Oliver Reed", team: "SEO" },
  operations: { name: "Elena Ruiz", team: "Operations" },
  finance: { name: "Daniel Brooks", team: "Finance" },
  "decision-analyst": { name: "Mina Patel", team: "Decision analysis" },
  "learning-coach": { name: "Elliot Brooks", team: "Learning" },
  "writing-editor": { name: "Nora Kim", team: "Writing" },
};

function getTerminalToolName(toolName: string) {
  return toolName.split(/__|:/).filter(Boolean).at(-1) ?? toolName;
}

function humanizeToolName(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, letter => letter.toUpperCase());
}

function getVisibleToolName(part: Parameters<typeof getToolName>[0]) {
  const toolName = getToolName(part);
  const baseName = getTerminalToolName(toolName);
  const specialist = specialistProfiles[baseName];
  if (specialist) return `${specialist.name} · ${specialist.team}`;

  if (isDynamicToolUIPart(part)) {
    const dynamicPart = part as EveDynamicToolPart;
    const namespace = getToolNamespace(dynamicPart);
    const isComposioTool = namespace === "composio" || /(?:^|[:_])composio(?:[:_]|$)/i.test(toolName);
    const composioAction = toolName
      .replace(/^.*?composio(?:__|:|_)/i, "")
      .replace(/^.*?(?:__|:)/, "");

    if (isComposioTool && /^(search|find)$/i.test(composioAction)) return "Find an app action";
    if (isComposioTool && /^(status|list_apps)$/i.test(composioAction)) return "Connected apps";
    if (isComposioTool) return humanizeToolName(composioAction || "App action");
    if (baseName === "load_skill") return "Thinky skill";

    return getToolDisplayName(dynamicPart);
  }
  return humanizeToolName(baseName);
}

function getVisibleToolTeam(part: Parameters<typeof getToolName>[0]) {
  const toolName = getToolName(part);
  const baseName = getTerminalToolName(toolName);
  if (specialistProfiles[baseName]) return specialistProfiles[baseName].team;
  if (!isDynamicToolUIPart(part)) return undefined;

  const dynamicPart = part as EveDynamicToolPart;
  const namespace = getToolNamespace(dynamicPart);
  return namespace === "composio" || /(?:^|[:_])composio(?:[:_]|$)/i.test(toolName)
    ? "Apps"
    : undefined;
}

function getToolIcon(part: Parameters<typeof getToolName>[0]) {
  const name = getToolName(part).toLowerCase();
  if (/search|find|browse|web/.test(name)) return "i-lucide-search";
  if (/weather|forecast/.test(name)) return "i-lucide-cloud-sun";
  if (/calendar|schedule|meeting|event|reminder/.test(name)) return "i-lucide-calendar-clock";
  if (/memory|profile/.test(name)) return "i-lucide-brain";
  if (/todo|task|plan|checklist/.test(name)) return "i-lucide-list-checks";
  if (/send|message|email|slack|telegram|imessage/.test(name)) return "i-lucide-send";
  if (/run|shell|bash|command|exec/.test(name)) return "i-lucide-terminal";
  if (/write|create|save|add/.test(name)) return "i-lucide-file-plus-2";
  if (/edit|update|patch|modify/.test(name)) return "i-lucide-file-pen-line";
  if (/read|list|file|document/.test(name)) return "i-lucide-file-search";
  return "i-lucide-wrench";
}

function getToolOutputNote(part: Parameters<typeof getToolName>[0]) {
  const invocation = part as typeof part & {
    output?: unknown;
    errorText?: string;
    state?: string;
  };

  if (invocation.errorText || invocation.state === "output-error") return "Failed";
  if (invocation.state === "approval-requested") return "Needs approval";
  if (invocation.output === undefined) {
    return isToolStreaming(part) ? "Working" : "In progress";
  }

  const output = invocation.output;
  if (Array.isArray(output)) return `${output.length} results`;
  if (output && typeof output === "object") {
    const result = output as Record<string, unknown>;
    for (const key of ["summary", "message", "note", "description"]) {
      const value = result[key];
      if (typeof value === "string" && value.trim()) {
        return value.replace(/\s+/g, " ").trim().slice(0, 72);
      }
    }

    for (const key of ["sources", "results", "files", "items", "tasks", "events"]) {
      if (Array.isArray(result[key])) return `${result[key].length} ${key}`;
    }
    if (typeof result.count === "number") return `${result.count} results`;
  }

  return invocation.state === "output-available" ? "Completed" : undefined;
}

function getToolSuffix(part: Parameters<typeof getToolName>[0]) {
  const toolName = getToolName(part);
  const isSearch = /(?:web_search|google_search)/i.test(toolName);
  const note = getToolOutputNote(part);
  const team = getVisibleToolTeam(part);

  if (isSearch) {
    const query = getSearchQuery(part);
    const sourceCount = getSources(part).length;
    return [query, sourceCount ? `${sourceCount} sources` : note, team]
      .filter(Boolean)
      .join(" · ");
  }

  return [note, team].filter(Boolean).join(" · ") || undefined;
}

function isComposioActionPart(part: Parameters<typeof getToolName>[0]) {
  if (!isDynamicToolUIPart(part)) return false;
  const toolName = getToolName(part);
  return getToolNamespace(part as EveDynamicToolPart) === "composio" || /(?:^|[:_])composio(?:[:_]|$)/i.test(toolName);
}

function getActionCardTitle(part: Parameters<typeof getToolName>[0]) {
  const slug = getTerminalToolName(getToolName(part));
  return isToolSlug(slug) ? actionLabel(slug) : getVisibleToolName(part);
}

function getActionCardToolkit(part: Parameters<typeof getToolName>[0]) {
  const slug = getTerminalToolName(getToolName(part));
  return isToolSlug(slug) ? toolkitLabel(toolkitFromSlug(slug)) : getVisibleToolTeam(part) ?? null;
}

function getActionCardState(part: Parameters<typeof getToolName>[0]): { label: string; tone: "neutral" | "success" | "error" } {
  const invocation = part as typeof part & { output?: unknown; errorText?: string; state?: string };
  if (invocation.errorText || invocation.state === "output-error") return { label: "Failed", tone: "error" };
  if (invocation.output === undefined) {
    return { label: isToolStreaming(part) ? "Working" : "In progress", tone: "neutral" };
  }
  return { label: "Completed", tone: "success" };
}

function stringifyActionValue(value: unknown) {
  const json = JSON.stringify(value, null, 2) ?? "null";
  return json.length > 4000 ? `${json.slice(0, 4000)}\n…` : json;
}

function getActionCardSections(part: Parameters<typeof getToolName>[0]) {
  const invocation = part as typeof part & { input?: unknown; output?: unknown; errorText?: string };
  const sections: { label: string; value: string }[] = [];
  if (invocation.input !== undefined) sections.push({ label: "Input", value: stringifyActionValue(invocation.input) });
  if (invocation.errorText) sections.push({ label: "Error", value: invocation.errorText });
  else if (invocation.output !== undefined) sections.push({ label: "Output", value: stringifyActionValue(invocation.output) });
  return sections;
}

function formatToolData(value: unknown) {
  return ["```json", JSON.stringify(value, null, 2) ?? "null", "```"].join("\n");
}

const showThinking = computed(
  () =>
    props.message.role === "assistant"
    && props.isLast
    && isBusy.value
    && !hasVisibleParts(rawParts.value),
);

</script>

<template>
  <div
    class="group/message chat-message-content flex min-w-0 flex-col gap-1"
    :class="message.role === 'user' ? 'w-full items-end' : 'w-full items-start'"
    @click="onMessageTap"
  >
    <ChatActivityIndicator v-if="showThinking" />

  <template
    v-for="(part, index) in displayParts"
    :key="`${message.id}-part-${index}`"
  >
    <UChatReasoning
      v-if="isReasoningUIPart(part)"
      :text="part.text"
      :streaming="isPartStreaming(part)"
      chevron="leading"
      class="chat-tool-step"
    >
      <ChatComark
        :value="part.text"
        :streaming="isPartStreaming(part)"
      />
    </UChatReasoning>

    <template v-else-if="isToolUIPart(part) || isDynamicToolUIPart(part)">
      <ChatPlan
        v-if="getToolName(part) === 'update_plan'"
        :invocation="part"
        :streaming="isToolStreaming(part)"
      />
      <ChatToolWeather
        v-else-if="getToolName(part) === 'weather'"
        :invocation="{ ...(part as WeatherUIToolInvocation) }"
        :streaming="isToolStreaming(part)"
      />
      <UChatTool
        v-else-if="getToolName(part) === 'web_search' || getToolName(part) === 'google_search'"
        :text="isToolStreaming(part) ? 'Searching the web...' : 'Searched the web'"
        :suffix="getToolSuffix(part)"
        :icon="getToolIcon(part)"
        :streaming="isToolStreaming(part)"
        chevron="leading"
        class="chat-tool-step"
      >
        <ChatToolSources :sources="getSources(part)" />
      </UChatTool>
      <ChatActionCard
        v-else-if="isComposioActionPart(part) && part.state !== 'approval-requested'"
        :title="getActionCardTitle(part)"
        :toolkit="getActionCardToolkit(part)"
        :status="getActionCardState(part).label"
        :tone="getActionCardState(part).tone"
        :sections="getActionCardSections(part)"
      />
      <UChatTool
        v-else-if="getToolName(part) !== 'ask_question'"
        :text="getVisibleToolName(part)"
        :suffix="getToolSuffix(part)"
        :icon="getToolIcon(part)"
        :streaming="isToolStreaming(part)"
        chevron="leading"
        :default-open="part.state === 'approval-requested'"
        class="chat-tool-step"
      >
        <AgentInputRequest
          v-if="isDynamicToolUIPart(part)"
          :can-respond="canRespond ?? true"
          :part="part as EveDynamicToolPart"
          @input-responses="emit('inputResponses', $event)"
        />

        <div
          v-if="part.input && (!isDynamicToolUIPart(part) || shouldShowToolInput(part as EveDynamicToolPart))"
          class="chat-prose chat-tool-data min-w-0 max-w-full text-xs"
        >
          <ChatComark :value="formatToolData(part.input)" />
        </div>

        <div
          v-if="part.output || part.errorText"
          class="chat-prose chat-tool-data min-w-0 max-w-full text-xs"
        >
          <p v-if="part.errorText" class="text-error">{{ part.errorText }}</p>
          <ChatComark v-else :value="formatToolData(part.output)" />
        </div>
      </UChatTool>

      <AgentInputRequest
        v-else-if="isDynamicToolUIPart(part)"
        compact
        :can-respond="canRespond ?? true"
        :part="part as EveDynamicToolPart"
        @input-responses="emit('inputResponses', $event)"
      />
    </template>

    <ChatMessageMessageAttachment
      v-else-if="part.type === 'file'"
      :part="part as FileUIPart"
    />

    <template v-else-if="isTextUIPart(part)">
      <div
        v-if="message.role === 'assistant'"
        class="chat-prose chat-assistant-copy relative min-w-0 max-w-full text-[0.9375rem] leading-7 text-default [overflow-wrap:anywhere] [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_a]:decoration-primary/40 [&_a:hover]:decoration-primary [&_code]:text-[0.85em]"
      >
        <ChatRichMessageText
          :key="isPartStreaming(part) ? `${message.id}-text-${part.text.length}` : `${message.id}-text-${index}`"
          :value="part.text"
          :streaming="isPartStreaming(part)"
        />
        <span
          v-if="isPartStreaming(part) && isLast"
          class="ml-0.5 inline-block h-[1.1em] w-0.5 translate-y-px animate-pulse rounded-full bg-highlighted"
          aria-hidden="true"
        />
      </div>
        <div
          v-else
          class="chat-prose chat-user-bubble ml-auto w-fit max-w-[min(88%,36rem)] rounded-3xl bg-elevated px-4 py-2.5 text-[15px] leading-6 text-highlighted [overflow-wrap:anywhere] sm:px-5 sm:py-3 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_pre]:my-1 [&_pre]:max-w-full [&_table]:text-[12px]"
        >
          <ChatComark
            :value="part.text"
            :streaming="isPartStreaming(part)"
          />
        </div>
    </template>
  </template>

  <div
    v-if="message.role === 'user' && copyText"
    data-no-tap
    class="ml-auto flex items-center gap-0 pt-0.5"
    :class="actionsVisibility(false)"
  >
    <UTooltip text="Copy">
      <UButton
        :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
        color="neutral"
        variant="ghost"
        size="xs"
        class="size-6 p-0 sm:size-7"
        :ui="{ leadingIcon: 'size-3.5' }"
        aria-label="Copy message"
        @click="copyReply"
      />
    </UTooltip>
    <UTooltip text="Edit">
      <UButton
        icon="i-lucide-pencil"
        color="neutral"
        variant="ghost"
        size="xs"
        class="size-6 p-0 sm:size-7"
        :ui="{ leadingIcon: 'size-3.5' }"
        aria-label="Edit message"
        @click="emit('edit', copyText)"
      />
    </UTooltip>
  </div>

  <div
    v-if="message.role === 'assistant' && copyText && !(isLast && isBusy)"
    data-no-tap
    class="-ml-1 flex items-center gap-0 pt-0.5"
    :class="actionsVisibility(isLast)"
  >
    <UTooltip text="Copy">
      <UButton
        :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
        color="neutral"
        variant="ghost"
        size="xs"
        class="size-6 p-0 sm:size-7"
        :ui="{ leadingIcon: 'size-3.5' }"
        aria-label="Copy response"
        @click="copyReply"
      />
    </UTooltip>
    <UTooltip
      v-if="isLast"
      text="Retry"
    >
      <UButton
        icon="i-lucide-rotate-ccw"
        color="neutral"
        variant="ghost"
        size="xs"
        class="size-6 p-0 sm:size-7"
        :ui="{ leadingIcon: 'size-3.5' }"
        aria-label="Retry response"
        @click="emit('retry')"
      />
    </UTooltip>
  </div>
  </div>
</template>
