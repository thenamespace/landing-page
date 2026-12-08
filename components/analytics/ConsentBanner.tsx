"use client";

import { useEffect, useState } from "react";

import { onConsentOpen, readConsent, writeConsent, type ConsentChoice } from "@/lib/analytics/consent";

/**
 * Cookie consent banner in the site's own look, bottom-right on desktop (full width on phones): a CTA-style dark card and the hero buttons.
 * "Accept all" is the highlighted choice (white, like "Launch App"); "Only necessary" sits on the
 * same layer at the same size (outlined, like "Dev Docs"), so rejecting stays as easy as accepting,
 * as EU regulators require. Shown until the visitor chooses, and again from "Cookie settings".
 */
export function ConsentBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(readConsent() === null);
    return onConsentOpen(() => setOpen(true));
  }, []);

  if (!open) return null;

  const choose = (choice: ConsentChoice) => {
    writeConsent(choice);
    setOpen(false);
  };

  // The site's .button has asymmetric padding for its arrow box; these buttons have no icon.
  const buttonStyle = { justifyContent: "center", minWidth: "9.5rem", padding: "0.25rem 1.25rem" } as const;

  return (
    <div
      role="dialog"
      aria-labelledby="consent-title"
      aria-describedby="consent-text"
      className="fixed inset-x-3 bottom-3 z-[1002] p-6 text-white shadow-2xl backdrop-blur-md sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[26rem]"
      style={{
        background: "rgba(24, 24, 26, 0.94)",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        borderRadius: "var(--_ui-styles---border--card-radius, 1.25rem)",
      }}
    >
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-white/50">Cookies</p>
      <p id="consent-title" className="mt-2 text-lg font-medium leading-snug">
        Help us build a better Namespace
      </p>
      <div id="consent-text" className="mt-2 space-y-2 text-sm leading-relaxed text-white/70">
        <p>
          Analytics cookies show us which features you use and where things break, so we can fix them faster. We
          never sell your data or use it for ads.
        </p>
        <p className="text-white/50">
          &ldquo;Only necessary&rdquo; keeps it to anonymous stats without cookies. Your choice applies across
          Namespace.{" "}
          <a href="/legal/privacy-policy" className="underline underline-offset-2" style={{ color: "rgba(255,255,255,0.85)" }}>
            Privacy Policy
          </a>
        </p>
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={() => choose("denied")} className="button is-hero-outline" style={buttonStyle}>
          Only necessary
        </button>
        <button type="button" onClick={() => choose("granted")} className="button is-hero-white" style={buttonStyle}>
          Accept all
        </button>
      </div>
    </div>
  );
}
