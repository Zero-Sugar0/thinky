import type { NativeTool } from "./types.js";
import calculator from "./calculator.js";
import current_time from "./current-time.js";
import generate_image from "./generate_image.js";
import proactive_settings_get from "./proactive_settings_get.js";
import proactive_settings_update from "./proactive_settings_update.js";
import task_create from "./task_create.js";
import task_list from "./task_list.js";
import task_update from "./task_update.js";
import weather from "./weather.js";
import chusky_buy from "./chusky_buy.js";
import chusky_card_enrol from "./chusky_card_enrol.js";
import chusky_card_placeholder from "./chusky_card_placeholder.js";
import chusky_cards from "./chusky_cards.js";
import chusky_checkpoint from "./chusky_checkpoint.js";
import chusky_click from "./chusky_click.js";
import chusky_close_tab from "./chusky_close_tab.js";
import chusky_create_tab from "./chusky_create_tab.js";
import chusky_dismiss_overlays from "./chusky_dismiss_overlays.js";
import chusky_evaluate from "./chusky_evaluate.js";
import chusky_extract from "./chusky_extract.js";
import chusky_handoff_release from "./chusky_handoff_release.js";
import chusky_handoff_start from "./chusky_handoff_start.js";
import chusky_import_cookies from "./chusky_import_cookies.js";
import chusky_list_downloads from "./chusky_list_downloads.js";
import chusky_list_tabs from "./chusky_list_tabs.js";
import chusky_list_traces from "./chusky_list_traces.js";
import chusky_merchants from "./chusky_merchants.js";
import chusky_navigate from "./chusky_navigate.js";
import chusky_page_state from "./chusky_page_state.js";
import chusky_pay_arm from "./chusky_pay_arm.js";
import chusky_pay_confirm_order from "./chusky_pay_confirm_order.js";
import chusky_pay_disarm from "./chusky_pay_disarm.js";
import chusky_pay_status from "./chusky_pay_status.js";
import chusky_preset_attach from "./chusky_preset_attach.js";
import chusky_preset_set from "./chusky_preset_set.js";
import chusky_presets from "./chusky_presets.js";
import chusky_proxy_set from "./chusky_proxy_set.js";
import chusky_proxy_usage from "./chusky_proxy_usage.js";
import chusky_screenshot from "./chusky_screenshot.js";
import chusky_scroll from "./chusky_scroll.js";
import chusky_select from "./chusky_select.js";
import chusky_session_status from "./chusky_session_status.js";
import chusky_snapshot from "./chusky_snapshot.js";
import chusky_trace_replay_link from "./chusky_trace_replay_link.js";
import chusky_type from "./chusky_type.js";
import chusky_upload from "./chusky_upload.js";
import chusky_vault_delete_login from "./chusky_vault_delete_login.js";
import chusky_vault_fill_login from "./chusky_vault_fill_login.js";
import chusky_vault_list_logins from "./chusky_vault_list_logins.js";
import chusky_viewer_link from "./chusky_viewer_link.js";
import chusky_viewport from "./chusky_viewport.js";
import chusky_wait from "./chusky_wait.js";

/**
 * Native tools the main agent reaches through find_native_tool and call_native_tool,
 * instead of having every schema loaded on every turn. Hints are short keyword lists
 * that find_native_tool matches against; keep them in plain words people would use.
 */
