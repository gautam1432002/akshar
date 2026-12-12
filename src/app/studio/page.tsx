"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Edit3, Eye, Feather, IndianRupee, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { deletePost, listPostsByAuthor } from "@/lib/data/store";
import { formatRelativeDate } from "@/lib/utils/text";
import type { Post } from "@/types/domain";

export default function StudioDeskPage() {
  const { profile, loading: authLoading } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "draft" | "scheduled" | "published">("all");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const rows = await listPostsByAuthor(profile.uid, true);
      if (active) {
        setPosts(rows);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [profile]);

  const handleDelete = async (postId: string) => {
    await deletePost(postId);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <FeedSkeleton />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Sign in to access your Writer's Desk"
          description="Manage drafts, scheduled releases, serial chapters, and published works."
          actionHref="/auth"
          actionLabel="Sign in"
        />
      </div>
    );
  }

  const filtered = posts.filter((p) =>
    filter === "all" ? true : p.status === filter
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-warm pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            Writer&apos;s Desk
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink">
            Your Manuscript Archive
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/studio/earnings"
            className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-paper-elevated px-4 py-2 text-xs font-medium text-ink hover:border-ink"
          >
            <IndianRupee className="h-3.5 w-3.5 text-accent" />
            <span>Earnings</span>
          </Link>
          <Link
            href="/studio/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-medium text-white hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Work</span>
          </Link>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(["all", "draft", "scheduled", "published"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition ${
              filter === tab
                ? "bg-ink text-white"
                : "border border-border-warm bg-paper-elevated text-ink-muted hover:text-ink"
            }`}
          >
            {tab} (
            {tab === "all"
              ? posts.length
              : posts.filter((p) => p.status === tab).length}
            )
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {filtered.length === 0 ? (
          <EmptyState
            title="No manuscripts in this shelf"
            description="Open the distraction-free studio to compose a blog, quote, thought, or serial Sahitya story."
            actionHref="/studio/new"
            actionLabel="Start writing"
            icon={<Feather className="h-5 w-5" />}
          />
        ) : (
          filtered.map((post) => (
            <div
              key={post.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border-warm bg-paper-elevated p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-paper-muted px-2.5 py-0.5 text-[11px] font-medium uppercase text-ink-muted">
                    {post.type}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                      post.status === "published"
                        ? "bg-emerald-50 text-emerald-800"
                        : post.status === "scheduled"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-stone-100 text-stone-700"
                    }`}
                  >
                    {post.status}
                  </span>
                  {post.scheduledAt && post.status === "scheduled" && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-800">
                      <Calendar className="h-3 w-3" />
                      {new Date(post.scheduledAt).toLocaleString()}
                    </span>
                  )}
                </div>

                <h2 className="mt-2 font-serif text-xl font-medium text-ink">
                  {post.title}
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  {post.wordCount} words · {post.readingTimeMinutes} min read ·
                  Updated {formatRelativeDate(post.updatedAt)} ·{" "}
                  {post.qualityReadCount} quality reads
                </p>
              </div>

              <div className="flex items-center gap-2">
                {post.status === "published" && (
                  <Link
                    href={`/p/${post.slug}`}
                    className="inline-flex items-center gap-1 rounded-full border border-border-warm px-3 py-1.5 text-xs font-medium text-ink hover:border-ink"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Read</span>
                  </Link>
                )}
                <Link
                  href={`/studio/edit/${post.id}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border-warm px-3 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(post.id)}
                  aria-label={`Delete ${post.title}`}
                  className="rounded-full p-2 text-ink-muted hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
