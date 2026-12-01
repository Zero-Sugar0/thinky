<script setup lang="ts">
const menuOpen = ref(false);
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-white/10 bg-[#07060b]/90 text-white backdrop-blur-xl">
    <div class="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-5 sm:px-8">
      <NuxtLink to="/" aria-label="Thinky home" class="flex items-center gap-2.5">
        <AppLogo class="size-8 text-violet-300" />
        <span class="text-[15px] font-semibold tracking-[-0.04em] text-white">thinky</span>
      </NuxtLink>

      <nav aria-label="Main navigation" class="hidden items-center gap-8 text-[13px] font-medium text-white/65 md:flex">
        <NuxtLink to="/capabilities" class="transition-colors hover:text-white">What Thinky does</NuxtLink>
        <NuxtLink to="/meeting-assistant" class="transition-colors hover:text-white">Meetings</NuxtLink>
        <NuxtLink to="/#how-it-works" class="transition-colors hover:text-white">How it works</NuxtLink>
        <NuxtLink to="/#faq" class="transition-colors hover:text-white">FAQ</NuxtLink>
      </nav>

      <div class="hidden items-center gap-4 md:flex">
        <NuxtLink to="/login" class="text-[13px] font-medium text-white/70 transition-colors hover:text-white">Log in</NuxtLink>
        <UButton to="/login" color="primary" size="sm" class="rounded-full px-4 font-medium">Get started</UButton>
      </div>

      <UButton
        class="text-white md:hidden"
        color="neutral"
        variant="ghost"
        :icon="menuOpen ? 'i-lucide-x' : 'i-lucide-menu'"
        :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
        :aria-expanded="menuOpen"
        aria-controls="mobile-navigation"
        @click="menuOpen = !menuOpen"
      />
    </div>

    <nav v-if="menuOpen" id="mobile-navigation" aria-label="Mobile navigation" class="grid gap-1 border-t border-white/10 bg-[#07060b] px-5 py-3 md:hidden">
      <NuxtLink to="/capabilities" class="rounded-lg px-3 py-2.5 text-sm text-white/75 hover:bg-white/[0.06]" @click="menuOpen = false">What Thinky does</NuxtLink>
      <NuxtLink to="/meeting-assistant" class="rounded-lg px-3 py-2.5 text-sm text-white/75 hover:bg-white/[0.06]" @click="menuOpen = false">Meetings</NuxtLink>
      <NuxtLink to="/#how-it-works" class="rounded-lg px-3 py-2.5 text-sm text-white/75 hover:bg-white/[0.06]" @click="menuOpen = false">How it works</NuxtLink>
      <NuxtLink to="/login" class="mt-1 rounded-lg bg-violet-300 px-3 py-2.5 text-center text-sm font-medium text-[#17101f]" @click="menuOpen = false">Get started</NuxtLink>
    </nav>
  </header>
</template>
