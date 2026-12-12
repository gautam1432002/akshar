"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Flag,
  Heart,
  MessageCircle,
  Moon,
  Share2,
  Sparkles,
  Sun,
  Trash2,
  Type,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { getBackgroundStyle } from "@/config/backgrounds";
import { getFontById } from "@/config/typography";
import { useAuth } from "@/components/auth/AuthProvider";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ProfessionBadge } from "@/components/ui/ProfessionBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { AmbientAudioPlayer } from "@/components/studio/AmbientAudioPlayer";
import { AdSlot } from "@/components/ads/AdSlot";
import { TipModal } from "@/components/monetisation/TipModal";
import { useQualityReadTracker } from "@/components/monetisation/useQualityReadTracker";
import { SaveToCollectionModal } from "@/components/reader/SaveToCollectionModal";
import { ReportModal } from "@/components/reader/ReportModal";
import { ShareCardModal } from "@/components/share/ShareCardModal";
import { CornerFlourish, LiteraryDivider } from "@/components/visuals/LiteraryOrnaments";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";
import {
  addComment,
  deleteComment,
  getFollowingIds,
  getPlatformSettings,
  getPostBySlug,
  isPostLiked,
  listComments,
  toggleFollow,
  toggleLikePost,
} from "@/lib/data/store";
import { formatRelativeDate, sanitizeRichHtml } from "@/lib/utils/text";
import { commentSchema } from "@/lib/validation/schemas";
import type { Comment, Post } from "@/types/domain";

type ReadingTheme = "light" | "sepia" | "dark";
type FontSizeKey = "sm" | "base" | "lg" | "xl";

const THEME_CLASSES: Record<ReadingTheme, string> = {
  light: "bg-[#FAF7F2] text-[#1C1917]",
  sepia: "bg-[#F3E9D7] text-[#2C2218]",
  dark: "bg-[#171514] text-[#EDE7DF]",
};

const FONT_SIZE_CLASSES: Record<FontSizeKey, string> = {
  sm: "text-base",
  base: "text-lg",
  lg: "text-xl",
  xl: "text-2xl",
};

