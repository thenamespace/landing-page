import posthog from "posthog-js";

import { SITE } from "@/lib/site";

import { clearAnalyticsCookies, onConsentChange, readConsent, type ConsentChoice } from "./consent";
import { detectAppEnv, pageContext } from "./page-context";
import { TAXONOMY_VERSION } from "./taxonomy/shared";

let enabled = false;

export const isAnalyticsEnabled = () => enabled;

/** Properties that must never leave the browser, even if a call site passes them by mistake. */
const FORBIDDEN_PROPS = ["email", "name", "attendee", "attendees"];

/**
 * Starts PostHog (EU project, through the t.namespace.ninja managed proxy). Off without a key and
 * outside production (namespace.ninja). Runs from instrumentation-client.ts, before the app hydrates.
 */
export function initAnalytics() {
  if (enabled || typeof window === "undefined" || !SITE.posthog.key) return;
  // Production only: previews, staging and local development never report, whatever env is set.
  if (process.env.NODE_ENV !== "production" || detectAppEnv(window.location.hostname) !== "production") return;

  posthog.init(SITE.posthog.key, {
    api_host: SITE.posthog.host,
    autocapture: { capture_copied_text: false },
    before_send: (event) => {
      if (!event) return null;
      for (const key of FORBIDDEN_PROPS) delete event.properties[key];
      // Page context on every event, so autocapture and $pageview are sliceable by page.
      const url = event.properties.$current_url;
      if (typeof url === "string") Object.assign(event.properties, pageContext(new URL(url).pathname));
      return event;
    },
    capture_dead_clicks: true,
    capture_exceptions: { capture_unhandled_errors: true, capture_unhandled_rejections: true },
    capture_heatmaps: true,
    capture_pageleave: true,
    capture_pageview: "history_change",
    // Nothing is sent until the visitor answers the banner; after a "reject", PostHog runs without
    // cookies or storage (anonymous counts only). Requires cookieless mode in the project settings.
    cookieless_mode: "on_reject",
    capture_performance: { network_timing: true, web_vitals: true, web_vitals_attribution: true },
    cross_subdomain_cookie: true,
    custom_campaign_params: ["ref", "via"],
    defaults: "2026-08-30",
    person_profiles: "identified_only",
    rageclick: true,
    session_recording: { maskAllInputs: true, recordBody: false, recordHeaders: false },
    ui_host: "https://eu.posthog.com",
  });
  posthog.register({
    app: "landing",
    app_env: detectAppEnv(window.location.hostname),
    app_version: process.env.APP_VERSION ?? "dev",
    taxonomy_version: TAXONOMY_VERSION,
  });
  enabled = true;
  applyConsent(readConsent());
  onConsentChange(applyConsent);
}

/** Syncs PostHog with the shared consent cookie (also called after the visitor changes their mind). */
function applyConsent(choice: ConsentChoice | null) {
  if (!choice) return;
  const status = posthog.get_explicit_consent_status();
  if (choice === "granted" && status !== "granted") {
    posthog.opt_in_capturing({ captureEventName: false });
  } else if (choice === "denied" && status !== "denied") {
    // Forget the cookie-based identity from an earlier "accept" before switching to cookieless.
    if (status === "granted") posthog.reset();
    posthog.opt_out_capturing();
    clearAnalyticsCookies();
  }
}

export { posthog };
