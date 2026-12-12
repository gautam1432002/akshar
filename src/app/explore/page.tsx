"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/config/brand";
import { listPublishedPosts } from "@/lib/data/store";
import { PostCard } from "@/components/feed/PostCard";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Post } from "@/types/domain";

export default function ExplorePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listPublishedPosts({ sort: "trending", limitCount: 30 }).then((rows) => {
      setPosts(rows);
      setLoading(false);
    });
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Curated Shelves
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-ink sm:text-4xl">
          Explore Categories &amp; Literary Traditions
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat.slug}
            href={`/category/${cat.slug}`}
            className="rounded-2xl border border-border-warm bg-paper-elevated p-5 transition hover:border-accent"
          >
            <p className="font-serif text-lg text-accent">{cat.hindiLabel}</p>
            <h2 className="mt-1 font-medium text-ink">{cat.label}</h2>
            <p className="mt-2 text-xs text-ink-muted">
              Browse works →
            </p>
          </Link>
        ))}
      </div>

      <h2 className="mt-12 mb-5 font-serif text-2xl font-medium text-ink">
        Editorially Resonant Works
      </h2>

      {loading ? (
        <FeedSkeleton />
      ) : posts.length === 0 ? (
        <EmptyState
          title="Nothing published yet"
          description="Be the first writer to publish in this shelf."
          actionHref="/studio/new"
          actionLabel="Write now"
        />
      ) : (
        <div className="space-y-5">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
