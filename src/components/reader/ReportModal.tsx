"use client";

import React, { useState } from "react";
import { CheckCircle2, Flag, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { createReport } from "@/lib/data/store";
import { reportSchema } from "@/lib/validation/schemas";
import type { ReportReason } from "@/types/domain";

interface ReportModalProps {
  targetType: "post" | "comment" | "user";
  targetId: string;
  postId?: string;
  targetTitle?: string;
  onClose: () => void;
}

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "plagiarism", label: "Plagiarism / Uncredited copy" },
  { value: "spam", label: "Spam or promotional abuse" },
  { value: "hate_speech", label: "Hate speech or discrimination" },
  { value: "harassment", label: "Harassment or personal attack" },
  { value: "misinformation", label: "Harmful misinformation" },
  { value: "other", label: "Other guideline violation" },
];

export function ReportModal({
  targetType,
  targetId,
  postId,
  targetTitle,
  onClose,
}: ReportModalProps) {
  const { profile } = useAuth();
  const [reason, setReason] = useState<ReportReason>("plagiarism");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setError("Please sign in to submit a report.");
      return;
    }

    const parsed = reportSchema.safeParse({
      targetType,
      targetId,
      postId,
      reason,
      details,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please provide details.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const now = new Date().toISOString();
      await createReport({
        id: `rep_${Date.now().toString(36)}`,
        targetType,
        targetId,
        postId,
        targetTitle,
        reportedBy: profile.uid,
        reporterName: profile.displayName,
        reason,
        details: parsed.data.details,
        status: "open",
        createdAt: now,
        updatedAt: now,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Report content"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border-warm bg-paper-elevated p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded-full p-1.5 text-ink-muted hover:bg-paper-muted"
        >
          <X className="h-4 w-4" />
        </button>

        {done ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
            <h2 className="mt-3 font-serif text-xl font-medium text-ink">
              Report submitted
            </h2>
            <p className="mt-2 text-xs text-ink-muted">
              Thank you for keeping Akshar safe and original. Our editorial
              stewards will review this shortly.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-full bg-ink px-5 py-2 text-xs font-medium text-white"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 text-red-700">
              <Flag className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Safety &amp; Plagiarism Report
              </span>
            </div>
            <h2 className="font-serif text-xl font-medium text-ink">
              Report this {targetType}
            </h2>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="rep-reason"
                className="block text-xs font-medium text-ink-muted"
              >
                Reason
              </label>
              <select
                id="rep-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
                className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-xs text-ink"
              >
                {REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rep-details"
                className="block text-xs font-medium text-ink-muted"
              >
                Details (include original source URL if reporting plagiarism)
              </label>
              <textarea
                id="rep-details"
                rows={3}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Explain what needs attention…"
                className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-xs text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-red-700 py-2.5 text-xs font-medium text-white transition hover:bg-red-800 disabled:opacity-60"
            >
              {busy ? "Submitting…" : "Submit report"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
