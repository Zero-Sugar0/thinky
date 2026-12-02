// Shared runtime for the chuskybrowser tools.
//
// Ported from mcp/lib/tool-contracts.mjs (buildRequest + fetchSpec). Keep the two
// in step: a route or body change in the contract must be made here too.
//
// Auth: every request sends `Authorization: Bearer ${CHUSKYBROWSER_API_KEY}`. The key
// is read from the server environment only. It is never a tool input and is never
// returned to the model.
//
// userId: the chuskybrowser session owner. It is NOT a tool input. The tools pass the
// signed-in Thinky user, read from the tool context, so one user can never reach
// another user's tabs, cookies or cards with the shared key.

const GATEWAY_URL = "https://chuskybrowser-production.up.railway.app/v1";

type Args = Record<string, any>;

type Spec = {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  body?: unknown;
  responseKind: "json" | "snapshot" | "image";
};

function apiKey(): string {
  const key = (process.env.CHUSKYBROWSER_API_KEY || "").trim();
  if (!key) throw new Error("CHUSKYBROWSER_API_KEY is not set");
  return key;
}

function baseUrl(): string {
  return (process.env.CHUSKYBROWSER_BASE_URL || GATEWAY_URL).replace(/\/$/, "");
}

const enc = encodeURIComponent;

// URLSearchParams from the defined, non-empty entries only (same as the contract).
function qs(params: Record<string, unknown>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  }
  return p.toString();
}

// Everything except the routing key, plus userId: the REST body for tab routes.
function bodyWithout(args: Args, userId: string, drop = "tabId"): Record<string, unknown> {
  const { [drop]: _omit, ...rest } = args;
  return { ...rest, userId };
}