export const NATIVE_TOOLS: Record<string, { tool: NativeTool; hints: string }> = {
  "calculator": { tool: calculator, hints: "math arithmetic calculate compute percent percentage number sum total multiply divide" },
  "current-time": { tool: current_time, hints: "time date today now clock timezone day what time" },
  "generate_image": { tool: generate_image, hints: "image picture illustration draw render visual logo artwork generate photo" },
  "proactive_settings_get": { tool: proactive_settings_get, hints: "check-ins proactive reminders settings frequency quiet hours timezone status" },
  "proactive_settings_update": { tool: proactive_settings_update, hints: "check-ins proactive reminders change turn on off frequency channel timezone quiet hours" },
  "task_create": { tool: task_create, hints: "task todo to-do reminder due follow-up add create checklist remind schedule" },
  "task_list": { tool: task_list, hints: "task todo to-do list open pending due overdue what is on my plate tasks" },
  "task_update": { tool: task_update, hints: "task todo complete done update edit change due mark reschedule" },
  "weather": { tool: weather, hints: "weather forecast temperature rain sun wind climate today tomorrow location" },
  "chusky_buy": { tool: chusky_buy, hints: "browser web chuskybrowser buy buy purchase order shop product food reservation flight checkout" },
  "chusky_card_enrol": { tool: chusky_card_enrol, hints: "browser web chuskybrowser card enrol card credit debit payment" },
  "chusky_card_placeholder": { tool: chusky_card_placeholder, hints: "browser web chuskybrowser card placeholder card credit debit payment" },
  "chusky_cards": { tool: chusky_cards, hints: "browser web chuskybrowser cards cards payment" },
  "chusky_checkpoint": { tool: chusky_checkpoint, hints: "browser web chuskybrowser checkpoint checkpoint save wait idle" },
  "chusky_click": { tool: chusky_click, hints: "browser web chuskybrowser click click press button link" },
  "chusky_close_tab": { tool: chusky_close_tab, hints: "browser web chuskybrowser close tab close tab tab" },
  "chusky_create_tab": { tool: chusky_create_tab, hints: "browser web chuskybrowser create tab open new tab tab" },
  "chusky_dismiss_overlays": { tool: chusky_dismiss_overlays, hints: "browser web chuskybrowser dismiss overlays dismiss overlay popup cookie banner" },
  "chusky_evaluate": { tool: chusky_evaluate, hints: "browser web chuskybrowser evaluate javascript evaluate script run" },
  "chusky_extract": { tool: chusky_extract, hints: "browser web chuskybrowser extract extract data table list scrape" },
  "chusky_handoff_release": { tool: chusky_handoff_release, hints: "browser web chuskybrowser handoff release handoff human takeover login captcha release handoff back" },
  "chusky_handoff_start": { tool: chusky_handoff_start, hints: "browser web chuskybrowser handoff start handoff human takeover login captcha" },
  "chusky_import_cookies": { tool: chusky_import_cookies, hints: "browser web chuskybrowser import cookies cookies import session" },
  "chusky_list_downloads": { tool: chusky_list_downloads, hints: "browser web chuskybrowser list downloads list show downloads files" },
  "chusky_list_tabs": { tool: chusky_list_tabs, hints: "browser web chuskybrowser list tabs list show tabs" },
  "chusky_list_traces": { tool: chusky_list_traces, hints: "browser web chuskybrowser list traces list show traces replay history recording" },
  "chusky_merchants": { tool: chusky_merchants, hints: "browser web chuskybrowser merchants merchants stores shops" },
  "chusky_navigate": { tool: chusky_navigate, hints: "browser web chuskybrowser navigate open go url navigate visit" },
  "chusky_page_state": { tool: chusky_page_state, hints: "browser web chuskybrowser page state page page state status" },
  "chusky_pay_arm": { tool: chusky_pay_arm, hints: "browser web chuskybrowser pay arm payment pay card checkout order" },
  "chusky_pay_confirm_order": { tool: chusky_pay_confirm_order, hints: "browser web chuskybrowser pay confirm order payment pay card checkout order" },
  "chusky_pay_disarm": { tool: chusky_pay_disarm, hints: "browser web chuskybrowser pay disarm payment pay card checkout order" },
  "chusky_pay_status": { tool: chusky_pay_status, hints: "browser web chuskybrowser pay status payment pay card checkout order" },
  "chusky_preset_attach": { tool: chusky_preset_attach, hints: "browser web chuskybrowser preset attach preset spending rules" },
  "chusky_preset_set": { tool: chusky_preset_set, hints: "browser web chuskybrowser preset set preset spending rules" },
  "chusky_presets": { tool: chusky_presets, hints: "browser web chuskybrowser presets preset spending rules" },
  "chusky_proxy_set": { tool: chusky_proxy_set, hints: "browser web chuskybrowser proxy set proxy location country region" },
  "chusky_proxy_usage": { tool: chusky_proxy_usage, hints: "browser web chuskybrowser proxy usage proxy location country region usage cost proxy" },
  "chusky_screenshot": { tool: chusky_screenshot, hints: "browser web chuskybrowser screenshot screenshot image picture visual" },
  "chusky_scroll": { tool: chusky_scroll, hints: "browser web chuskybrowser scroll scroll down up" },
  "chusky_select": { tool: chusky_select, hints: "browser web chuskybrowser select select dropdown option choose" },
  "chusky_session_status": { tool: chusky_session_status, hints: "browser web chuskybrowser session status session status account" },
  "chusky_snapshot": { tool: chusky_snapshot, hints: "browser web chuskybrowser snapshot read page content elements refs" },
  "chusky_trace_replay_link": { tool: chusky_trace_replay_link, hints: "browser web chuskybrowser trace replay link trace replay" },
  "chusky_type": { tool: chusky_type, hints: "browser web chuskybrowser type type enter input text form field" },
  "chusky_upload": { tool: chusky_upload, hints: "browser web chuskybrowser upload upload file attach" },
  "chusky_vault_delete_login": { tool: chusky_vault_delete_login, hints: "browser web chuskybrowser vault delete login login password credentials sign in login sign in account" },
  "chusky_vault_fill_login": { tool: chusky_vault_fill_login, hints: "browser web chuskybrowser vault fill login login password credentials sign in login sign in account" },
  "chusky_vault_list_logins": { tool: chusky_vault_list_logins, hints: "browser web chuskybrowser vault list logins login password credentials sign in list show" },
  "chusky_viewer_link": { tool: chusky_viewer_link, hints: "browser web chuskybrowser viewer link live view watch link" },
  "chusky_viewport": { tool: chusky_viewport, hints: "browser web chuskybrowser viewport viewport size mobile desktop" },
  "chusky_wait": { tool: chusky_wait, hints: "browser web chuskybrowser wait wait load element appear" },
};
