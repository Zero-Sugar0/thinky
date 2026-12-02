<script setup lang="ts">
import { authClient } from "~/lib/auth-client";

const { profile, pending, saveProfile, timezones, locales } = useProfile();

const form = reactive({
  name: "",
  phoneNumber: "",
  timezone: "UTC",
  locale: "en",
  bio: "",
  proactiveEnabled: true,
  proactiveFrequency: "4h" as "2h" | "4h" | "8h" | "daily",
  proactiveChannel: "chat" as "chat" | "slack" | "imessage" | "telegram" | "all",
});

const proactiveFrequencies = [
  { value: "2h", label: "Every 2 hours", description: "Frequent, for active days" },
  { value: "4h", label: "Every 4 hours", description: "A balanced default" },
  { value: "8h", label: "Every 8 hours", description: "A few check-ins a day" },
  { value: "daily", label: "Once a day", description: "A single daily summary" },
];

const proactiveChannels = [
  { value: "chat", label: "Web Chat (Default)", description: "Post in active or latest chat thread" },
  { value: "slack", label: "Slack DM", description: "Direct message via connected Slack account" },
  { value: "imessage", label: "iMessage", description: "Text via your linked iMessage number" },
  { value: "telegram", label: "Telegram", description: "Message via your linked Telegram chat" },
  { value: "all", label: "All Channels", description: "Deliver to every channel you are reachable on" },
];

const saving = ref(false);
const toast = useToast();

const isDirty = computed(() => {
  if (!profile.value) return false;
  return form.name !== profile.value.name
    || form.phoneNumber !== (profile.value.phoneNumber ?? "")
    || form.timezone !== profile.value.timezone
    || form.locale !== profile.value.locale
    || form.bio !== profile.value.bio
    || form.proactiveEnabled !== profile.value.proactiveEnabled
    || form.proactiveFrequency !== profile.value.proactiveFrequency
    || form.proactiveChannel !== profile.value.proactiveChannel;
});

watch(profile, (value) => {
  if (!value) return;
  form.name = value.name;
  form.phoneNumber = value.phoneNumber ?? "";
  form.timezone = value.timezone;
  form.locale = value.locale;
  form.bio = value.bio;
  form.proactiveEnabled = value.proactiveEnabled ?? true;
  form.proactiveFrequency = value.proactiveFrequency ?? "4h";
  form.proactiveChannel = value.proactiveChannel ?? "chat";
}, { immediate: true });

async function handleSave() {
  if (saving.value || !isDirty.value) return;

  saving.value = true;
  try {
    await saveProfile({
      name: form.name.trim(),
      phoneNumber: form.phoneNumber.trim() || null,
      timezone: form.timezone,
      locale: form.locale,
      bio: form.bio,
      proactiveEnabled: form.proactiveEnabled,
      proactiveFrequency: form.proactiveFrequency,
      proactiveChannel: form.proactiveChannel,
    });
    await authClient.getSession({ query: { disableCookieCache: true } });
    toast.add({ title: "Profile saved", color: "success" });
  }
  catch {
    toast.add({ title: "Could not save profile", color: "error" });
  }
  finally {
    saving.value = false;
  }
}

function resetForm() {
  if (!profile.value) return;
  form.name = profile.value.name;
  form.phoneNumber = profile.value.phoneNumber ?? "";
  form.timezone = profile.value.timezone;
  form.locale = profile.value.locale;
  form.bio = profile.value.bio;
  form.proactiveEnabled = profile.value.proactiveEnabled ?? true;
  form.proactiveFrequency = profile.value.proactiveFrequency ?? "4h";
  form.proactiveChannel = profile.value.proactiveChannel ?? "chat";
}
</script>

