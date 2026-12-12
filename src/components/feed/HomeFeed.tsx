"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Feather,
  Flame,
  Headphones,
  LayoutGrid,
  Rows3,
  Sparkles,
  Users,
} from "lucide-react";
import { BRAND, CATEGORIES, POST_TYPE_THEMES } from "@/config/brand";
import { DEMO_POSTS, DEMO_USERS } from "@/lib/data/demo-seed";
import { useAuth } from "@/components/auth/AuthProvider";
import { PostCard } from "@/components/feed/PostCard";
import { AdSlot } from "@/components/ads/AdSlot";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ProfessionBadge } from "@/components/ui/ProfessionBadge";
import { InkAtmosphereCanvas } from "@/components/visuals/InkAtmosphereCanvas";
import {
  CornerFlourish,
  LiteraryDivider,
} from "@/components/visuals/LiteraryOrnaments";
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
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [langFilter, setLangFilter] = useState<PostLanguage | "all">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [posts, setPosts] = useState<Post[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [quoteIdx, setQuoteIdx] = useState(0);

  const heroRef = useRef<HTMLElement | null>(null);
  const leadTiltRef = useRef<HTMLDivElement | null>(null);
  const writersStripRef = useRef<HTMLElement | null>(null);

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

  const allSource = posts.length > 0 ? posts : DEMO_POSTS;

  const leadStory = useMemo(() => {
    return (
      allSource.find((p) => (p.type === "story" || p.type === "blog") && p.featured) ??
      allSource.find((p) => p.type === "story" || p.type === "blog") ??
      allSource[0]
    );
  }, [allSource]);

  const quotePool = useMemo(() => {
    const q = allSource.filter((p) => p.type === "quote" || p.type === "thought");
    return q.length > 0 ? q : allSource.slice(0, 3);
  }, [allSource]);

  const activeQuote = quotePool[quoteIdx % Math.max(quotePool.length, 1)];

  useEffect(() => {
    if (quotePool.length <= 1) return;
    const id = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % quotePool.length);
    }, 6000);
    return () => clearInterval(id);
  }, [quotePool.length]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      if (heroRef.current) {
        gsap.from(heroRef.current.querySelectorAll("[data-hero-stagger]"), {
          y: 26,
          opacity: 0,
          duration: 0.85,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }
      if (writersStripRef.current) {
        gsap.from(writersStripRef.current.querySelectorAll("[data-writer-pill]"), {
          y: 18,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: writersStripRef.current,
            start: "top 90%",
            once: true,
          },
        });
      }
    });
    return () => ctx.revert();
  }, []);

  const handleLeadTilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || !leadTiltRef.current) return;
    const rect = leadTiltRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    const { gsap } = getGsap();
    gsap.to(leadTiltRef.current, {
      rotateY: px * 8,
      rotateX: -py * 8,
      transformPerspective: 1000,
      duration: 0.45,
      ease: "power2.out",
    });
  };

  const handleLeadTiltReset = () => {
    if (prefersReducedMotion() || !leadTiltRef.current) return;
    const { gsap } = getGsap();
    gsap.to(leadTiltRef.current, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.65,
      ease: "elastic.out(1, 0.55)",
    });
  };

  const visiblePosts = useMemo(() => {
    return posts.filter((p) => {
      if (feedTab === "following" && !followingIds.includes(p.authorId)) {
        return false;
      }
      if (typeFilter !== "all" && p.type !== typeFilter) return false;
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (langFilter !== "all" && p.language !== langFilter) return false;
      return true;
    });
  }, [posts, feedTab, followingIds, typeFilter, categoryFilter, langFilter]);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((p) =>
      p.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1))
    );
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [posts]);

  return (
    <div>
      {/* Stage 1: Full-Bleed WebGL Atmospheric Opening + Asymmetric Bento Showcase */}
      <section
        ref={heroRef}
        className="relative -mt-[70px] overflow-hidden pt-[104px] pb-14 sm:pt-[116px] sm:pb-16"
      >
        <InkAtmosphereCanvas
          className="absolute inset-0 h-full w-full"
          variant="warm"
          intensity={1.15}
        />
        {/* Seamless fade from WebGL shader into main parchment paper */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-[#FAF6EE]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          {/* Editorial Headline & Actions */}
          <div className="mx-auto max-w-4xl text-center">
            <div
              data-hero-stagger
              className="akshar-glass mx-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink"
            >
              <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#B44C2E] to-[#D97706]" />
              <span>{BRAND.name} · {BRAND.hindiName}</span>
              <span className="text-ink-muted/60">|</span>
              <span className="text-[#2B4C7E]">Bilingual Literary Sanctuary</span>
            </div>

            <h1
              data-hero-stagger
              className="mt-6 font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-ink sm:text-6xl lg:text-[64px]"
            >
              Where quiet words{" "}
              <span className="akshar-gradient-text italic">
                linger &amp; resonate.
              </span>
            </h1>

            <p
              data-hero-stagger
              className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base"
            >
              A calm, expressive gallery for English &amp; हिन्दी essays,
              shayari art prints, serial Sahitya stories, and voice-narrated
              literature—crafted for human attention.
            </p>

            <div
              data-hero-stagger
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <Link
                href="/studio/new"
                className="akshar-btn-shine inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#B44C2E] via-[#C95C2B] to-[#D97706] px-6 py-3 text-sm font-medium text-white shadow-[0_14px_28px_-12px_rgba(180,76,46,0.75)] transition hover:-translate-y-0.5"
              >
                <Feather className="h-4 w-4" />
                <span>Open Writing Studio</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/explore"
                className="akshar-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium text-ink transition hover:-translate-y-0.5 hover:border-[#2B4C7E]/50"
              >
                <BookOpen className="h-4 w-4 text-[#2B4C7E]" />
                <span>Explore Shelves</span>
              </Link>
            </div>
          </div>

          {/* Asymmetric 3-Card Bento Showcase */}
          <div className="mt-12 grid gap-4 lg:grid-cols-12">
            {/* Lead Editorial Feature Bento (6 cols) */}
            {leadStory && (
              <div
                data-hero-stagger
                ref={leadTiltRef}
                onPointerMove={handleLeadTilt}
                onPointerLeave={handleLeadTiltReset}
                className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-[#161522] via-[#251E2D] to-[#2F211E] p-7 text-[#FAF7F2] shadow-[0_26px_50px_-24px_rgba(20,18,16,0.65)] will-change-transform lg:col-span-6"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#D97706]/20 blur-3xl transition-transform duration-700 group-hover:scale-125"
                />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F5BA6E] backdrop-blur-md">
                    <Sparkles className="h-3 w-3" />
                    Lead Feature
                  </span>
                  <span className="text-[11px] text-stone-300">
                    {leadStory.readingTimeMinutes} min read
                  </span>
                </div>

                <Link href={`/p/${leadStory.slug}`} className="relative z-10 my-5 block">
                  <h2 className="font-serif text-2xl font-medium leading-snug text-white transition group-hover:text-[#F5BA6E] sm:text-3xl">
                    {leadStory.title}
                  </h2>
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-stone-300 sm:text-sm">
                    {leadStory.excerpt}
                  </p>
                </Link>

                <div className="relative z-10 flex items-center justify-between border-t border-white/12 pt-4">
                  <Link
                    href={`/u/${leadStory.authorUsername}`}
                    className="flex items-center gap-2.5"
                  >
                    <UserAvatar
                      name={leadStory.authorName}
                      photoURL={leadStory.authorPhotoURL}
                      size="xs"
                    />
                    <span className="text-xs font-medium text-stone-200">
                      {leadStory.authorName}
                    </span>
                  </Link>
                  <Link
                    href={`/p/${leadStory.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#F5BA6E] transition group-hover:translate-x-0.5"
                  >
                    <span>Read story</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* Quote / Shayari Art Print Bento (3 cols) */}
            {activeQuote && (
              <div
                data-hero-stagger
                className="akshar-card-lift group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl border border-[#e7c7d4] bg-gradient-to-br from-[#FFF7FA] via-[#FDF0F5] to-[#FFF6EA] p-6 text-ink lg:col-span-3"
              >
                <CornerFlourish className="pointer-events-none absolute top-2.5 left-2.5 h-6 w-6 text-[#BE185D] opacity-60" />
                <CornerFlourish className="pointer-events-none absolute right-2.5 bottom-2.5 h-6 w-6 rotate-180 text-[#D97706] opacity-60" />

                <div className="relative z-10 flex items-center justify-between">
                  <span className="rounded-full border border-[#F8C8DC] bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#BE185D]">
                    Verse Print
                  </span>
                  <div className="flex items-center gap-1">
                    {quotePool.slice(0, 3).map((item, i) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setQuoteIdx(i)}
                        aria-label={`Show quote ${i + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          i === quoteIdx % Math.min(quotePool.length, 3)
                            ? "w-4 bg-[#BE185D]"
                            : "w-1.5 bg-[#BE185D]/25"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <Link href={`/p/${activeQuote.slug}`} className="relative z-10 my-4 block">
                  <p className="line-clamp-4 font-serif text-lg leading-relaxed text-[#1E191B] group-hover:text-[#BE185D]">
                    “{activeQuote.quoteText || activeQuote.excerpt}”
                  </p>
                </Link>

                <div className="relative z-10 flex items-center justify-between text-[11px] text-ink-muted">
                  <span className="truncate font-medium">
                    — {activeQuote.authorName}
                  </span>
                  <Link
                    href={`/p/${activeQuote.slug}`}
                    className="font-semibold text-[#BE185D]"
                  >
                    Card →
                  </Link>
                </div>
              </div>
            )}

            {/* Stacked Micro-Bentos: Community Voices + Audio Reading (3 cols) */}
            <div data-hero-stagger className="flex flex-col gap-4 lg:col-span-3">
              <div className="akshar-glass akshar-card-lift flex flex-1 flex-col justify-between rounded-3xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#2B4C7E]">
                    Voices
                  </span>
                  <Link
                    href="/explore"
                    className="text-[11px] font-medium text-ink-muted hover:text-ink"
                  >
                    All →
                  </Link>
                </div>
                <div className="my-2 flex -space-x-2.5">
                  {DEMO_USERS.map((u) => (
                    <Link
                      key={u.uid}
                      href={`/u/${u.username}`}
                      title={u.displayName}
                      className="rounded-full ring-2 ring-[#FAF6EE] transition hover:z-10 hover:scale-110"
                    >
                      <UserAvatar name={u.displayName} photoURL={u.photoURL} size="sm" />
                    </Link>
                  ))}
                </div>
                <p className="text-xs leading-snug text-ink-muted">
                  Poets, doctors, teachers &amp; engineers sharing original Hindi
                  &amp; English works.
                </p>
              </div>

              <div className="akshar-card-lift flex flex-1 flex-col justify-between rounded-3xl border border-[#B4EBE2] bg-gradient-to-br from-[#EFFBF9] to-[#E6F4F1] p-5 text-[#0F766E]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest">
                    <Headphones className="h-3.5 w-3.5" />
                    Voice &amp; Ambience
                  </span>
                  <div className="flex h-4 items-end gap-0.5" aria-hidden="true">
                    <span className="akshar-bar-pulse h-3 w-1 rounded-full bg-[#0F766E]" />
                    <span
                      className="akshar-bar-pulse h-4 w-1 rounded-full bg-[#0F766E]"
                      style={{ animationDelay: "0.25s" }}
                    />
                    <span
                      className="akshar-bar-pulse h-2.5 w-1 rounded-full bg-[#0F766E]"
                      style={{ animationDelay: "0.5s" }}
                    />
                    <span
                      className="akshar-bar-pulse h-3.5 w-1 rounded-full bg-[#0F766E]"
                      style={{ animationDelay: "0.75s" }}
                    />
                  </div>
                </div>
                <p className="mt-2 text-xs font-medium leading-snug text-[#134E4A]">
                  Record poetry recitations in Studio or read with monsoon &amp;
                  tanpura soundscapes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stage 2: Discovery Ribbon + Liquid Glass Toolbar + 2-Col Editorial Bento Feed */}
      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        {/* Category Jewel Ribbon */}
        <div
          aria-label="Category filter ribbon"
          className="akshar-no-scrollbar flex items-center gap-2 overflow-x-auto pb-3"
        >
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition ${
              categoryFilter === "all"
                ? "border-ink bg-ink text-[#FAF6EE] shadow-xs"
                : "border-border-warm bg-paper-elevated text-ink-muted hover:border-ink/40 hover:text-ink"
            }`}
          >
            All Shelves
          </button>
          {CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() =>
                  setCategoryFilter(active ? "all" : cat.slug)
                }
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? `${cat.tintClass} shadow-xs`
                    : "border-border-warm bg-paper-elevated text-ink-muted hover:border-ink/30 hover:text-ink"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${cat.dotClass}`} />
                <span>{cat.label}</span>
                <span className="font-serif opacity-75">{cat.hindiLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Liquid Glass Feed Control Bar */}
        <div className="akshar-glass mt-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 sm:rounded-full sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Feed view">
            <button
              type="button"
              role="tab"
              aria-selected={feedTab === "trending"}
              onClick={() => setFeedTab("trending")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                feedTab === "trending"
                  ? "bg-gradient-to-r from-[#B44C2E] to-[#D97706] text-white shadow-xs"
                  : "text-ink-muted hover:bg-black/5 hover:text-ink"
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
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                feedTab === "new"
                  ? "bg-gradient-to-r from-[#BE185D] to-[#6D28D9] text-white shadow-xs"
                  : "text-ink-muted hover:bg-black/5 hover:text-ink"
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
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                feedTab === "following"
                  ? "bg-gradient-to-r from-[#2B4C7E] to-[#0F766E] text-white shadow-xs"
                  : "text-ink-muted hover:bg-black/5 hover:text-ink"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Following</span>
            </button>
          </div>

          {/* Right Controls: Format Pills + Language + Bento/List Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "story", label: "Stories" },
                  { id: "blog", label: "Essays" },
                  { id: "quote", label: "Quotes" },
                  { id: "thought", label: "Thoughts" },
                ] as const
              ).map((item) => {
                const active = typeFilter === item.id;
                const activeStyle =
                  item.id === "all"
                    ? "border-ink bg-ink text-white"
                    : POST_TYPE_THEMES[item.id].activeFilterClass;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTypeFilter(item.id)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                      active
                        ? activeStyle
                        : "border-border-warm/80 bg-white/70 text-ink-muted hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Filter by language"
              value={langFilter}
              onChange={(e) =>
                setLangFilter(e.target.value as PostLanguage | "all")
              }
              className="rounded-full border border-border-warm bg-white/80 px-3 py-1 text-[11px] font-medium text-ink"
            >
              <option value="all">All languages</option>
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="bilingual">Bilingual</option>
            </select>

            <div
              role="group"
              aria-label="Feed layout"
              className="hidden items-center rounded-full border border-border-warm bg-white/75 p-0.5 sm:flex"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Gallery grid view"
                className={`rounded-full p-1.5 transition ${
                  viewMode === "grid"
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="Editorial list view"
                className={`rounded-full p-1.5 transition ${
                  viewMode === "list"
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Rows3 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Feed Gallery Grid / Stream */}
        <div className="mt-7">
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
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-6 md:grid-cols-2"
                  : "mx-auto max-w-3xl space-y-6"
              }
            >
              {visiblePosts.map((post, idx) => (
                <React.Fragment key={post.id}>
                  <PostCard post={post} layout={viewMode} />
                  {(idx + 1) % 6 === 0 && (
                    <div className={viewMode === "grid" ? "md:col-span-2" : ""}>
                      <AdSlot placement="feed" enabled={adsEnabled} />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        <LiteraryDivider className="my-12" />

        {/* Stage 3: Curated Writers & Resonant Tags Strip */}
        <section ref={writersStripRef} className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                Writers of Akshar
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
                Voices shaping the reading room
              </h2>
            </div>
            <Link
              href="/explore"
              className="text-xs font-medium text-accent hover:underline"
            >
              Explore all shelves →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_USERS.filter((u) => u.role === "writer").map((w) => (
              <Link
                key={w.uid}
                data-writer-pill
                href={`/u/${w.username}`}
                className="akshar-card-lift group flex flex-col justify-between rounded-3xl border border-border-warm bg-paper-elevated p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      name={w.displayName}
                      photoURL={w.photoURL}
                      size="md"
                    />
                    <div>
                      <p className="font-medium text-ink transition group-hover:text-accent">
                        {w.displayName}
                      </p>
                      <p className="text-xs text-ink-muted">@{w.username}</p>
                    </div>
                  </div>
                  <ProfessionBadge profession={w.profession} />
                </div>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                  {w.bio}
                </p>
                <p className="mt-4 text-[11px] font-medium text-ink-muted">
                  {w.followerCount} followers · {w.postCount} works
                </p>
              </Link>
            ))}
          </div>

          {popularTags.length > 0 && (
            <div className="rounded-3xl border border-border-warm bg-paper-elevated/80 p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                Resonant Tags
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {popularTags.map((tag, idx) => {
                  const tagColors = [
                    "hover:border-[#B44C2E] hover:bg-[#FFF3EE] hover:text-[#B44C2E]",
                    "hover:border-[#2B4C7E] hover:bg-[#EEF3FB] hover:text-[#2B4C7E]",
                    "hover:border-[#BE185D] hover:bg-[#FDF2F7] hover:text-[#BE185D]",
                    "hover:border-[#0F766E] hover:bg-[#EFFBF9] hover:text-[#0F766E]",
                  ];
                  return (
                    <Link
                      key={tag}
                      href={`/tag/${encodeURIComponent(tag)}`}
                      className={`rounded-full border border-border-warm bg-paper px-3.5 py-1.5 text-xs text-ink-muted transition ${
                        tagColors[idx % tagColors.length]
                      }`}
                    >
                      #{tag}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
