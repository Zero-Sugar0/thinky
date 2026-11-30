import { resolve } from "node:path";

const privateNoStore = { "cache-control": "private, no-store" } as const;
const noStore = { "cache-control": "no-store" } as const;
const securityHeaders = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=63072000",
  "x-frame-options": "SAMEORIGIN",
  "permissions-policy": "camera=(), microphone=(self), geolocation=()",
} as const;

export default defineNuxtConfig({
  modules: ["@nuxt/ui", "@nuxt/eslint", "@comark/nuxt", "eve/nuxt", "@nuxthub/core", "@vercel/analytics"],
  css: ["~/assets/css/main.css"],
  devtools: { enabled: true },
  compatibilityDate: "latest",
  experimental: {
    payloadExtraction: true,
    viewTransition: true,
  },
  routeRules: {
    "/**": { headers: securityHeaders },
    "/login": { prerender: true },
    "/": { ssr: true, headers: privateNoStore },
    "/chat/**": { ssr: true, headers: privateNoStore },
    "/settings/**": { ssr: true, headers: privateNoStore },
    "/api/auth/**": { headers: noStore },
    "/api/internal/**": { headers: noStore },
    "/api/profile": { headers: privateNoStore },
    "/api/profile/**": { headers: privateNoStore },
    "/api/threads": { headers: privateNoStore },
    "/api/threads/**": { headers: privateNoStore },
    "/api/memory": { headers: privateNoStore },
    "/api/memory/**": { headers: privateNoStore },
    "/api/connectors": { headers: privateNoStore },
    "/api/messaging-channels": { headers: privateNoStore },
    "/api/slack/**": { headers: privateNoStore },
    "/api/integrations/**": { headers: privateNoStore },
    "/eve/v1/**": { headers: noStore },
  },
  vite: {
    optimizeDeps: {
      // Client code imports `ai` for its UI part helpers. `ai` is already ESM,
      // so Vite would serve it unbundled — and its @ai-sdk/gateway dependency
      // imports @vercel/oidc, whose browser build is CommonJS and cannot
      // provide named exports to the browser. Pre-bundling `ai` converts the
      // whole chain to ESM.
      include: ["ai"],
    },
  },
  nitro: {
    compressPublicAssets: true,
    serverAssets: [{ baseName: "identity", dir: "./agent/identity" }],
    rollupConfig: {
      plugins: [
        {
          name: "eve-shared-imports",
          resolveId: {
            order: "pre",
            handler(source, importer) {
              const eveSource = importer?.match(/^(.*\/node_modules\/eve\/dist\/src)\//)?.[1];
              if (!eveSource || !source.startsWith("#shared/")) return null;

              return resolve(eveSource, "shared", source.slice("#shared/".length));
            },
          },
        },
      ],
    },
    prerender: {
      routes: ["/login"],
      crawlLinks: false,
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: "en" },
      title: "Thinky",
      titleTemplate: "%s",
      charset: "utf-8",
      viewport: "width=device-width, initial-scale=1",
      meta: [
        {
          name: "description",
          content:
            "Thinky is a personal AI assistant that remembers useful context, works across your tools, and can participate in meetings.",
        },
        { name: "theme-color", content: "#ffffff" },
        { name: "color-scheme", content: "light dark" },
        { name: "robots", content: "index, follow" },
      ],
      link: [
        { rel: "icon", type: "image/svg+xml", href: "/thinky-mark.svg" },
      ],
    },
  },

  fonts: {
    families: [
      { name: 'Geist', weights: ['100 900'], global: true },
      { name: 'Geist Mono', weights: ['100 900'], global: true },
    ],
  },

  hub: {
    // Apply migrations during deployment builds so schema changes are live
    // before requests reach the new code. Local builds avoid mutating a
    // configured database; `pnpm dev` and `pnpm db:migrate` apply migrations.
    db: {
      dialect: "postgresql",
      driver: "postgres-js",
      applyMigrationsDuringBuild: process.env.VERCEL === "1",
    },
  },
  runtimeConfig: {
    betterAuthSecret: process.env.BETTER_AUTH_SECRET,
    betterAuthUrl: process.env.BETTER_AUTH_URL,
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || "",
    },
  },
});
