<template>
  <section class="landing-hero relative isolate overflow-hidden bg-[#07060b] px-5 pb-14 pt-16 text-white sm:px-8 sm:pb-20 sm:pt-20 lg:min-h-[640px] lg:py-24">
    <img
      src="/thinky-hero-glow.png"
      alt=""
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 -z-20 size-full object-cover object-left opacity-70 sm:opacity-90"
    >
    <div class="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#07060b]/10 via-[#07060b]/35 to-[#07060b]/80" />

    <div class="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16">
      <div class="max-w-xl">
        <div class="flex items-center gap-4">
          <AppLogo class="size-12 shrink-0 text-violet-300 sm:size-14" />
          <span class="text-5xl font-semibold tracking-[-0.065em] text-white sm:text-6xl">Thinky</span>
        </div>
        <p class="mt-5 text-lg font-medium tracking-[-0.025em] text-violet-200 sm:text-xl">
          A little more room to think.
        </p>
        <p class="mt-4 max-w-lg text-pretty text-[15px] leading-7 text-white/65 sm:text-base">
          Your thoughtful AI companion for focus, productivity, and deeper thinking. It remembers the context you choose to share and meets you wherever the work happens.
        </p>

        <div class="mt-8 flex flex-wrap items-center gap-3">
          <UButton to="/login" color="primary" size="lg" class="rounded-xl px-5 font-medium shadow-lg shadow-violet-950/30">
            Get started
            <UIcon name="i-lucide-arrow-up-right" class="size-4" />
          </UButton>
          <UButton to="#what-it-does" color="neutral" variant="outline" size="lg" class="rounded-xl border-white/20 bg-white/[0.04] px-5 font-medium text-white hover:bg-white/[0.09]">
            See what Thinky can do
          </UButton>
        </div>

        <div class="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-white/45">
          <span>Meet Thinky on:</span>
          <span class="inline-flex items-center gap-1.5 text-white/70"><UIcon name="i-lucide-globe-2" class="size-3.5" aria-hidden="true" /> Web</span>
          <span class="inline-flex items-center gap-1.5 text-white/70"><UIcon name="i-lucide-messages-square" class="size-3.5" aria-hidden="true" /> Slack, Telegram &amp; WhatsApp</span>
          <span class="inline-flex items-center gap-1.5 text-white/70"><UIcon name="i-lucide-video" class="size-3.5" aria-hidden="true" /> Meetings</span>
        </div>
      </div>

      <div
        role="img"
        aria-label="A sample Thinky conversation: a daily focus question followed by a concise answer and cards for project priorities, weather, and a saved preference."
        class="mx-auto w-full max-w-[680px] lg:mx-0 lg:ml-auto"
      >
        <div class="overflow-hidden rounded-[1.1rem] border border-violet-300/20 bg-[#09080e]/90 shadow-[0_30px_100px_-40px_rgba(95,65,210,0.5)] ring-1 ring-white/[0.035] backdrop-blur-xl">
          <div class="flex items-center justify-between gap-3 border-b border-violet-200/10 px-4 py-4 sm:px-6">
            <div class="flex min-w-0 items-center gap-3">
              <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-violet-300/20 bg-violet-400/10 text-violet-200">
                <UIcon name="i-lucide-calendar-days" class="size-[18px]" aria-hidden="true" />
              </span>
              <div class="min-w-0">
                <p class="text-sm font-medium text-white">Daily focus</p>
                <p class="mt-0.5 text-[11px] text-white/40">A sample of Thinky in action</p>
              </div>
            </div>
            <span class="shrink-0 rounded-md border border-violet-300/15 bg-violet-300/[0.06] px-2.5 py-1 text-[10px] font-medium text-violet-200/80">Preview</span>
          </div>

          <div class="space-y-4 px-4 py-5 sm:px-6 sm:py-6">
            <div class="ml-auto w-fit max-w-[88%] rounded-[0.9rem] border border-violet-300/20 bg-white/[0.035] px-4 py-3 text-[13px] leading-5 text-white/85">
              What should I focus on today?
            </div>

            <p class="max-w-[95%] text-[13px] leading-6 text-white/75 sm:text-sm">
              Start with the project deadline, then protect a little uninterrupted time for the work that needs your attention.
            </p>

            <div class="grid gap-2 sm:grid-cols-2">
              <div class="flex min-w-0 items-center gap-3 rounded-xl border border-violet-200/15 bg-white/[0.025] px-3 py-3">
                <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.035] text-white/75">
                  <UIcon name="i-simple-icons-linear" class="size-4" aria-hidden="true" />
                </span>
                <div class="min-w-0">
                  <p class="truncate text-xs font-medium text-white/90">Project priorities</p>
                  <p class="mt-1 text-[11px] text-white/45">3 active tasks</p>
                </div>
                <span class="ms-auto size-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
              </div>

              <div class="flex min-w-0 items-center gap-3 rounded-xl border border-violet-200/15 bg-white/[0.025] px-3 py-3">
                <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-sky-300/15 bg-sky-300/[0.06] text-sky-200">
                  <UIcon name="i-lucide-cloud-sun" class="size-4" aria-hidden="true" />
                </span>
                <div class="min-w-0">
                  <p class="truncate text-xs font-medium text-white/90">Local weather</p>
                  <p class="mt-1 text-[11px] text-white/45">A clear day ahead</p>
                </div>
                <span class="ms-auto size-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
              </div>

              <div class="flex min-w-0 items-center gap-3 rounded-xl border border-violet-200/15 bg-white/[0.025] px-3 py-3 sm:col-span-2">
                <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.035] text-white/75">
                  <UIcon name="i-lucide-brain" class="size-4" aria-hidden="true" />
                </span>
                <div class="min-w-0">
                  <p class="truncate text-xs font-medium text-white/90">Saved preference</p>
                  <p class="mt-1 truncate text-[11px] text-white/45">Keep Tuesdays meeting-free for deep work</p>
                </div>
                <span class="ms-auto shrink-0 text-[10px] text-white/35">Memory</span>
              </div>
            </div>

            <div class="flex items-center gap-3 rounded-xl border border-violet-300/20 bg-black/25 p-2">
              <span class="min-w-0 flex-1 px-2 text-[13px] text-white/35">Ask Thinky anything…</span>
              <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-300 text-[#17101f]">
                <UIcon name="i-lucide-arrow-up" class="size-4" aria-hidden="true" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
