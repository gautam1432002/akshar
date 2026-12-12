"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Heart,
  IndianRupee,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import {
  getPlatformSettings,
  listPayoutsForAuthor,
  listPostsByAuthor,
  listTipsForAuthor,
  requestPayout,
} from "@/lib/data/store";
import { DEFAULT_PLATFORM_SETTINGS } from "@/lib/data/demo-seed";
import { formatInr, formatRelativeDate } from "@/lib/utils/text";
import type {
  PayoutRecord,
  PlatformSettings,
  Post,
  TipRecord,
} from "@/types/domain";

export default function WriterEarningsPage() {
  const { profile, loading: authLoading } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [tips, setTips] = useState<TipRecord[]>([]);
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile) {
        setLoading(false);
        return;
      }
      const [authorPosts, authorTips, authorPayouts, platSettings] =
        await Promise.all([
          listPostsByAuthor(profile.uid, false),
          listTipsForAuthor(profile.uid),
          listPayoutsForAuthor(profile.uid),
          getPlatformSettings(),
        ]);
      if (!active) return;
      setPosts(authorPosts);
      setTips(authorTips);
      setPayouts(authorPayouts);
      setSettings(platSettings);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [profile]);

  const metrics = useMemo(() => {
    const qualityReads = posts.reduce(
      (sum, p) => sum + (p.qualityReadCount || 0),
      0
    );
    const grossAdPoolInr = (qualityReads / 1000) * settings.estimatedRpmInr;
    const creatorAdShareInr = Math.round(
      grossAdPoolInr * (settings.creatorPoolPercent / 100)
    );
    const tipsTotalInr = tips.reduce((sum, t) => sum + t.amountInr, 0);
    const paidOutInr = payouts
      .filter((p) => p.status === "paid" || p.status === "processing")
      .reduce((sum, p) => sum + p.amountInr, 0);
    const totalEarnedInr = creatorAdShareInr + tipsTotalInr;
    const availableBalanceInr = Math.max(0, totalEarnedInr - paidOutInr);

    return {
      qualityReads,
      creatorAdShareInr,
      tipsTotalInr,
      totalEarnedInr,
      availableBalanceInr,
    };
  }, [posts, tips, payouts, settings]);

  const handleRequestPayout = async () => {
    if (!profile || metrics.availableBalanceInr < settings.minPayoutInr) return;
    setRequesting(true);
    setNotice("");
    try {
      const created = await requestPayout({
        id: `pay_${Date.now().toString(36)}`,
        authorId: profile.uid,
        amountInr: metrics.availableBalanceInr,
        status: "pending",
        periodLabel: new Date().toLocaleDateString("en-IN", {
          month: "short",
          year: "numeric",
        }),
        qualityReads: metrics.qualityReads,
        adShareInr: metrics.creatorAdShareInr,
        tipsInr: metrics.tipsTotalInr,
        createdAt: new Date().toISOString(),
        paidAt: null,
      });
      setPayouts((prev) => [created, ...prev]);
      setNotice(
        `Payout request of ${formatInr(created.amountInr)} submitted to ${profile.upiId || "your profile payout method"}.`
      );
    } finally {
      setRequesting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <FeedSkeleton />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Sign in to view creator earnings"
          description="Track verified quality reads, ad-pool revenue share, and Razorpay reader tips."
          actionHref="/auth"
          actionLabel="Sign in"
        />
      </div>
    );
  }

  const canWithdraw = metrics.availableBalanceInr >= settings.minPayoutInr;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-warm pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            Creator Monetisation
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink">
            Writer Earnings &amp; Quality Reads
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            Current platform split:{" "}
            <strong className="text-ink">
              {settings.creatorPoolPercent}% Creator Pool
            </strong>{" "}
            / {settings.platformSharePercent}% Platform · Estimated RPM:{" "}
            {formatInr(settings.estimatedRpmInr)} per 1,000 quality reads.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/settings/profile"
            className="rounded-full border border-border-warm bg-paper-elevated px-4 py-2 text-xs font-medium text-ink hover:border-ink"
          >
            {profile.upiId ? `UPI: ${profile.upiId}` : "Set UPI ID"}
          </Link>
          <button
            type="button"
            disabled={!canWithdraw || requesting}
            onClick={handleRequestPayout}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-medium text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <IndianRupee className="h-3.5 w-3.5" />
            <span>
              {canWithdraw
                ? requesting
                  ? "Submitting…"
                  : `Request Payout (${formatInr(metrics.availableBalanceInr)})`
                : `Min payout ${formatInr(settings.minPayoutInr)}`}
            </span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border-warm bg-paper-elevated p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Verified Quality Reads</span>
            <BookOpen className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">
            {metrics.qualityReads.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Tracked via active reading time &amp; scroll depth
          </p>
        </div>

        <div className="rounded-2xl border border-border-warm bg-paper-elevated p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Ad-Pool Share ({settings.creatorPoolPercent}%)</span>
            <TrendingUp className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">
            {formatInr(metrics.creatorAdShareInr)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Estimated from in-feed &amp; article-end slots
          </p>
        </div>

        <div className="rounded-2xl border border-border-warm bg-paper-elevated p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Reader Tips (Razorpay)</span>
            <Heart className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">
            {formatInr(metrics.tipsTotalInr)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Across {tips.length} direct reader appreciation(s)
          </p>
        </div>

        <div className="rounded-2xl border border-accent/35 bg-accent/5 p-5">
          <div className="flex items-center justify-between text-xs text-accent">
            <span>Available for Payout</span>
            <IndianRupee className="h-4 w-4" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">
            {formatInr(metrics.availableBalanceInr)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Threshold: {formatInr(settings.minPayoutInr)}
          </p>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Per-post Breakdown */}
        <section className="rounded-2xl border border-border-warm bg-paper-elevated p-6 lg:col-span-7">
          <h2 className="font-serif text-xl font-medium text-ink">
            Performance by Literary Work
          </h2>
          {posts.length === 0 ? (
            <p className="mt-4 text-xs text-ink-muted">
              Publish a work in the studio to begin tracking quality reads.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border-warm text-ink-muted">
                    <th className="pb-2.5 font-medium">Title</th>
                    <th className="pb-2.5 font-medium">Quality Reads</th>
                    <th className="pb-2.5 font-medium text-right">Est. Ad Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm/60">
                  {posts.map((p) => {
                    const est = Math.round(
                      ((p.qualityReadCount || 0) / 1000) *
                        settings.estimatedRpmInr *
                        (settings.creatorPoolPercent / 100)
                    );
                    return (
                      <tr key={p.id}>
                        <td className="py-3 pr-3">
                          <Link
                            href={`/p/${p.slug}`}
                            className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent"
                          >
                            <span className="line-clamp-1">{p.title}</span>
                            <ArrowUpRight className="h-3 w-3 shrink-0" />
                          </Link>
                        </td>
                        <td className="py-3 text-ink-muted">
                          {(p.qualityReadCount || 0).toLocaleString()}
                        </td>
                        <td className="py-3 text-right font-medium text-ink">
                          {formatInr(est)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Tips & Payout History */}
        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-border-warm bg-paper-elevated p-6">
            <h2 className="font-serif text-xl font-medium text-ink">
              Recent Reader Tips
            </h2>
            {tips.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                No tips received yet. Readers can tip directly from your profile
                or the bottom of any piece.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {tips.slice(0, 6).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-border-warm bg-paper p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-ink">
                        {t.senderName}
                      </span>
                      <span className="font-semibold text-accent">
                        +{formatInr(t.amountInr)}
                      </span>
                    </div>
                    {t.message && (
                      <p className="mt-1 italic text-ink-muted">“{t.message}”</p>
                    )}
                    <p className="mt-1 text-[10px] text-ink-muted">
                      {formatRelativeDate(t.createdAt)} · {t.status}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-border-warm bg-paper-elevated p-6">
            <h2 className="font-serif text-xl font-medium text-ink">
              Payout Ledger
            </h2>
            {payouts.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                No payouts requested yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {payouts.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex items-center justify-between rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-ink">{pay.periodLabel}</p>
                      <p className="text-[10px] text-ink-muted">
                        {pay.qualityReads.toLocaleString()} reads
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-ink">
                        {formatInr(pay.amountInr)}
                      </p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] capitalize ${
                          pay.status === "paid"
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {pay.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