<template>
  <UDashboardPanel
    id="profile"
    class="min-h-0"
    :ui="{ body: 'p-0 sm:p-0' }"
  >
    <template #header>
      <AppNavbar />
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-2xl px-4 pb-8 pt-[calc(var(--ui-header-height,3.5rem)+1.5rem)] sm:px-6 sm:pb-12">
        <header class="mb-6 sm:mb-8">
          <h1 class="mb-1 text-base font-medium text-highlighted sm:text-lg">
            Settings
          </h1>
          <p class="max-w-lg text-xs text-muted sm:text-sm">
            Manage your identity and integrations.
          </p>
        </header>

        <SettingsNav class="mb-8" />

        <div
          v-if="pending"
          class="space-y-8"
        >
          <USkeleton class="h-48 rounded-lg" />
          <USkeleton class="h-32 rounded-lg" />
        </div>

        <form
          v-else
          id="profile-form"
          class="space-y-8"
          @submit.prevent="handleSave"
        >
          <SettingsSection
            title="Profile"
            description="How Thinky identifies you across web, Slack, Telegram, WhatsApp, and iMessage."
          >
            <SettingsRow
              label="Name"
              description="Shown in the sidebar and used when Thinky addresses you."
            >
              <UInput
                v-model="form.name"
                class="w-full max-w-md"
                placeholder="Your name"
              />
            </SettingsRow>

            <SettingsRow
              label="Email"
              description="Used for sign-in. Contact support to change it."
            >
              <p class="text-sm text-toned">
                {{ profile?.email }}
              </p>
            </SettingsRow>

            <SettingsRow
              label="Phone"
              description="Your international-format number, used to match your WhatsApp chat and recognize you across channels."
            >
              <ProfilePhoneInput
                v-model="form.phoneNumber"
                :default-country="form.locale === 'fr' ? 'FR' : 'GH'"
              />
            </SettingsRow>

            <SettingsRow
              label="Bio"
              description="A short intro injected into every conversation."
            >
              <UTextarea
                v-model="form.bio"
                :rows="3"
                class="w-full"
                placeholder="Staff engineer at Acme. Building observability tools. Based in Paris."
                autoresize
                :maxrows="8"
              />
            </SettingsRow>
          </SettingsSection>

          <SettingsSection
            title="Preferences"
            description="Locale and regional settings."
          >
            <SettingsRow
              inline
              label="Timezone"
              description="Used for schedules and time-aware replies."
            >
              <UInputMenu
                v-model="form.timezone"
                :items="timezones"
                value-key="value"
                label-key="label"
                description-key="description"
                :filter-fields="['label', 'value', 'description']"
                placeholder="Search timezone…"
                icon="i-lucide-globe"
                class="w-full sm:w-48"
                :ui="{ content: 'w-[min(22rem,calc(100vw-2rem))] min-w-(--reka-combobox-trigger-width) max-w-[calc(100vw-2rem)]', item: 'min-w-0', itemLabel: 'whitespace-normal break-words', itemDescription: 'whitespace-normal break-words' }"
              />
            </SettingsRow>

            <SettingsRow
              inline
              label="Language"
            >
              <UInputMenu
                v-model="form.locale"
                :items="locales"
                value-key="value"
                label-key="label"
                description-key="description"
                :filter-fields="['label', 'value', 'description']"
                placeholder="Search language…"
                icon="i-lucide-languages"
                class="w-full sm:w-40"
              />
            </SettingsRow>
          </SettingsSection>

          <SettingsSection
            title="Proactive Assistant"
            description="Allow Thinky to periodically check memory, history, and schedules to offer helpful suggestions."
          >
            <SettingsRow
              label="Proactive Check-ins"
              description="Thinky will periodically review undone items, lunch hours, and client follow-ups."
            >
              <USwitch
                v-model="form.proactiveEnabled"
              />
            </SettingsRow>

            <SettingsRow
              v-if="form.proactiveEnabled"
              inline
              label="How Often"
              description="Routine check-ins follow this interval while you are awake. Quiet hours and a three-per-day cap apply; overdue or due-soon items can trigger sooner."
            >
              <UInputMenu
                v-model="form.proactiveFrequency"
                :items="proactiveFrequencies"
                value-key="value"
                label-key="label"
                description-key="description"
                placeholder="Select frequency…"
                class="w-full min-w-0 sm:w-60"
                :ui="{ content: 'w-[min(22rem,calc(100vw-2rem))] min-w-(--reka-combobox-trigger-width) max-w-[calc(100vw-2rem)]', item: 'min-w-0', itemLabel: 'whitespace-normal break-words', itemDescription: 'whitespace-normal break-words' }"
              />
            </SettingsRow>

            <SettingsRow
              v-if="form.proactiveEnabled"
              inline
              label="Preferred Channel"
              description="Where proactive notifications and reminders should appear."
            >
              <UInputMenu
                v-model="form.proactiveChannel"
                :items="proactiveChannels"
                value-key="value"
                label-key="label"
                description-key="description"
                placeholder="Select channel…"
                class="w-full min-w-0 sm:w-60"
                :ui="{ content: 'w-[min(22rem,calc(100vw-2rem))] min-w-(--reka-combobox-trigger-width) max-w-[calc(100vw-2rem)]', item: 'min-w-0', itemLabel: 'whitespace-normal break-words', itemDescription: 'whitespace-normal break-words' }"
              />
            </SettingsRow>
          </SettingsSection>
        </form>
      </div>
    </template>

    <template #footer>
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="translate-y-full opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="translate-y-full opacity-0"
      >
        <div
          v-if="isDirty && !pending"
          class="border-t border-default bg-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-elevated/90"
        >
          <div class="mx-auto w-full max-w-2xl px-4 sm:px-6">
            <div class="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <p class="text-sm text-muted">
                You have unsaved changes
              </p>
              <div class="flex gap-2 sm:shrink-0">
                <UButton
                  color="neutral"
                  variant="outline"
                  size="sm"
                  :disabled="saving"
                  @click="resetForm"
                >
                  Discard
                </UButton>
                <UButton
                  color="primary"
                  size="sm"
                  form="profile-form"
                  type="submit"
                  :loading="saving"
                >
                  Save changes
                </UButton>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </template>
  </UDashboardPanel>
</template>
