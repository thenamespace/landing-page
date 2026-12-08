"use client";

import { useEffect, useState } from "react";

import { onConsentOpen, readConsent, writeConsent, type ConsentChoice } from "@/lib/analytics/consent";

/**
 * Cookie consent banner. Shown until the visitor chooses, and again from "Cookie settings".
 * "Accept all" is the highlighted choice; "Only necessary" sits on the same layer, at the same size
 * and in readable contrast, so rejecting stays as easy as accepting (EU regulators require that).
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

  const button =
    "min-w-[9rem] rounded-md border border-white/25 px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5474F6]";

  return (
    <div
      role="dialog"
      aria-labelledby="consent-title"
      aria-describedby="consent-text"
      className="fixed inset-x-3 bottom-3 z-[1002] mx-auto max-w-2xl rounded-xl border border-white/15 bg-[#0a0a0b]/95 p-5 text-white shadow-2xl backdrop-blur sm:inset-x-6 sm:bottom-6"
    >
      <p id="consent-title" className="text-base font-semibold">
        Help us improve Namespace
      </p>
      <p id="consent-text" className="mt-2 text-sm leading-relaxed text-white/75">
        We use cookies for analytics and session recordings to see which features help and what to fix. We never
        sell this data or use it for ads. With &ldquo;Only necessary&rdquo;, we count anonymous visits without
        cookies. Applies to namespace.ninja and app.namespace.ninja.{" "}
        <a href="/legal/privacy-policy" className="underline underline-offset-2" style={{ color: "#fff" }}>
          Privacy Policy
        </a>
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => choose("denied")}
          className={`${button} text-white hover:bg-white/10`}
          // Explicit: the site's global button reset strips Tailwind border colours on some screens.
          style={{ border: "1px solid rgba(255,255,255,0.45)" }}
        >
          Only necessary
        </button>
        <button
          type="button"
          onClick={() => choose("granted")}
          className={`${button} bg-[#5474F6] text-white hover:bg-[#4363e6]`}
          style={{ border: "1px solid #5474F6" }}
        >
          Accept all
        </button>
      </div>
    </div>
  );
}
