"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CATEGORIES } from "@/config/brand";
import { listPublishedPosts } from "@/lib/data/store";
import { PostCard } from "@/components/feed/PostCard";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Post } from "@/types/domain";

export default function CategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const category = CATEGORIES.find((c) => c.slug === slug);

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listPublishedPosts({ category: slug, sort: "new" }).then((rows) => {
      setPosts(rows);
      setLoading(false);
    });
  }, [slug]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/explore" className="text-xs text-ink-muted hover:text-ink">
        ← All categories
      </Link>
      <div className="mt-3 mb-8 border-b border-border-warm pb-5">
        <p className="font-serif text-lg text-accent">
          {category?.hindiLabel || "संग्रह"}
        </p>
        <h1 className="font-serif text-3xl font-medium text-ink sm:text-4xl">
          {category?.label || slug}
        </h1>
      </div>

      {loading ? (
        <FeedSkeleton />
      ) : posts.length === 0 ? (
        <EmptyState
          title="No works in this category yet"
          description="Write the opening piece for this literary shelf."
          actionHref="/studio/new"
          actionLabel="Write in this category"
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
