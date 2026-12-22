"use client";
// The owner's analytics tags from lib/site-config.json (analyticsTags), loaded on the
// production build only. Renders nothing; each vendor's bootstrap runs as ordinary code.
import { useEffect } from "react";
import { siteConfig } from "../lib/site-config";

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
    gtag: (...args: unknown[]) => void;
    clarity: ((...args: unknown[]) => void) & { q?: unknown[][] };
  }
}

function addScript(src: string, attrs: Record<string, string> = {}) {
  if (document.head.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const w = window as unknown as Window;
    const tags = siteConfig.analyticsTags ?? {};
    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () { w.dataLayer.push(arguments as unknown as Record<string, unknown>); };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      addScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }
    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }
    if (tags.clarity) {
      w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments as unknown as unknown[]); };
      addScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }
    if (tags.cloudflare) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }) });
    }
    if (tags.plausible?.src && tags.plausible.domain) {
      try {
        if (new URL(tags.plausible.src).protocol === "https:") addScript(tags.plausible.src, { "data-domain": tags.plausible.domain });
      } catch { /* an invalid source is skipped */ }
    }
  }, []);
  return null;
}
