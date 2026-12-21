"use client";

import { openConsentSettings } from "@/lib/analytics/consent";

/** Footer link that reopens the consent banner so visitors can change their choice. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentSettings} className={className} style={{ background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit", textAlign: "left" }}>
      Cookie settings
    </button>
  );
}
