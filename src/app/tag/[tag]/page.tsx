"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { listPublishedPosts } from "@/lib/data/store";
import { PostCard } from "@/components/feed/PostCard";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Post } from "@/types/domain";

export default function TagPage() {
  const params = useParams<{ tag: string }>();
  const tag = decodeURIComponent(params?.tag ?? "");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listPublishedPosts({ tag, sort: "new" }).then((rows) => {
      setPosts(rows);
      setLoading(false);
    });
  }, [tag]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-xs text-ink-muted hover:text-ink">
        ← Back to feed
      </Link>
      <div className="mt-3 mb-8 border-b border-border-warm pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          Tagged Archive
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-ink">
          #{tag}
        </h1>
      </div>

      {loading ? (
        <FeedSkeleton />
      ) : posts.length === 0 ? (
        <EmptyState
          title={`No posts tagged #${tag}`}
          description="Explore other tags or start a new piece with this tag."
          actionHref="/studio/new"
          actionLabel="Write a work"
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
