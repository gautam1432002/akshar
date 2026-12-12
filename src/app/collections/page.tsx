"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Plus } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  createCollection,
  listPublishedPosts,
  listUserCollections,
} from "@/lib/data/store";
import { PostCard } from "@/components/feed/PostCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import type { Post, ReadingCollection } from "@/types/domain";

export default function CollectionsPage() {
  const { profile, loading: authLoading } = useAuth();
  const [collections, setCollections] = useState<ReadingCollection[]>([]);
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile) {
        setLoading(false);
        return;
      }
      const [cols, posts] = await Promise.all([
        listUserCollections(profile.uid),
        listPublishedPosts({ limitCount: 100 }),
      ]);
      if (!active) return;
      setCollections(cols);
      setAllPosts(posts);
      if (cols.length > 0) setSelectedId(cols[0].id);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [profile]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newName.trim()) return;
    const now = new Date().toISOString();
    const created = await createCollection({
      id: `col_${Date.now().toString(36)}`,
      userId: profile.uid,
      name: newName.trim(),
      postIds: [],
      isPublic: true,
      createdAt: now,
      updatedAt: now,
    });
    setCollections((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewName("");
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
          title="Sign in to view your saved collections"
          description="Build custom shelves of Sahitya stories, quotes, and essays to revisit anytime."
          actionHref="/auth"
          actionLabel="Sign in"
        />
      </div>
    );
  }

  const activeCollection = collections.find((c) => c.id === selectedId);
  const savedPosts = activeCollection
    ? allPosts.filter((p) => activeCollection.postIds.includes(p.id))
    : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border-warm pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            Personal Library
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink">
            Saved Reading Collections
          </h1>
        </div>

        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New shelf name…"
            className="rounded-full border border-border-warm bg-paper-elevated px-4 py-2 text-xs text-ink"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create shelf</span>
          </button>
        </form>
      </div>

      {collections.length === 0 ? (
        <EmptyState
          title="No collections created yet"
          description="Save any quote, story, or essay while reading, or create your first shelf above."
          actionHref="/"
          actionLabel="Browse feed"
          icon={<Bookmark className="h-5 w-5" />}
        />
      ) : (
        <div className="grid gap-8 md:grid-cols-12">
          <div className="space-y-2 md:col-span-4">
            {collections.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => setSelectedId(col.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selectedId === col.id
                    ? "border-accent bg-paper-elevated shadow-xs"
                    : "border-border-warm bg-paper/60 hover:border-ink-muted/40"
                }`}
              >
                <p className="font-serif text-lg font-medium text-ink">
                  {col.name}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {col.postIds.length} saved works ·{" "}
                  {col.isPublic ? "Public" : "Private"}
                </p>
              </button>
            ))}
          </div>

          <div className="space-y-5 md:col-span-8">
            {savedPosts.length === 0 ? (
              <EmptyState
                title="This shelf is empty"
                description="Click Save on any story, quote, or essay to add it here."
                actionHref="/"
                actionLabel="Explore works"
              />
            ) : (
              savedPosts.map((post) => <PostCard key={post.id} post={post} />)
            )}
          </div>
        </div>
      )}
    </div>
  );
}
