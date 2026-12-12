"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  BadgeCheck,
  Bookmark,
  BookOpen,
  Heart,
  PenLine,
  UserPlus,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ProfessionBadge } from "@/components/ui/ProfessionBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import {
  getFollowingIds,
  getUserByUsername,
  listPostsByAuthor,
  listUserCollections,
  toggleFollow,
} from "@/lib/data/store";
import { TipModal } from "@/components/monetisation/TipModal";
import { PostCard } from "@/components/feed/PostCard";
import type { Post, ReadingCollection, UserProfile } from "@/types/domain";

export default function WriterProfilePage() {
  const params = useParams<{ username: string }>();
  const username = params?.username ?? "";
  const { profile: currentUser } = useAuth();

  const [writer, setWriter] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [collections, setCollections] = useState<ReadingCollection[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [tab, setTab] = useState<"posts" | "collections">("posts");
  const [loading, setLoading] = useState(true);
  const [showTip, setShowTip] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const u = await getUserByUsername(username);
      if (!active) return;
      setWriter(u);
      if (u) {
        const isSelf = currentUser?.uid === u.uid;
        const [authorPosts, cols, following] = await Promise.all([
          listPostsByAuthor(u.uid, isSelf),
          listUserCollections(u.uid),
          currentUser ? getFollowingIds(currentUser.uid) : Promise.resolve([]),
        ]);
        if (!active) return;
        setPosts(authorPosts);
        setCollections(isSelf ? cols : cols.filter((c) => c.isPublic));
        setIsFollowing(following.includes(u.uid));
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [username, currentUser]);

  const handleFollow = async () => {
    if (!currentUser || !writer) return;
    const next = await toggleFollow(currentUser.uid, writer.uid);
    setIsFollowing(next);
    setWriter((prev) =>
      prev
        ? {
            ...prev,
            followerCount: Math.max(0, prev.followerCount + (next ? 1 : -1)),
          }
        : prev
    );
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <FeedSkeleton />
      </div>
    );
  }

  if (!writer) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Writer not found"
          description="This pen name may have moved or does not exist yet."
          actionHref="/"
          actionLabel="Return to feed"
        />
      </div>
    );
  }

  const isOwnProfile = currentUser?.uid === writer.uid;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <section className="rounded-2xl border border-border-warm bg-paper-elevated p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4 sm:gap-5">
            <UserAvatar
              name={writer.displayName}
              photoURL={writer.photoURL}
              size="lg"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                  {writer.displayName}
                </h1>
                {writer.isVerified && (
                  <BadgeCheck
                    className="h-5 w-5 text-accent"
                    aria-label="Verified writer"
                  />
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <span className="text-sm text-ink-muted">
                  @{writer.username}
                </span>
                <ProfessionBadge
                  profession={writer.profession}
                  custom={writer.professionCustom}
                  size="md"
                />
              </div>
              {writer.bio && (
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
                  {writer.bio}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-5 text-xs text-ink-muted">
                <span>
                  <strong className="text-ink">{writer.followerCount}</strong>{" "}
                  followers
                </span>
                <span>
                  <strong className="text-ink">{writer.followingCount}</strong>{" "}
                  following
                </span>
                <span>
                  <strong className="text-ink">{posts.length}</strong> works
                </span>
                <span>
                  <strong className="text-ink">
                    {writer.totalQualityReads.toLocaleString()}
                  </strong>{" "}
                  quality reads
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {isOwnProfile ? (
              <>
                <Link
                  href="/settings/profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-warm px-4 py-2 text-xs font-medium text-ink transition hover:border-ink"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  <span>Edit profile</span>
                </Link>
                <Link
                  href="/studio/new"
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
                >
                  <span>New work</span>
                </Link>
              </>
            ) : (
              <>
                {currentUser ? (
                  <button
                    type="button"
                    onClick={handleFollow}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                      isFollowing
                        ? "border border-border-warm bg-paper text-ink hover:border-ink"
                        : "bg-ink text-white hover:bg-ink/90"
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Follow</span>
                      </>
                    )}
                  </button>
                ) : (
                  <Link
                    href="/auth"
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Follow</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setShowTip(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-xs font-medium text-accent transition hover:bg-accent hover:text-white"
                >
                  <Heart className="h-3.5 w-3.5" />
                  <span>Tip writer</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="mt-8 flex gap-6 border-b border-border-warm">
        <button
          type="button"
          onClick={() => setTab("posts")}
          className={`flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition ${
            tab === "posts"
              ? "border-accent text-ink"
              : "border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Works ({posts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("collections")}
          className={`flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition ${
            tab === "collections"
              ? "border-accent text-ink"
              : "border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          <Bookmark className="h-4 w-4" />
          <span>Collections ({collections.length})</span>
        </button>
      </div>

      <div className="mt-6">
        {tab === "posts" ? (
          posts.length === 0 ? (
            <EmptyState
              title="No works published yet"
              description={
                isOwnProfile
                  ? "Your desk is ready. Start your first blog, quote, thought, or Sahitya story."
                  : `${writer.displayName} hasn't published a public piece yet.`
              }
              actionHref={isOwnProfile ? "/studio/new" : "/"}
              actionLabel={isOwnProfile ? "Start writing" : "Explore feed"}
            />
          ) : (
            <div className="space-y-5">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  showStatusBadge={isOwnProfile}
                />
              ))}
            </div>
          )
        ) : collections.length === 0 ? (
          <EmptyState
            title="No public reading collections"
            description="Saved literary shelves appear here."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {collections.map((c) => (
              <Link
                key={c.id}
                href={`/collections?id=${c.id}`}
                className="rounded-xl border border-border-warm bg-paper-elevated p-5 transition hover:border-accent"
              >
                <h3 className="font-serif text-lg font-medium text-ink">
                  {c.name}
                </h3>
                {c.description && (
                  <p className="mt-1 text-xs text-ink-muted">{c.description}</p>
                )}
                <p className="mt-3 text-xs font-medium text-accent">
                  {c.postIds.length} saved works
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {showTip && (
        <TipModal
          authorId={writer.uid}
          authorName={writer.displayName}
          onClose={() => setShowTip(false)}
        />
      )}
    </div>
  );
}
