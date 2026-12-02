import { z } from "zod";
import { fireAgentTimer } from "~~/server/utils/agent-timers";
import { verifyQStashOrSecret } from "~~/server/utils/qstash";

const bodySchema = z.object({ timerId: z.string().min(1) });

/** QStash delivers a timer here once its delay has passed. */
export default defineEventHandler(async (event) => {
  if (!(await verifyQStashOrSecret(event))) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized QStash request" });
  }

  const { timerId } = await readValidatedBody(event, bodySchema.parse);
  return { result: await fireAgentTimer(timerId) };
});
