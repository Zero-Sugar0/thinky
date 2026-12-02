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

import schedule_wakeup from "./schedule_wakeup.js";
import remind_owner from "./remind_owner.js";
import cancel_timer from "./cancel_timer.js";

/**
 * Native tools the main agent reaches through find_native_tool and call_native_tool,
 * instead of having every schema loaded on every turn. Hints are short keyword lists
 * that find_native_tool matches against; keep them in plain words people would use.
 */
export const NATIVE_TOOLS: Record<string, { tool: NativeTool; hints: string }> = {
  "schedule_wakeup": { tool: schedule_wakeup, hints: "timer wake up later check back minutes build running task meeting follow up remind myself later" },
  "remind_owner": { tool: remind_owner, hints: "reminder remind me later minutes deadline call notify" },
  "cancel_timer": { tool: cancel_timer, hints: "cancel timer reminder stop wake up tag" },
  "calculator": { tool: calculator, hints: "math arithmetic calculate compute percent percentage number sum total multiply divide" },
  "current-time": { tool: current_time, hints: "time date today now clock timezone day what time" },
  "generate_image": { tool: generate_image, hints: "image picture illustration draw render visual logo artwork generate photo" },
  "proactive_settings_get": { tool: proactive_settings_get, hints: "check-ins proactive reminders settings frequency quiet hours timezone status" },
  "proactive_settings_update": { tool: proactive_settings_update, hints: "check-ins proactive reminders change turn on off frequency channel timezone quiet hours" },
  "task_create": { tool: task_create, hints: "task todo to-do reminder due follow-up add create checklist remind schedule" },
  "task_list": { tool: task_list, hints: "task todo to-do list open pending due overdue what is on my plate tasks" },
  "task_update": { tool: task_update, hints: "task todo complete done update edit change due mark reschedule" },
  "weather": { tool: weather, hints: "weather forecast temperature rain sun wind climate today tomorrow location" },
};
