/**
 * Reads browser tool results for the chat. Tools called through call_native_tool are shown
 * under their real name, so the live view and screenshot appear whichever way they ran.
 */
interface ToolPartLike {
  type?: string;
  toolName?: string;
  input?: unknown;
  output?: unknown;
}

const LIVE_TAB_TOOLS = new Set(["chusky_create_tab", "chusky_navigate", "chusky_handoff_start"]);

export function effectiveToolName(part: ToolPartLike): string {
  const name = part.toolName ?? part.type?.replace(/^tool-/, "") ?? "";
  if (name === "call_native_tool") {
    const nested = (part.input as { name?: unknown } | undefined)?.name;
    return typeof nested === "string" ? nested : name;
  }
  return name;
}

function objectOutput(part: ToolPartLike): Record<string, unknown> | undefined {
  const output = part.output;
  if (!output || typeof output !== "object") return undefined;
  // call_native_tool wraps the browser result in { ok, result }.
  const wrapped = (output as { result?: unknown }).result;
  const inner = wrapped && typeof wrapped === "object" ? wrapped : output;
  return inner as Record<string, unknown>;
}

/** The tab to show live, when a browser tool opened or moved one. */
export function browserLiveTab(part: ToolPartLike): string | undefined {
  if (!LIVE_TAB_TOOLS.has(effectiveToolName(part))) return undefined;
  const output = objectOutput(part);
  const input = part.input as { tabId?: unknown } | undefined;
  const id = output?.tabId ?? input?.tabId;
  return typeof id === "string" && id.length > 0 ? id : undefined;
}

/** A screenshot returned as base64 image data. */
export function browserScreenshot(part: ToolPartLike): { mimeType: string; data: string } | undefined {
  if (effectiveToolName(part) !== "chusky_screenshot") return undefined;
  const output = objectOutput(part);
  const mimeType = output?.mimeType;
  const data = output?.data;
  if (typeof mimeType !== "string" || !mimeType.startsWith("image/")) return undefined;
  if (typeof data !== "string" || data.length === 0) return undefined;
  return { mimeType, data };
}
