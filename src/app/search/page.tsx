"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search as SearchIcon } from "lucide-react";
import { listPublishedPosts } from "@/lib/data/store";
import { PostCard } from "@/components/feed/PostCard";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Post } from "@/types/domain";

export default function SearchPage() {
  const [queryText, setQueryText] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listPublishedPosts({ sort: "trending", limitCount: 100 }).then((rows) => {
      setPosts(rows);
      setLoading(false);
    });
  }, []);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        (p.quoteText && p.quoteText.toLowerCase().includes(q)) ||
        p.authorName.toLowerCase().includes(q) ||
        p.authorProfession.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [posts, queryText]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-medium text-ink">
        Search Akshar
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        Find stories, couplets, essays, tags, or writers (English &amp; हिन्दी).
      </p>

      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border-warm bg-paper-elevated px-4 py-3 focus-within:border-accent">
        <SearchIcon className="h-5 w-5 text-ink-muted" />
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search by title, Hindi/English words, #tag, author, or profession (e.g. Doctor)…"
          aria-label="Search literary works"
          className="w-full bg-transparent text-sm text-ink focus:outline-none"
        />
      </div>

      <div className="mt-8 space-y-5">
        {loading ? (
          <FeedSkeleton />
        ) : results.length === 0 ? (
          <EmptyState
            title="No matching works found"
            description="Try a different keyword, tag, or writer name."
          />
        ) : (
          results.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
