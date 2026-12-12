"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Eye,
  Flag,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { ProfessionBadge } from "@/components/ui/ProfessionBadge";
import {
  adminUpdatePost,
  adminUpdateUser,
  getPlatformSettings,
  listAllPostsForAdmin,
  listAllUsers,
  listReports,
  resolveReport,
  updatePlatformSettings,
} from "@/lib/data/store";
import { DEFAULT_PLATFORM_SETTINGS } from "@/lib/data/demo-seed";
import { adminSettingsSchema } from "@/lib/validation/schemas";
import { formatRelativeDate } from "@/lib/utils/text";
import type {
  FeatureFlags,
  PlatformSettings,
  Post,
  ReportRecord,
  UserProfile,
  UserRole,
} from "@/types/domain";

type AdminTab = "reports" | "posts" | "users" | "settings";

export default function AdminDashboardPage() {
  const { profile, loading: authLoading, isDemoMode, signInDemoUser } =
    useAuth();
  const [tab, setTab] = useState<AdminTab>("reports");
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState("");
  const [settingsError, setSettingsError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile || profile.role !== "admin") {
        setLoading(false);
        return;
      }
      const [r, p, u, s] = await Promise.all([
        listReports(),
        listAllPostsForAdmin(),
        listAllUsers(),
        getPlatformSettings(),
      ]);
      if (!active) return;
      setReports(r);
      setPosts(p);
      setUsers(u);
      setSettings(s);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [profile]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <FeedSkeleton />
      </div>
    );
  }

  if (!profile || profile.role !== "admin") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Admin access required"
          description={
            isDemoMode
              ? "Sign in with the Admin persona (Meera Nair) to inspect moderation queues, feature flags, and revenue split settings."
              : "This console is restricted to platform administrators."
          }
          actionHref="/auth"
          actionLabel="Go to sign in"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        {isDemoMode && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => signInDemoUser("admin_meera")}
              className="rounded-full border border-accent px-5 py-2 text-xs font-medium text-accent hover:bg-accent hover:text-white"
            >
              Switch to Demo Admin (Meera Nair)
            </button>
          </div>
        )}
      </div>
    );
  }

  const handleResolveReport = async (
    report: ReportRecord,
    status: "resolved" | "dismissed",
    alsoFlagPlagiarism = false
  ) => {
    await resolveReport(report.id, status, profile.uid);
    if (alsoFlagPlagiarism && report.postId) {
      await adminUpdatePost(report.postId, {
        plagiarismFlag: true,
        plagiarismNotes:
          "Flagged by editorial review following community report.",
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === report.postId
            ? {
                ...p,
                plagiarismFlag: true,
                plagiarismNotes:
                  "Flagged by editorial review following community report.",
              }
            : p
        )
      );
    }
    setReports((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, status } : r))
    );
  };

  const handleTogglePostField = async (
    post: Post,
    patch: Partial<Pick<Post, "featured" | "plagiarismFlag" | "status">>
  ) => {
    await adminUpdatePost(post.id, patch);
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, ...patch } : p))
    );
  };

  const handleUpdateUser = async (
    target: UserProfile,
    patch: Partial<Pick<UserProfile, "role" | "isSuspended" | "isVerified">>
  ) => {
    await adminUpdateUser(target.uid, patch);
    setUsers((prev) =>
      prev.map((u) => (u.uid === target.uid ? { ...u, ...patch } : u))
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError("");
    setSaveMessage("");

    const parsed = adminSettingsSchema.safeParse({
      platformSharePercent: settings.platformSharePercent,
      creatorPoolPercent: settings.creatorPoolPercent,
      estimatedRpmInr: settings.estimatedRpmInr,
      minPayoutInr: settings.minPayoutInr,
    });

    if (!parsed.success) {
      setSettingsError(parsed.error.issues[0]?.message ?? "Invalid settings");
      return;
    }

    const updated = await updatePlatformSettings({
      ...settings,
      updatedAt: new Date().toISOString(),
      updatedBy: profile.uid,
    });
    setSettings(updated);
    setSaveMessage("Platform revenue share & feature flags updated.");
  };

  const toggleFlag = (key: keyof FeatureFlags) => {
    setSettings((prev) => ({
      ...prev,
      featureFlags: {
        ...prev.featureFlags,
        [key]: !prev.featureFlags[key],
      },
    }));
  };

  const openReportCount = reports.filter((r) => r.status === "open").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-warm pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            Trust &amp; Governance
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink">
            Editorial &amp; Admin Console
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "reports", label: `Reports (${openReportCount})`, icon: Flag },
              { id: "posts", label: `Posts (${posts.length})`, icon: Sparkles },
              { id: "users", label: `Users (${users.length})`, icon: Users },
              { id: "settings", label: "Revenue & Flags", icon: Sliders },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                  tab === item.id
                    ? "bg-ink text-white"
                    : "border border-border-warm bg-paper-elevated text-ink-muted hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reports Queue */}
      {tab === "reports" && (
        <div className="mt-6 space-y-4">
          {reports.length === 0 ? (
            <EmptyState
              title="Moderation queue is clear"
              description="No open reports right now."
            />
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border-warm bg-paper-elevated p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-medium uppercase text-red-800">
                      {rep.reason.replace("_", " ")}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                        rep.status === "open"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {rep.status}
                    </span>
                    <span className="text-[11px] text-ink-muted">
                      Reported by {rep.reporterName} ·{" "}
                      {formatRelativeDate(rep.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 font-medium text-ink">
                    {rep.targetTitle || `${rep.targetType} (${rep.targetId})`}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">{rep.details}</p>
                </div>

                {rep.status === "open" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep, "dismissed")}
                      className="rounded-full border border-border-warm px-3.5 py-1.5 text-xs font-medium text-ink hover:border-ink"
                    >
                      Dismiss
                    </button>
                    {rep.postId && (
                      <button
                        type="button"
                        onClick={() => handleResolveReport(rep, "resolved", true)}
                        className="rounded-full bg-amber-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-amber-800"
                      >
                        Flag Plagiarism
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep, "resolved")}
                      className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Posts Moderation */}
      {tab === "posts" && (
        <div className="mt-6 space-y-3">
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border-warm bg-paper-elevated p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full bg-paper-muted px-2.5 py-0.5 uppercase text-ink-muted">
                    {post.type}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 capitalize ${
                      post.status === "published"
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-red-50 text-red-800"
                    }`}
                  >
                    {post.status}
                  </span>
                  {post.plagiarismFlag && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-900">
                      <AlertTriangle className="h-3 w-3" /> Plagiarism flagged
                    </span>
                  )}
                </div>
                <h2 className="mt-1.5 font-serif text-lg font-medium text-ink">
                  {post.title}
                </h2>
                <p className="text-xs text-ink-muted">
                  by {post.authorName} · {post.qualityReadCount} quality reads
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/p/${post.slug}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border-warm px-3 py-1.5 text-xs hover:border-ink"
                >
                  <Eye className="h-3.5 w-3.5" /> View
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePostField(post, { featured: !post.featured })
                  }
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                    post.featured
                      ? "border-accent bg-accent text-white"
                      : "border-border-warm text-ink"
                  }`}
                >
                  {post.featured ? "Featured" : "Feature"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePostField(post, {
                      plagiarismFlag: !post.plagiarismFlag,
                    })
                  }
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                    post.plagiarismFlag
                      ? "border-amber-600 bg-amber-600 text-white"
                      : "border-border-warm text-ink"
                  }`}
                >
                  {post.plagiarismFlag ? "Clear Plagiarism" : "Flag Plagiarism"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePostField(post, {
                      status: post.status === "hidden" ? "published" : "hidden",
                    })
                  }
                  className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  {post.status === "hidden" ? "Restore" : "Hide"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Users Management */}
      {tab === "users" && (
        <div className="mt-6 space-y-3">
          {users.map((u) => (
            <div
              key={u.uid}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border-warm bg-paper-elevated p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/u/${u.username}`}
                    className="font-medium text-ink hover:text-accent"
                  >
                    {u.displayName}
                  </Link>
                  <ProfessionBadge profession={u.profession} />
                  {u.isVerified && (
                    <BadgeCheck className="h-4 w-4 text-accent" />
                  )}
                  {u.isSuspended && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-800">
                      Suspended
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  @{u.username} · {u.email} · {u.totalQualityReads} quality reads
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Role for ${u.displayName}`}
                  value={u.role}
                  onChange={(e) =>
                    handleUpdateUser(u, { role: e.target.value as UserRole })
                  }
                  className="rounded-full border border-border-warm bg-paper px-3 py-1.5 text-xs text-ink"
                >
                  <option value="reader">reader</option>
                  <option value="writer">writer</option>
                  <option value="admin">admin</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateUser(u, { isVerified: !u.isVerified })
                  }
                  className="rounded-full border border-border-warm px-3 py-1.5 text-xs text-ink hover:border-accent"
                >
                  {u.isVerified ? "Unverify" : "Verify"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateUser(u, { isSuspended: !u.isSuspended })
                  }
                  className="rounded-full border border-red-200 px-3 py-1.5 text-xs text-red-700 hover:bg-red-50"
                >
                  {u.isSuspended ? "Unsuspend" : "Suspend"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Revenue Share & Feature Flags */}
      {tab === "settings" && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-6 grid gap-8 lg:grid-cols-12"
        >
          <section className="space-y-4 rounded-2xl border border-border-warm bg-paper-elevated p-6 lg:col-span-6">
            <h2 className="font-serif text-xl font-medium text-ink">
              Creator Revenue Share Split
            </h2>
            <p className="text-xs text-ink-muted">
              Controls how net ad-pool earnings are divided between the Creator
              Pool and Akshar operations.
            </p>

            {settingsError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {settingsError}
              </div>
            )}
            {saveMessage && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                <span>{saveMessage}</span>
              </div>
            )}

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Creator Pool: {settings.creatorPoolPercent}%</span>
                <span>Platform Share: {settings.platformSharePercent}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={95}
                value={settings.creatorPoolPercent}
                onChange={(e) => {
                  const creator = Number(e.target.value);
                  setSettings((prev) => ({
                    ...prev,
                    creatorPoolPercent: creator,
                    platformSharePercent: 100 - creator,
                  }));
                }}
                aria-label="Creator pool percentage"
                className="mt-2 w-full accent-[#B44C2E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="rpm-inr"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Est. RPM (INR / 1k reads)
                </label>
                <input
                  id="rpm-inr"
                  type="number"
                  min={10}
                  max={2000}
                  value={settings.estimatedRpmInr}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      estimatedRpmInr: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="min-payout"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Min Payout (INR)
                </label>
                <input
                  id="min-payout"
                  type="number"
                  min={100}
                  max={10000}
                  value={settings.minPayoutInr}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      minPayoutInr: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-full bg-accent px-6 py-2.5 text-xs font-medium text-white hover:bg-accent-hover"
            >
              Save Settings
            </button>
          </section>

          <section className="space-y-3 rounded-2xl border border-border-warm bg-paper-elevated p-6 lg:col-span-6">
            <h2 className="font-serif text-xl font-medium text-ink">
              Feature Flags
            </h2>
            {(
              [
                ["adsEnabled", "In-feed & article-end AdSlots"],
                ["tipsEnabled", "Razorpay reader tips"],
                ["registrationOpen", "Open new writer signups"],
                ["scheduledPublishing", "Scheduled publishing queue"],
                ["audioUploadsEnabled", "Audio narration & music uploads"],
                ["shareCardsEnabled", "Quote card PNG export"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-border-warm bg-paper px-4 py-3 text-sm"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={settings.featureFlags[key]}
                  onChange={() => toggleFlag(key)}
                  className="h-4 w-4 accent-[#B44C2E]"
                />
              </label>
            ))}
          </section>
        </form>
      )}
    </div>
  );
}