export function buildRequest(name: string, a: Args, userId: string, sessionKey: string): Spec {
  switch (name) {
    case "chusky_create_tab":
      return { method: "POST", path: "/tabs", body: { url: a.url, userId, sessionKey }, responseKind: "json" };
    case "chusky_snapshot":
      return {
        method: "GET",
        path: `/tabs/${enc(a.tabId)}/snapshot?${qs({ userId, includeScreenshot: "true", offset: a.offset })}`,
        responseKind: "snapshot",
      };
    case "chusky_click":
      return { method: "POST", path: `/tabs/${enc(a.tabId)}/click`, body: bodyWithout(a, userId), responseKind: "json" };
    case "chusky_type":
      return { method: "POST", path: `/tabs/${enc(a.tabId)}/type`, body: bodyWithout(a, userId), responseKind: "json" };
    case "chusky_navigate":
      return { method: "POST", path: `/tabs/${enc(a.tabId)}/navigate`, body: bodyWithout(a, userId), responseKind: "json" };
    case "chusky_scroll":
      return { method: "POST", path: `/tabs/${enc(a.tabId)}/scroll`, body: bodyWithout(a, userId), responseKind: "json" };
    case "chusky_screenshot":
      return { method: "GET", path: `/tabs/${enc(a.tabId)}/screenshot?${qs({ userId })}`, responseKind: "image" };
    case "chusky_close_tab":
      return { method: "DELETE", path: `/tabs/${enc(a.tabId)}?${qs({ userId })}`, responseKind: "json" };
    case "chusky_vault_list_logins":
      return { method: "GET", path: `/vault/logins?${qs({ userId })}`, responseKind: "json" };
    case "chusky_vault_fill_login":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/vault/fill`,
        body: { userId, loginId: a.loginId, submit: a.submit === true },
        responseKind: "json",
      };
    case "chusky_vault_delete_login":
      return { method: "DELETE", path: `/vault/logins/${enc(a.loginId)}?${qs({ userId })}`, responseKind: "json" };
    case "chusky_evaluate":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/evaluate`,
        body: { userId, expression: a.expression },
        responseKind: "json",
      };
    case "chusky_list_tabs":
      return { method: "GET", path: `/tabs?${qs({ userId })}`, responseKind: "json" };
    case "chusky_import_cookies":
      // The Eve tool takes parsed cookies (an agent cannot read a file on the user's disk).
      return { method: "POST", path: `/sessions/${enc(userId)}/cookies`, body: { cookies: a.cookies }, responseKind: "json" };
    case "chusky_handoff_start":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/handoff`,
        body: { userId, reason: a.reason, idleMs: a.idleMs },
        responseKind: "json",
      };
    case "chusky_handoff_release":
      return { method: "POST", path: `/tabs/${enc(a.tabId)}/handoff/release`, body: { userId }, responseKind: "json" };
    case "chusky_pay_arm":
      return {
        method: "POST",
        path: `/agentcard/tabs/${enc(a.tabId)}/payment`,
        body: {
          userId,
          merchant: a.merchant,
          amount: a.amount,
          currency: a.currency,
          checkoutOrigin: a.checkoutOrigin,
          cardId: a.cardId,
        },
        responseKind: "json",
      };
    case "chusky_pay_status":
      return {
        method: "GET",
        path: `/agentcard/tabs/${enc(a.tabId)}/payment/${enc(a.attachmentId)}?${qs({ userId })}`,
        responseKind: "json",
      };
    case "chusky_pay_disarm":
      return {
        method: "DELETE",
        path: `/agentcard/tabs/${enc(a.tabId)}/payment/${enc(a.attachmentId)}?${qs({ userId })}`,
        responseKind: "json",
      };
    case "chusky_pay_confirm_order": {
      const body: Record<string, unknown> = {};
      if (a.orderId) body.orderId = a.orderId;
      if (a.confirmedWithoutOrderId) body.confirmedWithoutOrderId = true;
      return {
        method: "POST",
        path: `/agentcard/tabs/${enc(a.tabId)}/payment/${enc(a.attachmentId)}/order?${qs({ userId })}`,
        body,
        responseKind: "json",
      };
    }
    case "chusky_card_enrol":
      return {
        method: "POST",
        path: "/agentcard/vault/enrol",
        body: { userId, addAnother: a.addAnother === true },
        responseKind: "json",
      };
    case "chusky_card_placeholder":
      return {
        method: "GET",
        path: `/agentcard/cards/placeholder?${qs({ userId, cardId: a.cardId })}`,
        responseKind: "json",
      };
    case "chusky_cards":
      return { method: "GET", path: `/agentcard/vault/cards?${qs({ userId })}`, responseKind: "json" };
    case "chusky_buy": {
      const body: Record<string, unknown> = { userId };
      for (const key of ["ask", "threadId", "confirm", "new_order", "product_id", "store_id"]) {
        if (a[key] !== undefined) body[key] = a[key];
      }
      return { method: "POST", path: "/agentcard/commerce/buy", body, responseKind: "json" };
    }
    case "chusky_merchants":
      return {
        method: "GET",
        path: `/agentcard/merchants?${qs({ userId, kind: a.kind, q: a.q, limit: a.limit, cursor: a.cursor })}`,
        responseKind: "json",
      };
    case "chusky_presets":
      return { method: "GET", path: `/agentcard/presets?${qs({ userId })}`, responseKind: "json" };
    case "chusky_preset_set":
      return {
        method: "PUT",
        path: `/agentcard/presets/${enc(a.label)}`,
        body: { userId, rules: a.rules },
        responseKind: "json",
      };
    case "chusky_preset_attach":
      return {
        method: "POST",
        path: `/agentcard/presets/${enc(a.label)}/attach`,
        body: { userId, cardId: a.cardId },
        responseKind: "json",
      };
    case "chusky_viewer_link":
      return {
        method: "POST",
        path: "/live-viewer/links",
        body: { userId, tabId: a.tabId, control: a.control, ttlSeconds: a.ttlSeconds },
        responseKind: "json",
      };
    case "chusky_extract":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/extract`,
        body: { userId, schema: a.schema, kinds: a.kinds },
        responseKind: "json",
      };
    case "chusky_select":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/select`,
        body: { userId, ref: a.ref, selector: a.selector, option: a.option },
        responseKind: "json",
      };
    case "chusky_upload":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/upload`,
        body: { userId, path: a.path, ref: a.ref, selector: a.selector, timeout: a.timeout },
        responseKind: "json",
      };
    case "chusky_wait":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/wait`,
        body: { userId, selector: a.selector, timeout: a.timeout },
        responseKind: "json",
      };
    case "chusky_viewport":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/viewport`,
        body: { userId, width: a.width, height: a.height },
        responseKind: "json",
      };
    case "chusky_checkpoint":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/checkpoint`,
        body: { userId, idleMs: a.idleMs },
        responseKind: "json",
      };
    case "chusky_dismiss_overlays":
      return {
        method: "POST",
        path: `/tabs/${enc(a.tabId)}/overlays/dismiss`,
        body: { userId, maxClicks: a.maxClicks },
        responseKind: "json",
      };
    case "chusky_page_state":
      return { method: "GET", path: `/tabs/${enc(a.tabId)}/state?${qs({ userId })}`, responseKind: "json" };
    case "chusky_list_downloads":
      return { method: "GET", path: `/tabs/${enc(a.tabId)}/downloads?${qs({ userId })}`, responseKind: "json" };
    case "chusky_list_traces":
      return { method: "GET", path: `/sessions/${enc(userId)}/traces`, responseKind: "json" };
    case "chusky_session_status":
      return { method: "GET", path: `/sessions/${enc(userId)}/status`, responseKind: "json" };
    case "chusky_proxy_set": {
      const geo: Record<string, unknown> = {};
      for (const key of ["country", "state", "city", "zip", "sessionDurationMinutes"]) {
        if (a[key] !== undefined && a[key] !== "") geo[key] = a[key];
      }
      return { method: "POST", path: `/sessions/${enc(userId)}/proxy`, body: geo, responseKind: "json" };
    }
    case "chusky_proxy_usage":
      return { method: "GET", path: `/sessions/${enc(userId)}/proxy-usage`, responseKind: "json" };
    case "chusky_trace_replay_link":
      return {
        method: "POST",
        path: `/sessions/${enc(userId)}/traces/${enc(a.filename)}/replay`,
        body: a.ttlMinutes ? { ttlMs: a.ttlMinutes * 60 * 1000 } : {},
        responseKind: "json",
      };
    default:
      throw new Error(`Unknown chuskybrowser tool: ${name}`);
  }
}

// Single entry point for every tool's execute(). The caller passes the owner's user ID.
export async function callChusky(name: string, input: Args, userId: string): Promise<unknown> {
  if (!userId) throw new Error("chuskybrowser needs the signed-in user");
  const sessionKey = (process.env.CHUSKY_SESSION_KEY || "default").trim();
  const spec = buildRequest(name, input, userId, sessionKey);

  const res = await fetch(`${baseUrl()}${spec.path}`, {
    method: spec.method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey()}`,
    },
    body: spec.body === undefined ? undefined : JSON.stringify(spec.body),
  });

  if (!res.ok) {
    throw new Error(`chuskybrowser ${res.status}: ${await res.text()}`);
  }

  if (spec.responseKind === "image") {
    const mimeType = res.headers.get("content-type") || "";
    if (!mimeType.startsWith("image/")) throw new Error(`Screenshot failed: ${await res.text()}`);
    const data = Buffer.from(await res.arrayBuffer()).toString("base64");
    return { mimeType, data };
  }
  return res.json();
}
