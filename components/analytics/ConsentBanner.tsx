"use client";

import { useEffect, useState } from "react";

import { onConsentOpen, readConsent, writeConsent, type ConsentChoice } from "@/lib/analytics/consent";

/**
 * Cookie consent banner. Shown until the visitor chooses, and again from "Cookie settings".
 * Accept and Reject are equally prominent, as EU regulators require.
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
    "min-w-[7.5rem] rounded-md border border-white/25 px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5474F6]";

  return (
    <div
      role="dialog"
      aria-labelledby="consent-title"
      aria-describedby="consent-text"
      className="fixed inset-x-3 bottom-3 z-[1002] mx-auto max-w-2xl rounded-xl border border-white/15 bg-[#0a0a0b]/95 p-5 text-white shadow-2xl backdrop-blur sm:inset-x-6 sm:bottom-6"
    >
      <p id="consent-title" className="text-base font-semibold">
        Cookies on Namespace
      </p>
      <p id="consent-text" className="mt-2 text-sm leading-relaxed text-white/75">
        We&apos;d like to use cookies for analytics and session recordings to understand how Namespace is used and
        improve it. We never sell this data or use it for ads. If you reject, we only count anonymous usage without
        cookies. Your choice applies to namespace.ninja and app.namespace.ninja. See our{" "}
        <a href="/legal/privacy-policy" className="underline underline-offset-2 hover:text-white">
          Privacy Policy
        </a>
        .
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={() => choose("denied")} className={`${button} bg-white/5 hover:bg-white/10`}>
          Reject
        </button>
        <button type="button" onClick={() => choose("granted")} className={`${button} bg-white/5 hover:bg-white/10`}>
          Accept
        </button>
      </div>
    </div>
  );
}
