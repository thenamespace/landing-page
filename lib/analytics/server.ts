import { PostHog } from "posthog-node";

import { SITE } from "@/lib/site";

import { detectAppEnv } from "./page-context";
import type { LandingEventName, LandingEventProps } from "./taxonomy/catalog";
import { TAXONOMY_VERSION } from "./taxonomy/shared";

/** Next's onRequestError hands over a plain header object; route handlers a `Headers`. */
type HeaderSource = Headers | Record<string, string | string[] | undefined>;

const header = (headers: HeaderSource, name: string): string | undefined => {
  const value = headers instanceof Headers ? headers.get(name) : headers[name];
  return (Array.isArray(value) ? value[0] : value) ?? undefined;
};

const cookie = (headers: HeaderSource, name: string): string | undefined =>
  header(headers, "cookie")
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/** Production only, like the browser SDK: previews, staging and local runs never report. */
const isProduction = (headers: HeaderSource) => {
  const host = (header(headers, "x-forwarded-host") ?? header(headers, "host"))?.split(":")[0];
  return process.env.NODE_ENV === "production" && !!host && detectAppEnv(host) === "production";
};

type Visitor = { distinctId: string; isIdentified: boolean };

/**
 * The visitor from the cookie the browser SDK sets, which exists only after "Accept all". Without
 * consent the event stays anonymous. `isIdentified` mirrors the SDK's person_profiles:
 * "identified_only", so only a visitor who connected a wallet gets a person profile.
 */
const visitor = (headers: HeaderSource): Visitor | undefined => {
  if (cookie(headers, "ns_consent") !== "granted") return undefined;
  const raw = cookie(headers, `ph_${SITE.posthog.key}_posthog`);
  if (!raw) return undefined;
  try {
    const state = JSON.parse(decodeURIComponent(raw)) as { distinct_id?: unknown; $user_state?: unknown };
    if (typeof state.distinct_id !== "string" || !state.distinct_id) return undefined;
    return { distinctId: state.distinct_id, isIdentified: state.$user_state === "identified" };
  } catch {
    return undefined;
  }
};

const superProps = () => ({
  app: "landing",
  app_env: "production",
  app_version: process.env.APP_VERSION ?? "dev",
  taxonomy_version: TAXONOMY_VERSION,
});

/**
 * One client per call: route handlers and onRequestError can run in short-lived runtimes, so each
 * capture is sent before the call returns. GeoIP is off because the request comes from our server.
 */
const client = () =>
  new PostHog(SITE.posthog.key, { disableGeoip: true, flushAt: 1, flushInterval: 0, host: SITE.posthog.host });

/** Typed server-side capture. Never throws: analytics must not break the request it describes. */
export async function captureServerEvent<E extends LandingEventName>(
  headers: HeaderSource,
  event: E,
  props: LandingEventProps<E>,
) {
  if (!isProduction(headers)) return;
  const known = visitor(headers);
  try {
    await client().captureImmediate({
      distinctId: known?.distinctId ?? crypto.randomUUID(),
      event,
      properties: { ...superProps(), ...props, $process_person_profile: known?.isIdentified ?? false },
    });
  } catch (error) {
    console.error("PostHog server capture failed", error);
  }
}

/** Reports an error from a route, page or server action (instrumentation.ts onRequestError). */
export async function captureServerException(
  error: unknown,
  headers: HeaderSource,
  properties: Record<string, unknown>,
) {
  if (!isProduction(headers)) return;
  const known = visitor(headers);
  try {
    await client().captureExceptionImmediate(error, {
      distinctId: known?.distinctId,
      properties: { ...superProps(), ...properties, $process_person_profile: known?.isIdentified ?? false },
    });
  } catch (captureError) {
    console.error("PostHog server exception capture failed", captureError);
  }
}
