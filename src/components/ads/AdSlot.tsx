"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

export type AdProviderMode = "adsense" | "sponsored" | "house";

export interface SponsoredCreative {
  id: string;
  sponsorName: string;
  headline: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
}

interface AdSlotProps {
  placement: "feed" | "article_end";
  enabled?: boolean;
  provider?: AdProviderMode;
  sponsored?: SponsoredCreative;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({
  placement,
  enabled = true,
  provider,
  sponsored,
  className = "",
}: AdSlotProps) {
  const pushedRef = useRef(false);
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const adsenseSlot =
    placement === "feed"
      ? process.env.NEXT_PUBLIC_ADSENSE_FEED_SLOT
      : process.env.NEXT_PUBLIC_ADSENSE_ARTICLE_SLOT;

  const hasValidAdSense = Boolean(
    adsenseClient &&
      adsenseSlot &&
      !adsenseClient.endsWith("0000000000000000") &&
      !adsenseSlot.endsWith("0000000000")
  );

  const resolvedProvider: AdProviderMode =
    provider ?? (sponsored ? "sponsored" : hasValidAdSense ? "adsense" : "house");

  useEffect(() => {
    if (!enabled || resolvedProvider !== "adsense" || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore AdSense initialization errors in dev/blocked browsers
    }
  }, [enabled, resolvedProvider]);

  if (!enabled) return null;

  if (resolvedProvider === "adsense" && adsenseClient && adsenseSlot) {
    return (
      <aside
        aria-label="Sponsored advertisement"
        className={`rounded-2xl border border-border-warm bg-paper-elevated/60 p-4 ${className}`}
      >
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
          Advertisement · Supports Akshar Writers
        </p>
        <ins
          className="adsbygoogle block"
          style={{ display: "block" }}
          data-ad-client={adsenseClient}
          data-ad-slot={adsenseSlot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  if (resolvedProvider === "sponsored" && sponsored) {
    return (
      <aside
        aria-label="Sponsored literary feature"
        className={`rounded-2xl border border-border-warm bg-paper-muted/70 p-5 ${className}`}
      >
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
          <span>Sponsored · {sponsored.sponsorName}</span>
          <span>Creator Revenue Pool</span>
        </div>
        <h3 className="mt-2 font-serif text-lg font-medium text-ink">
          {sponsored.headline}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          {sponsored.description}
        </p>
        <Link
          href={sponsored.ctaHref}
          className="mt-3 inline-flex text-xs font-semibold text-accent hover:underline"
        >
          {sponsored.ctaLabel} →
        </Link>
      </aside>
    );
  }

  // House fallback when AdSense keys aren't configured or ads are blocked
  return (
    <aside
      aria-label="Creator revenue share notice"
      className={`rounded-2xl border border-dashed border-border-warm bg-paper-muted/50 px-5 py-4 ${className}`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-accent">
            <Sparkles className="h-3 w-3" />
            <span>Reader-Supported Literary Pool</span>
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Native ad slots share 70% of net ad revenue with writers based on
            verified quality reads.
          </p>
        </div>
        <Link
          href="/studio/earnings"
          className="shrink-0 rounded-full border border-border-warm bg-paper-elevated px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-accent hover:text-accent"
        >
          How creators earn
        </Link>
      </div>
    </aside>
  );
}
