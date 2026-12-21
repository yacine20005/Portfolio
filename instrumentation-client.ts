import posthog from "posthog-js"

const ALLOWED_HOSTS = new Set([
  "yacine-hamadouche.me",
  "www.yacine-hamadouche.me",
  "yacine-hamadouche.tech",
  "www.yacine-hamadouche.tech",
])

const posthogKey =
  process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN || process.env.NEXT_PUBLIC_POSTHOG_KEY
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com"
const isUsPostHog =
  posthogHost.includes("us.i.posthog.com") || posthogHost.includes("app.posthog.com")
const uiHost = isUsPostHog ? "https://us.posthog.com" : "https://eu.posthog.com"
const isDevEnabled = process.env.NEXT_PUBLIC_POSTHOG_ENABLE_DEV === "true"

const shouldInit =
  typeof window !== "undefined" &&
  Boolean(posthogKey) &&
  (isDevEnabled ||
    (process.env.NODE_ENV === "production" && ALLOWED_HOSTS.has(window.location.hostname)))

if (shouldInit && posthogKey) {
  posthog.init(posthogKey, {
    api_host: "/ingest",
    ui_host: uiHost,
    defaults: "2026-08-30",
    // Launches immediately without a cookie banner for now.
    // When adding a banner later, enable `opt_out_capturing_by_default: true`
    // or `cookieless_mode: "on_reject"`.
    person_profiles: "always",
    capture_pageview: "history_change",
    capture_pageleave: true,
    capture_heatmaps: true,
    opt_out_useragent_filter: isDevEnabled,
    session_recording: {
      maskAllInputs: true,
    },
  })
}
