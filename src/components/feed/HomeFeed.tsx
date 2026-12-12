"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Feather,
  Flame,
  LayoutGrid,
  Rows3,
  Sparkles,
  UserCheck,
  UserPlus,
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
import { IOSSegmentedControl } from "@/components/ui/IOSSegmentedControl";
import { InkAtmosphereCanvas } from "@/components/visuals/InkAtmosphereCanvas";
import { ManuscriptDeck } from "@/components/visuals/ManuscriptDeck";
import { LiteraryDivider } from "@/components/visuals/LiteraryOrnaments";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";
import {
  getFollowingIds,
  getPlatformSettings,
  listPublishedPosts,
  toggleFollow,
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

  const heroRef = useRef<HTMLElement | null>(null);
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

  const deckPosts = useMemo(() => {
    const source = posts.length > 0 ? posts : DEMO_POSTS;
    const featured = source.filter((p) => p.featured);
    return featured.length >= 2 ? featured : source;
  }, [posts]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      if (heroRef.current) {
        gsap.from(heroRef.current.querySelectorAll("[data-hero-stagger]"), {
          y: 26,
          scale: 0.97,
          filter: "blur(6px)",
          opacity: 0,
          duration: 0.85,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,filter,opacity",
        });
      }
      if (writersStripRef.current) {
        gsap.from(writersStripRef.current.querySelectorAll("[data-writer-pill]"), {
          y: 22,
          scale: 0.95,
          filter: "blur(6px)",
          opacity: 0,
          duration: 0.68,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform,filter,opacity",
          scrollTrigger: {
            trigger: writersStripRef.current,
            start: "top 88%",
            once: true,
          },
        });
      }
    });
    return () => ctx.revert();
  }, []);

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

  const handleToggleSuggestFollow = async (targetUid: string) => {
    if (!profile) return;
    const isNowFollowing = await toggleFollow(profile.uid, targetUid);
    setFollowingIds((prev) =>
      isNowFollowing
        ? Array.from(new Set([...prev, targetUid]))
        : prev.filter((id) => id !== targetUid)
    );
  };

  return (
    <div>
      {/* Stage 1: Sunlit Paper WebGL Backdrop + High-Contrast Editorial Hero + 3D iOS Manuscript Deck */}
      <section
        ref={heroRef}
        className="relative -mt-[70px] overflow-hidden pt-[108px] pb-12 sm:pt-[124px] sm:pb-16"
      >
        <InkAtmosphereCanvas
          className="absolute inset-0 h-full w-full"
          variant="warm"
          intensity={1}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#F7F4EE]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-7">
              <div
                data-hero-stagger
                className="ios-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-[#111111]"
              >
                <span className="h-2 w-2 rounded-full bg-[#B83B24]" />
                <span>{BRAND.name} · {BRAND.hindiName}</span>
                <span className="text-[#5C5750]/50">•</span>
                <span className="text-[#5C5750]">Author’s Sanctuary</span>
              </div>

              <h1
                data-hero-stagger
                className="mt-5 font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-[#111111] sm:text-5xl lg:text-[58px]"
              >
                Where quiet words{" "}
                <span className="italic text-[#B83B24]">linger</span> in full
                human attention.
              </h1>

              <p
                data-hero-stagger
                className="mt-4 max-w-xl text-sm leading-relaxed text-[#5C5750] sm:text-base"
              >
                An author-first publishing space for English &amp; हिन्दी
                essays, shayari prints, serial Sahitya stories, and
                voice-narrated works—crafted with physical paper calm.
              </p>

              <div
                data-hero-stagger
                className="mt-7 flex flex-wrap items-center gap-3"
              >
                <Link
                  href="/studio/new"
                  className="ios-press inline-flex items-center gap-2 rounded-full bg-[#111111] px-6 py-3 text-sm font-medium text-white shadow-[0_12px_28px_-10px_rgba(17,17,17,0.45)] transition hover:bg-[#24211E]"
                >
                  <Feather className="h-4 w-4 text-[#E6BE8A]" />
                  <span>Start writing</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/explore"
                  className="ios-glass ios-press inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium text-[#111111] hover:bg-white"
                >
                  <BookOpen className="h-4 w-4 text-[#B83B24]" />
                  <span>Browse shelves</span>
                </Link>
              </div>

              {/* iOS Grouped Micro-Specs */}
              <div
                data-hero-stagger
                className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-black/[0.08] pt-5 text-xs font-medium text-[#5C5750]"
              >
                <span>Bilingual EN + हिन्दी</span>
                <span>•</span>
                <span>1-Tap Quote PNG Cards</span>
                <span>•</span>
                <span>Voice Recitations</span>
                <span>•</span>
                <span>Reader Tips</span>
              </div>
            </div>

            {/* Interactive 3D Stacked Manuscript Deck */}
            <div data-hero-stagger className="lg:col-span-5">
              <ManuscriptDeck posts={deckPosts} />
            </div>
          </div>
        </div>
      </section>

      {/* Stage 2: iOS Discovery Controls & Gallery Grid */}
      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        {/* Category Pill Strip */}
        <div
          aria-label="Category filter ribbon"
          className="akshar-no-scrollbar flex items-center gap-2 overflow-x-auto pb-3"
        >
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`ios-press shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition ${
              categoryFilter === "all"
                ? "border-[#111111] bg-[#111111] text-white shadow-xs"
                : "border-black/10 bg-white text-[#5C5750] hover:border-black/25 hover:text-[#111111]"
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
                onClick={() => setCategoryFilter(active ? "all" : cat.slug)}
                className={`ios-press inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? `${cat.tintClass} shadow-xs`
                    : "border-black/10 bg-white text-[#5C5750] hover:border-black/25 hover:text-[#111111]"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${cat.dotClass}`} />
                <span>{cat.label}</span>
                <span className="font-serif opacity-75">{cat.hindiLabel}</span>
              </button>
            );
          })}
        </div>

        {/* iOS Segmented Control Toolbar */}
        <div className="ios-glass mt-2 flex flex-wrap items-center justify-between gap-3 rounded-[24px] px-4 py-3 sm:rounded-full sm:px-5">
          <IOSSegmentedControl
            ariaLabel="Feed view"
            value={feedTab}
            onChange={setFeedTab}
            options={[
              {
                value: "trending",
                label: (
                  <>
                    <Flame className="h-3.5 w-3.5 text-[#B83B24]" />
                    <span>Trending</span>
                  </>
                ),
              },
              {
                value: "new",
                label: (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-[#9A6B2F]" />
                    <span>New</span>
                  </>
                ),
              },
              {
                value: "following",
                label: (
                  <>
                    <Users className="h-3.5 w-3.5 text-[#1E3A5F]" />
                    <span>Following</span>
                  </>
                ),
              },
            ]}
          />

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
                    ? "border-[#111111] bg-[#111111] text-white"
                    : POST_TYPE_THEMES[item.id].activeFilterClass;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTypeFilter(item.id)}
                    className={`ios-press rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                      active
                        ? activeStyle
                        : "border-black/10 bg-white/80 text-[#5C5750] hover:text-[#111111]"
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
              className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-[11px] font-medium text-[#111111]"
            >
              <option value="all">All languages</option>
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="bilingual">Bilingual</option>
            </select>

            <IOSSegmentedControl
              ariaLabel="Feed layout"
              size="sm"
              value={viewMode}
              onChange={setViewMode}
              className="hidden sm:inline-flex"
              options={[
                {
                  value: "grid",
                  ariaLabel: "Gallery grid view",
                  label: <LayoutGrid className="h-3.5 w-3.5" />,
                },
                {
                  value: "list",
                  ariaLabel: "Editorial list view",
                  label: <Rows3 className="h-3.5 w-3.5" />,
                },
              ]}
            />
          </div>
        </div>

        {/* Feed Gallery Grid / Editorial Stream */}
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

        {/* Stage 3: iOS Creator Spotlight Suggestions & Depth Tag Shelf */}
        <section ref={writersStripRef} className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B83B24]">
                Voices of Akshar
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#111111] sm:text-3xl">
                Authors shaping the reading room
              </h2>
            </div>
            <Link
              href="/explore"
              className="ios-press rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-[#111111] shadow-2xs hover:border-[#B83B24] hover:text-[#B83B24]"
            >
              Explore all shelves →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_USERS.filter((u) => u.role === "writer").map((w, idx) => {
              const auras = [
                {
                  banner: "from-[#FCF1EE] via-[#FAF4EA] to-[#F7EAE5]",
                  glow: "group-hover:shadow-[0_26px_52px_-20px_rgba(184,59,36,0.28)]",
                  badgeAccent: "text-[#B83B24]",
                },
                {
                  banner: "from-[#EEF2F7] via-[#F4F2F9] to-[#E6ECF5]",
                  glow: "group-hover:shadow-[0_26px_52px_-20px_rgba(30,58,95,0.28)]",
                  badgeAccent: "text-[#1E3A5F]",
                },
                {
                  banner: "from-[#EFF6F3] via-[#FAF4EA] to-[#E6F1ED]",
                  glow: "group-hover:shadow-[0_26px_52px_-20px_rgba(47,93,80,0.28)]",
                  badgeAccent: "text-[#2F5D50]",
                },
              ];
              const cardTheme = auras[idx % auras.length];
              const isFollowingAuthor = followingIds.includes(w.uid);

              return (
                <div
                  key={w.uid}
                  data-writer-pill
                  className={`akshar-card-lift ios-spring group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-black/[0.08] bg-white shadow-[0_8px_26px_-14px_rgba(17,17,17,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] ${cardTheme.glow}`}
                >
                  {/* Top Ambient Color Header Banner */}
                  <div
                    className={`relative h-20 bg-gradient-to-br ${cardTheme.banner} px-5 pt-4 transition-all duration-500`}
                  >
                    <div className="flex items-center justify-between">
                      <ProfessionBadge profession={w.profession} />
                      <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#5C5750] backdrop-blur-md">
                        {w.postCount} works
                      </span>
                    </div>
                  </div>

                  <div className="relative px-5 pb-5">
                    {/* Floating 3D Depth Avatar */}
                    <div className="-mt-8 mb-3 flex items-end justify-between gap-2">
                      <Link
                        href={`/u/${w.username}`}
                        className="rounded-full bg-white p-1 shadow-[0_12px_24px_-8px_rgba(17,17,17,0.28)] transition-transform duration-300 group-hover:scale-105"
                      >
                        <UserAvatar
                          name={w.displayName}
                          photoURL={w.photoURL}
                          size="lg"
                        />
                      </Link>

                      {profile && profile.uid !== w.uid ? (
                        <button
                          type="button"
                          onClick={() => handleToggleSuggestFollow(w.uid)}
                          className={`ios-press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                            isFollowingAuthor
                              ? "border border-black/15 bg-[#F7F4EE] text-[#111111]"
                              : "bg-[#111111] text-white shadow-sm hover:bg-[#B83B24]"
                          }`}
                        >
                          {isFollowingAuthor ? (
                            <>
                              <UserCheck className="h-3.5 w-3.5 text-[#2F5D50]" />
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
                          href={`/u/${w.username}`}
                          className="ios-press rounded-full border border-black/10 bg-[#F7F4EE] px-3.5 py-1.5 text-xs font-medium text-[#111111] hover:border-[#B83B24] hover:text-[#B83B24]"
                        >
                          Profile →
                        </Link>
                      )}
                    </div>

                    <Link href={`/u/${w.username}`} className="block">
                      <p className="font-serif text-lg font-semibold text-[#111111] transition group-hover:text-[#B83B24]">
                        {w.displayName}
                      </p>
                      <p className={`text-xs font-medium ${cardTheme.badgeAccent}`}>
                        @{w.username}
                      </p>
                    </Link>

                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#5C5750]">
                      {w.bio}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3 text-[11px] font-medium text-[#5C5750]">
                      <span>{w.followerCount.toLocaleString()} followers</span>
                      <span>
                        {w.totalQualityReads.toLocaleString()} quality reads
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {popularTags.length > 0 && (
            <div className="ios-glass rounded-[26px] p-6 shadow-[0_14px_34px_-18px_rgba(17,17,17,0.12)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B83B24]">
                  Resonant Tags
                </p>
                <span className="text-[11px] text-[#5C5750]">
                  Tap any motif to explore
                </span>
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2.5">
                {popularTags.map((tag, idx) => {
                  const tagHover = [
                    "hover:border-[#B83B24]/40 hover:bg-[#FCF1EE] hover:text-[#B83B24]",
                    "hover:border-[#1E3A5F]/40 hover:bg-[#EEF2F7] hover:text-[#1E3A5F]",
                    "hover:border-[#9F2B47]/40 hover:bg-[#FBF0F3] hover:text-[#9F2B47]",
                    "hover:border-[#2F5D50]/40 hover:bg-[#EFF6F3] hover:text-[#2F5D50]",
                  ];
                  return (
                    <Link
                      key={tag}
                      href={`/tag/${encodeURIComponent(tag)}`}
                      className={`ios-press rounded-full border border-black/10 bg-white/90 px-4 py-1.5 text-xs font-medium text-[#111111] shadow-[0_2px_8px_-4px_rgba(17,17,17,0.12)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
                        tagHover[idx % tagHover.length]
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
