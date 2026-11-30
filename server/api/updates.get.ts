import { listChatUpdates } from "~~/server/utils/updates";
import { requireSessionUserId } from "~~/server/utils/session";

export default defineEventHandler(async (event) => {
  const userId = await requireSessionUserId(event);
  return { updates: await listChatUpdates(userId) };
});