export function PostReaderView({ slug }: { slug: string }) {
  const { profile } = useAuth();
  const articleRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const coverRef = useRef<HTMLDivElement | null>(null);

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [tipsEnabled, setTipsEnabled] = useState(true);
  const [readProgress, setReadProgress] = useState(0);
  const [headerScrolledPast, setHeaderScrolledPast] = useState(false);

  const [theme, setTheme] = useState<ReadingTheme>("light");
  const [fontSize, setFontSize] = useState<FontSizeKey>("base");
  const [chapterIdx, setChapterIdx] = useState(0);

  // Highlight-and-share state
  const [selectedLine, setSelectedLine] = useState("");
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [showTipModal, setShowTipModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  // Comment composer
  const [commentBody, setCommentBody] = useState("");
  const [commentError, setCommentError] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [loadedPost, settings] = await Promise.all([
        getPostBySlug(slug),
        getPlatformSettings(),
      ]);
      if (!active) return;

      setPost(loadedPost);
      setAdsEnabled(settings.featureFlags.adsEnabled);
      setTipsEnabled(settings.featureFlags.tipsEnabled);

      if (loadedPost) {
        setLikeCount(loadedPost.likeCount);
        if (loadedPost.background.textColor === "light") {
          setTheme("dark");
        }
        const [cmts, likedState, followingIds] = await Promise.all([
          listComments(loadedPost.id),
          profile ? isPostLiked(loadedPost.id, profile.uid) : Promise.resolve(false),
          profile ? getFollowingIds(profile.uid) : Promise.resolve([]),
        ]);
        if (!active) return;
        setComments(cmts);
        setLiked(likedState);
        setIsFollowing(followingIds.includes(loadedPost.authorId));
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [slug, profile]);

  useQualityReadTracker({
    postId: post?.id ?? "",
    authorId: post?.authorId ?? "",
    userId: profile?.uid ?? null,
    readingTimeMinutes: post?.readingTimeMinutes ?? 1,
    enabled: Boolean(post && post.status === "published"),
    targetRef: articleRef,
  });

  // IntersectionObserver for sticky compact title + scroll reading progress
  useEffect(() => {
    if (!post) return;
    const headerEl = headerRef.current;
    let observer: IntersectionObserver | null = null;
    if (headerEl && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setHeaderScrolledPast(!entry.isIntersecting);
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(headerEl);
    }

    const onScroll = () => {
      const bodyEl = articleRef.current;
      if (!bodyEl) return;
      const rect = bodyEl.getBoundingClientRect();
      const total = Math.max(bodyEl.offsetHeight - window.innerHeight * 0.5, 1);
      const passed = Math.max(0, -rect.top + window.innerHeight * 0.25);
      setReadProgress(Math.min(100, Math.round((passed / total) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [post]);

  // GSAP editorial entrance & cover subtle scroll reveal
  useEffect(() => {
    if (!post || prefersReducedMotion()) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      if (headerRef.current) {
        gsap.from(headerRef.current.querySelectorAll("[data-reader-reveal]"), {
          y: 16,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }
      if (coverRef.current) {
        gsap.fromTo(
          coverRef.current.querySelector("img"),
          { scale: 1.05 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: coverRef.current,
              start: "top 90%",
              end: "bottom 20%",
              scrub: 0.6,
            },
          }
        );
      }
    });
    return () => ctx.revert();
  }, [post]);

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() ?? "";
    if (sel.length >= 8 && sel.length <= 400) {
      setSelectedLine(sel);
    } else if (!sel) {
      setSelectedLine("");
    }
  };

  const handleLike = async () => {
    if (!post || !profile) return;
    const res = await toggleLikePost(post.id, profile.uid);
    setLiked(res.liked);
    setLikeCount(res.likeCount);
  };

  const handleFollow = async () => {
    if (!post || !profile) return;
    const next = await toggleFollow(profile.uid, post.authorId);
    setIsFollowing(next);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || !profile) return;
    setCommentError("");
    const parsed = commentSchema.safeParse({ body: commentBody });
    if (!parsed.success) {
      setCommentError(parsed.error.issues[0]?.message ?? "Invalid comment");
      return;
    }
    setPostingComment(true);
    try {
      const created = await addComment({
        id: `cmt_${Date.now().toString(36)}`,
        postId: post.id,
        authorId: profile.uid,
        authorName: profile.displayName,
        authorUsername: profile.username,
        authorPhotoURL: profile.photoURL,
        authorProfession: profile.profession,
        body: parsed.data.body,
        createdAt: new Date().toISOString(),
      });
      setComments((prev) => [created, ...prev]);
      setCommentBody("");
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!post) return;
    await deleteComment(post.id, commentId);
    setComments((prev) => prev.filter((c) => c.id !== commentId));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <FeedSkeleton />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Work not found"
          description="This piece may have been unpublished or moved."
          actionHref="/"
          actionLabel="Return to feed"
        />
      </div>
    );
  }

  const font = getFontById(post.fontId);
  const bg = getBackgroundStyle(post.background);
  const isQuoteOrThought = post.type === "quote" || post.type === "thought";
  const chapters = post.isSerial && post.chapters?.length ? post.chapters : null;
  const activeChapter = chapters ? chapters[chapterIdx] ?? chapters[0] : null;
  const activeHtml = sanitizeRichHtml(
    activeChapter ? activeChapter.contentHtml : post.contentHtml
  );
  const isAuthor = profile?.uid === post.authorId;

  return (
    <div className={`min-h-screen transition-colors duration-300 ${THEME_CLASSES[theme]}`}>
      {/* Floating Liquid Glass Reading Controls Pill + Live Gradient Progress */}
      <div className="sticky top-3 z-30 mx-auto max-w-3xl px-3 pt-3 sm:px-4">
        <div
          className={`relative overflow-hidden rounded-full border shadow-[0_10px_30px_-14px_rgba(20,18,16,0.22)] backdrop-blur-xl transition-colors ${
            theme === "dark"
              ? "border-white/15 bg-[#1C1917]/82 text-[#EDE7DF]"
              : "border-white/75 bg-[#FFFDF9]/80 text-ink"
          }`}
        >
          <div
            aria-hidden="true"
            className="h-[3px] bg-gradient-to-r from-[#B44C2E] via-[#D97706] via-[#BE185D] to-[#2B4C7E] transition-[width] duration-150"
            style={{ width: `${readProgress}%` }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <div className="flex min-w-0 items-center gap-2 text-xs opacity-85">
              <Link href="/" className="shrink-0 font-medium hover:underline">
                ← Feed
              </Link>
              <span>·</span>
              {headerScrolledPast ? (
                <span className="truncate font-serif font-medium">
                  {post.title}
                </span>
              ) : (
                <>
                  <Link
                    href={`/category/${post.category}`}
                    className="capitalize hover:underline"
                  >
                    {post.category}
                  </Link>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {post.readingTimeMinutes} min read
                  </span>
                </>
              )}
            </div>

            {/* Theme & Font Size Controls */}
            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Reading theme"
                className="flex items-center rounded-full border border-current/15 p-0.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`rounded-full px-2.5 py-1 transition ${
                    theme === "light" ? "bg-accent text-white" : "opacity-70"
                  }`}
                  aria-label="Light reading theme"
                >
                  <Sun className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("sepia")}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    theme === "sepia" ? "bg-accent text-white" : "opacity-70"
                  }`}
                  aria-label="Sepia reading theme"
                >
                  Sepia
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`rounded-full px-2.5 py-1 transition ${
                    theme === "dark" ? "bg-accent text-white" : "opacity-70"
                  }`}
                  aria-label="Dark reading theme"
                >
                  <Moon className="h-3.5 w-3.5" />
                </button>
              </div>

              <div
                role="group"
                aria-label="Font size"
                className="flex items-center rounded-full border border-current/15 p-0.5 text-xs"
              >
                {(["sm", "base", "lg", "xl"] as FontSizeKey[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontSize(sz)}
                    className={`rounded-full px-2 py-0.5 uppercase transition ${
                      fontSize === sz
                        ? "bg-accent text-white"
                        : "opacity-70 hover:opacity-100"
                    }`}
                    aria-label={`Font size ${sz}`}
                  >
                    <Type className="inline h-3 w-3" />
                    <span className="ml-0.5 text-[10px]">{sz}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Article Container */}
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {post.plagiarismFlag && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-400 bg-amber-50 p-4 text-xs text-amber-950"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                Editorial Flag: Originality Under Review
              </p>
              <p className="mt-0.5">
                {post.plagiarismNotes ||
                  "This post has been flagged for potential attribution or plagiarism review by community stewards."}
              </p>
            </div>
          </div>
        )}

        {/* Header & Author */}
        <header ref={headerRef} className="mb-8">
          <div data-reader-reveal className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href={`/u/${post.authorUsername}`}
              className="flex items-center gap-3"
            >
              <UserAvatar
                name={post.authorName}
                photoURL={post.authorPhotoURL}
                size="md"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium hover:text-accent">
                    {post.authorName}
                  </span>
                  <ProfessionBadge profession={post.authorProfession} />
                </div>
                <p className="text-xs opacity-70">
                  @{post.authorUsername} ·{" "}
                  {formatRelativeDate(post.publishedAt || post.createdAt)}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              {isAuthor ? (
                <Link
                  href={`/studio/edit/${post.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-4 py-1.5 text-xs font-medium hover:border-accent"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit work</span>
                </Link>
              ) : (
                profile && (
                  <button
                    type="button"
                    onClick={handleFollow}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                      isFollowing
                        ? "border border-current/25"
                        : "bg-accent text-white"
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
                )
              )}
            </div>
          </div>

          {!isQuoteOrThought && (
            <>
              <h1
                data-reader-reveal
                style={{ fontFamily: font.cssFamily }}
                className="mt-7 text-3xl font-semibold leading-tight sm:text-5xl"
              >
                {post.title}
              </h1>
              {post.subtitle && (
                <p
                  data-reader-reveal
                  className="mt-3 text-lg leading-relaxed opacity-80"
                >
                  {post.subtitle}
                </p>
              )}
            </>
          )}
        </header>

        {post.coverImageUrl && !isQuoteOrThought && (
          <div
            ref={coverRef}
            className="mb-8 overflow-hidden rounded-2xl border border-current/10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.coverImageUrl}
              alt={post.title}
              className="max-h-[420px] w-full object-cover"
            />
          </div>
        )}

        <AmbientAudioPlayer
          narrationUrl={post.audioNarrationUrl}
          backgroundMusicId={post.backgroundMusicId}
          backgroundMusicUrl={post.backgroundMusicUrl}
        />

        {/* Serial Story Chapter Switcher */}
        {chapters && (
          <div className="mb-8 rounded-2xl border border-current/15 bg-current/[0.03] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <BookOpen className="h-3.5 w-3.5" />
                Serial Story ({post.serialStatus || "ongoing"})
              </span>
              <span className="text-xs opacity-70">
                Chapter {chapterIdx + 1} of {chapters.length}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {chapters.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChapterIdx(idx)}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                    chapterIdx === idx
                      ? "bg-accent text-white"
                      : "border border-current/15 opacity-80 hover:opacity-100"
                  }`}
                >
                  {ch.title || `Chapter ${idx + 1}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Highlight-and-Share floating prompt */}
        {selectedLine && (
          <div className="sticky top-16 z-30 mb-4 flex items-center justify-between gap-3 rounded-full border border-accent bg-paper-elevated px-4 py-2 text-xs text-ink shadow-lg">
            <span className="line-clamp-1 italic text-ink-muted">
              “{selectedLine}”
            </span>
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-1 font-medium text-white hover:bg-accent-hover"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Share this line</span>
            </button>
          </div>
        )}

        {/* Body Content */}
        <div
          ref={articleRef}
          onMouseUp={handleTextSelection}
          onTouchEnd={handleTextSelection}
        >
          {isQuoteOrThought ? (
            <div
              style={{ ...bg.style, fontFamily: font.cssFamily }}
              className={`relative my-6 rounded-2xl border border-current/10 px-8 py-12 shadow-xs ${bg.className} ${
                bg.isDark ? "text-[#FAF7F2]" : "text-[#1C1917]"
              }`}
            >
              <CornerFlourish className="pointer-events-none absolute top-4 left-4 h-7 w-7 opacity-75" />
              <CornerFlourish className="pointer-events-none absolute right-4 bottom-4 h-7 w-7 rotate-180 opacity-75" />
              <p className="whitespace-pre-line text-2xl leading-relaxed sm:text-3xl">
                {post.quoteText || post.excerpt}
              </p>
              {post.quoteAttribution && (
                <p className="mt-5 text-sm italic opacity-75">
                  — {post.quoteAttribution}
                </p>
              )}
            </div>
          ) : (
            <div
              style={{ fontFamily: font.cssFamily }}
              className={`literary-prose ${FONT_SIZE_CLASSES[fontSize]}`}
            >
              {activeChapter && (
                <h2 className="mb-5 text-2xl font-semibold">
                  {activeChapter.title}
                </h2>
              )}
              <div dangerouslySetInnerHTML={{ __html: activeHtml }} />
            </div>
          )}
        </div>

        {/* Next / Prev Serial Chapter Controls */}
        {chapters && chapters.length > 1 && (
          <div className="mt-10 flex items-center justify-between border-t border-current/10 pt-6">
            <button
              type="button"
              disabled={chapterIdx === 0}
              onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-full border border-current/20 px-4 py-2 text-xs font-medium disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" /> Previous chapter
            </button>
            <button
              type="button"
              disabled={chapterIdx >= chapters.length - 1}
              onClick={() =>
                setChapterIdx((i) => Math.min(chapters.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white disabled:opacity-35"
            >
              Next chapter <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tags */}
        {post.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/tag/${encodeURIComponent(tag)}`}
                className="rounded-full border border-current/15 px-3 py-1 text-xs opacity-80 hover:border-accent hover:text-accent"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Reader Action Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y border-current/15 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleLike}
              disabled={!profile}
              title={profile ? "Appreciate this piece" : "Sign in to like"}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition ${
                liked
                  ? "border-[#BE185D] bg-gradient-to-r from-[#BE185D] to-[#B44C2E] text-white shadow-xs"
                  : "border-current/20 hover:border-[#BE185D] hover:text-[#BE185D]"
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              <span>{likeCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCollectionModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-4 py-2 text-xs font-medium transition hover:border-[#2B4C7E] hover:text-[#2B4C7E]"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedLine("");
                setShowShareModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-4 py-2 text-xs font-medium transition hover:border-[#0F766E] hover:text-[#0F766E]"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share Card</span>
            </button>

            {tipsEnabled && !isAuthor && (
              <button
                type="button"
                onClick={() => setShowTipModal(true)}
                className="akshar-btn-shine inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D97706] to-[#B44C2E] px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:-translate-y-0.5"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Tip Writer</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="inline-flex items-center gap-1.5 text-xs opacity-65 hover:text-red-600 hover:opacity-100"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Report</span>
          </button>
        </div>

        {/* End-of-Article Literary Divider & AdSlot */}
        <LiteraryDivider className="my-8" />
        <div className="my-8">
          <AdSlot placement="article_end" enabled={adsEnabled} />
        </div>

        {/* Comments Section */}
        <section className="mt-10" aria-label="Reader responses">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-medium">
            <MessageCircle className="h-5 w-5 text-accent" />
            <span>Reader Notes ({comments.length})</span>
          </h2>

          {profile ? (
            <form onSubmit={handleCommentSubmit} className="mt-4 space-y-3">
              {commentError && (
                <p className="text-xs text-red-600">{commentError}</p>
              )}
              <textarea
                rows={3}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Leave a thoughtful response for the writer…"
                className="w-full rounded-2xl border border-current/20 bg-transparent p-4 text-sm focus:border-accent focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingComment}
                  className="rounded-full bg-accent px-5 py-2 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60"
                >
                  {postingComment ? "Posting…" : "Post note"}
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-3 text-xs opacity-75">
              <Link href="/auth" className="text-accent underline">
                Sign in
              </Link>{" "}
              to leave a note or bookmark this work.
            </p>
          )}

          <div className="mt-6 space-y-4">
            {comments.length === 0 ? (
              <p className="text-sm opacity-70">
                No reader notes yet. Be the first to reflect on this piece.
              </p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-current/10 bg-current/[0.02] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/u/${c.authorUsername}`}
                      className="flex items-center gap-2.5"
                    >
                      <UserAvatar
                        name={c.authorName}
                        photoURL={c.authorPhotoURL}
                        size="xs"
                      />
                      <span className="text-xs font-medium">
                        {c.authorName}
                      </span>
                      {c.authorProfession && (
                        <ProfessionBadge profession={c.authorProfession} />
                      )}
                      <span className="text-[11px] opacity-60">
                        · {formatRelativeDate(c.createdAt)}
                      </span>
                    </Link>

                    {(profile?.uid === c.authorId ||
                      profile?.role === "admin") && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                        aria-label="Delete comment"
                        className="rounded-full p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed opacity-90">
                    {c.body}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </article>

      {showShareModal && (
        <ShareCardModal
          post={post}
          highlightedText={selectedLine}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {showCollectionModal && (
        <SaveToCollectionModal
          postId={post.id}
          onClose={() => setShowCollectionModal(false)}
        />
      )}

      {showTipModal && (
        <TipModal
          authorId={post.authorId}
          authorName={post.authorName}
          postId={post.id}
          onClose={() => setShowTipModal(false)}
        />
      )}

      {showReportModal && (
        <ReportModal
          targetType="post"
          targetId={post.id}
          postId={post.id}
          targetTitle={post.title}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
