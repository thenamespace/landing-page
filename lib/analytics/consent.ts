/**
 * Cookie consent, shared by namespace.ninja and app.namespace.ninja through one cookie on the
 * parent domain, so a choice made on either site applies to both.
 *
 * - granted: PostHog with cookies and session recordings, plus Google Analytics.
 * - denied: PostHog in cookieless mode (anonymous counts only), no Google Analytics.
 * - no choice yet (null): nothing is sent until the visitor answers.
 */
export type ConsentChoice = "granted" | "denied";

const COOKIE = "ns_consent";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // ask again after six months
const CHANGE_EVENT = "ns:consent-change";
const OPEN_EVENT = "ns:consent-open";

const cookieDomain = () =>
  window.location.hostname === "namespace.ninja" || window.location.hostname.endsWith(".namespace.ninja")
    ? "; domain=.namespace.ninja"
    : "";

export function readConsent(): ConsentChoice | null {
  if (typeof document === "undefined") return null;
  const value = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  return value === "granted" || value === "denied" ? value : null;
}

export function writeConsent(choice: ConsentChoice) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${COOKIE}=${choice}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax${cookieDomain()}${secure}`;
  window.dispatchEvent(new CustomEvent<ConsentChoice>(CHANGE_EVENT, { detail: choice }));
}

export function onConsentChange(listener: (choice: ConsentChoice) => void) {
  const handler = (event: Event) => listener((event as CustomEvent<ConsentChoice>).detail);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

/** Reopens the banner (footer "Cookie settings"). */
export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onConsentOpen(listener: () => void) {
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}

/** Removes cookies set by an earlier "accept" (Google Analytics, PostHog) after a later "reject". */
export function clearAnalyticsCookies() {
  for (const part of document.cookie.split("; ")) {
    const name = part.split("=")[0] ?? "";
    if (!(name.startsWith("_ga") || name.startsWith("ph_"))) continue;
    for (const domain of ["", "; domain=.namespace.ninja", `; domain=${window.location.hostname}`]) {
      document.cookie = `${name}=; path=/; max-age=0${domain}`;
    }
  }
}
