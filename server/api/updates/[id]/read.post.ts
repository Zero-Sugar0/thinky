import { markChatUpdateRead } from "~~/server/utils/updates";
import { requireSessionUserId } from "~~/server/utils/session";

export default defineEventHandler(async (event) => {
  const userId = await requireSessionUserId(event);
  const id = getRouterParam(event, "id");
  if (!id) throw createError({ statusCode: 400, statusMessage: "Update ID required" });

  await markChatUpdateRead(userId, id);
  return { ok: true };
});
