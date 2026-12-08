"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

import { onConsentChange, readConsent } from "@/lib/analytics/consent";

/** Google Analytics, loaded only after the visitor accepts cookies (and disabled if they later reject). */
export function GoogleAnalytics({ id }: { id: string }) {
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    setGranted(readConsent() === "granted");
    return onConsentChange((choice) => {
      (window as unknown as Record<string, boolean>)[`ga-disable-${id}`] = choice !== "granted";
      setGranted(choice === "granted");
    });
  }, [id]);

  if (!granted) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${id}');`}
      </Script>
    </>
  );
}
