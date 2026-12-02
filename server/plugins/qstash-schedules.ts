import { Client } from "@upstash/qstash";

const schedules = [
  {
    scheduleId: "thinky-dispatch",
    cron: "* * * * *",
    path: "/api/cron/dispatch",
  },
  {
    scheduleId: "thinky-proactive-check",
    cron: "*/15 * * * *",
    path: "/api/cron/proactive-check",
  },
] as const;

function getProductionOrigin() {
  const configuredUrl = process.env.NUXT_PUBLIC_SITE_URL
    || process.env.VERCEL_PROJECT_PRODUCTION_URL
    || process.env.VERCEL_URL;
  if (!configuredUrl) return undefined;

  try {
    const url = new URL(configuredUrl.startsWith("http") ? configuredUrl : `https://${configuredUrl}`);
    return url.protocol === "https:" ? url.origin : undefined;
  }
  catch {
    return undefined;
  }
}

export default defineNitroPlugin(async () => {
  if (process.env.VERCEL_ENV !== "production") return;

  const origin = getProductionOrigin();
  if (!origin) {
    console.error("[qstash] Could not configure schedules: no valid production URL is available.");
    return;
  }

  if (!process.env.QSTASH_TOKEN) {
    console.error("[qstash] Could not configure schedules: QSTASH_TOKEN is not available in the production runtime.");
    return;
  }

  if (!process.env.QSTASH_CURRENT_SIGNING_KEY) {
    console.error("[qstash] QSTASH_CURRENT_SIGNING_KEY is missing; scheduled requests will not pass signature verification.");
  }

  const client = Client.fromEnv();
  try {
    const existingSchedules = await client.schedules.list();
    for (const schedule of schedules) {
      const destination = `${origin}${schedule.path}`;
      const existing = existingSchedules.find(item => item.scheduleId === schedule.scheduleId)
        ?? existingSchedules.find(item => item.destination === destination);
      if (existing?.destination === destination && existing.cron === schedule.cron && !existing.isPaused) {
        continue;
      }

      const scheduleId = existing?.scheduleId ?? schedule.scheduleId;
      await client.schedules.create({
        scheduleId,
        destination,
        cron: schedule.cron,
        method: "POST",
      });
      if (existing?.isPaused) {
        await client.schedules.resume({ schedule: scheduleId });
      }
    }
  }
  catch (error) {
    console.error("[qstash] Could not reconcile production schedules:", error instanceof Error ? error.message : "unknown error");
  }
});
