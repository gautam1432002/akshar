"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Flame, Sparkles, Users } from "lucide-react";
import { BRAND, CATEGORIES } from "@/config/brand";
import { DEMO_USERS } from "@/lib/data/demo-seed";
import { useAuth } from "@/components/auth/AuthProvider";
import { PostCard } from "@/components/feed/PostCard";
import { AdSlot } from "@/components/ads/AdSlot";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ProfessionBadge } from "@/components/ui/ProfessionBadge";
import { InkAtmosphereCanvas } from "@/components/visuals/InkAtmosphereCanvas";
import { AksharNibEmblem } from "@/components/visuals/LiteraryOrnaments";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";
import {
  getFollowingIds,
  getPlatformSettings,
  listPublishedPosts,
} from "@/lib/data/store";
import type { Post, PostLanguage, PostType } from "@/types/domain";

export function HomeFeed() {
  const { profile } = useAuth();
  const [feedTab, setFeedTab] = useState<"trending" | "new" | "following">(
    "trending"
  );
  const [typeFilter, setTypeFilter] = useState<PostType | "all">("all");
  const [langFilter, setLangFilter] = useState<PostLanguage | "all">("all");
  const [posts, setPosts] = useState<Post[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const heroRef = useRef<HTMLElement | null>(null);
  const sidebarRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      if (heroRef.current) {
        gsap.from(heroRef.current.querySelectorAll("[data-hero-stagger]"), {
          y: 18,
          opacity: 0,
          duration: 0.72,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }
      if (sidebarRef.current) {
        gsap.from(sidebarRef.current.querySelectorAll("[data-sidebar-card]"), {
          y: 16,
          opacity: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: sidebarRef.current,
            start: "top 88%",
            once: true,
          },
        });
      }
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [rows, settings, fIds] = await Promise.all([
        listPublishedPosts({
          sort: feedTab === "new" ? "new" : "trending",
          limitCount: 60,
        }),
        getPlatformSettings(),
        profile ? getFollowingIds(profile.uid) : Promise.resolve([]),
      ]);
      if (!active) return;
      setPosts(rows);
      setAdsEnabled(settings.featureFlags.adsEnabled);
      setFollowingIds(fIds);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [feedTab, profile]);

  const visiblePosts = useMemo(() => {
    return posts.filter((p) => {
      if (feedTab === "following" && !followingIds.includes(p.authorId)) {
        return false;
      }
      if (typeFilter !== "all" && p.type !== typeFilter) return false;
      if (langFilter !== "all" && p.language !== langFilter) return false;
      return true;
    });
  }, [posts, feedTab, followingIds, typeFilter, langFilter]);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((p) =>
      p.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1))
    );
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [posts]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Calm Literary Intro with WebGL GLSL Shader Atmosphere */}
      <section
        ref={heroRef}
        className="relative mb-10 overflow-hidden rounded-3xl border border-border-warm bg-paper-elevated px-6 py-8 shadow-xs sm:px-10 sm:py-11"
      >
        <InkAtmosphereCanvas
          className="absolute inset-0 h-full w-full opacity-90"
          variant="warm"
          intensity={1}
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div
              data-hero-stagger
              className="inline-flex items-center gap-2 rounded-full border border-border-warm/80 bg-paper-elevated/80 px-3 py-1 backdrop-blur-xs"
            >
              <AksharNibEmblem className="h-4 w-4 text-ink" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                {BRAND.name} · {BRAND.hindiName}
              </p>
            </div>
            <h1
              data-hero-stagger
              className="mt-3 font-serif text-3xl font-medium leading-tight text-ink sm:text-4xl"
            >
              Blogs, Shayari, Thoughts &amp; Sahitya stories—written for human
              attention.
            </h1>
            <p
              data-hero-stagger
              className="mt-3 text-sm leading-relaxed text-ink-muted"
            >
              Read in English or हिन्दी, export quote cards in one tap, and
              support writers directly through tips and quality-read revenue
              sharing.
            </p>
          </div>

          <div data-hero-stagger className="flex flex-wrap gap-3">
            <Link
              href="/studio/new"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-accent-hover"
            >
              <span>Start writing</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-full border border-border-warm bg-paper/90 px-5 py-2.5 text-sm font-medium text-ink backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-ink"
            >
              <BookOpen className="h-4 w-4 text-accent" />
              <span>Browse library</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Main Feed Column */}
        <div className="lg:col-span-8">
          {/* Feed Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-warm pb-3">
            <div className="flex items-center gap-2" role="tablist" aria-label="Feed view">
              <button
                type="button"
                role="tab"
                aria-selected={feedTab === "trending"}
                onClick={() => setFeedTab("trending")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  feedTab === "trending"
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:bg-paper-muted hover:text-ink"
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Trending</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={feedTab === "new"}
                onClick={() => setFeedTab("new")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  feedTab === "new"
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:bg-paper-muted hover:text-ink"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>New</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={feedTab === "following"}
                onClick={() => setFeedTab("following")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  feedTab === "following"
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:bg-paper-muted hover:text-ink"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Following</span>
              </button>
            </div>

            <select
              aria-label="Filter by language"
              value={langFilter}
              onChange={(e) =>
                setLangFilter(e.target.value as PostLanguage | "all")
              }
              className="rounded-full border border-border-warm bg-paper-elevated px-3 py-1.5 text-xs text-ink"
            >
              <option value="all">All languages</option>
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="bilingual">Bilingual</option>
            </select>
          </div>

          {/* Type Filter Pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "All Works" },
                { id: "blog", label: "Blogs & Essays" },
                { id: "story", label: "Sahitya Stories" },
                { id: "quote", label: "Quotes" },
                { id: "thought", label: "Thoughts" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTypeFilter(item.id)}
                className={`rounded-full px-3.5 py-1 text-xs transition ${
                  typeFilter === item.id
                    ? "border border-accent bg-accent/10 font-medium text-accent"
                    : "border border-border-warm bg-paper-elevated text-ink-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Feed List with Native AdSlot injected after every 5th post */}
          <div className="mt-6 space-y-5">
            {loading ? (
              <FeedSkeleton />
            ) : feedTab === "following" && !profile ? (
              <EmptyState
                title="Sign in to see your Following feed"
                description="Follow writers you admire to curate a quiet reading room of their latest chapters and essays."
                actionHref="/auth"
                actionLabel="Sign in"
              />
            ) : visiblePosts.length === 0 ? (
              <EmptyState
                title="No works match this filter yet"
                description={
                  feedTab === "following"
                    ? "Follow a few writers from Trending or Explore to populate your Following stream."
                    : "Try clearing a filter or write the very first piece in this style."
                }
                actionHref="/studio/new"
                actionLabel="Write something"
              />
            ) : (
              visiblePosts.map((post, idx) => (
                <React.Fragment key={post.id}>
                  <PostCard post={post} />
                  {(idx + 1) % 5 === 0 && (
                    <AdSlot placement="feed" enabled={adsEnabled} />
                  )}
                </React.Fragment>
              ))
            )}
          </div>
        </div>

        {/* Right Literary Sidebar */}
        <aside ref={sidebarRef} className="space-y-6 lg:col-span-4">
          <section
            data-sidebar-card
            className="rounded-2xl border border-border-warm bg-paper-elevated p-5"
          >
            <h2 className="text-xs font-semibold uppercase tracking-widest text-accent">
              Shelves &amp; Categories
            </h2>
            <div className="mt-3 space-y-1.5">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-paper-muted"
                >
                  <span>{cat.label}</span>
                  <span className="font-serif text-xs text-ink-muted">
                    {cat.hindiLabel}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section
            data-sidebar-card
            className="rounded-2xl border border-border-warm bg-paper-elevated p-5"
          >
            <h2 className="text-xs font-semibold uppercase tracking-widest text-accent">
              Writers to Follow
            </h2>
            <div className="mt-3 space-y-3.5">
              {DEMO_USERS.filter((u) => u.role === "writer").map((w) => (
                <Link
                  key={w.uid}
                  href={`/u/${w.username}`}
                  className="flex items-center justify-between gap-3 rounded-xl p-1.5 transition hover:bg-paper-muted/70"
                >
                  <div className="flex items-center gap-2.5">
                    <UserAvatar name={w.displayName} photoURL={w.photoURL} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {w.displayName}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        @{w.username} · {w.followerCount} followers
                      </p>
                    </div>
                  </div>
                  <ProfessionBadge profession={w.profession} />
                </Link>
              ))}
            </div>
          </section>

          {popularTags.length > 0 && (
            <section
              data-sidebar-card
              className="rounded-2xl border border-border-warm bg-paper-elevated p-5"
            >
              <h2 className="text-xs font-semibold uppercase tracking-widest text-accent">
                Resonant Tags
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {popularTags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/tag/${encodeURIComponent(tag)}`}
                    className="rounded-full border border-border-warm bg-paper px-3 py-1 text-xs text-ink-muted transition hover:border-accent hover:text-accent"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
