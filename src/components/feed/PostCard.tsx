"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Clock,
  Heart,
  MessageCircle,
  Sparkles,
  Volume2,
} from "lucide-react";
import { getBackgroundStyle } from "@/config/backgrounds";
import { CATEGORIES, POST_TYPE_THEMES } from "@/config/brand";
import { getFontById } from "@/config/typography";
import { formatRelativeDate } from "@/lib/utils/text";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ProfessionBadge } from "@/components/ui/ProfessionBadge";
import { CornerFlourish } from "@/components/visuals/LiteraryOrnaments";
import { useInView } from "@/lib/hooks/useIntersectionObserver";
import type { Post } from "@/types/domain";

interface PostCardProps {
  post: Post;
  showStatusBadge?: boolean;
  layout?: "grid" | "list";
}

const TYPE_LABELS: Record<Post["type"], string> = {
  blog: "Essay / Blog",
  quote: "Quote",
  thought: "Thought",
  story: "Sahitya Story",
};

export function PostCard({
  post,
  showStatusBadge = false,
  layout = "grid",
}: PostCardProps) {
  const font = getFontById(post.fontId);
  const bg = getBackgroundStyle(post.background);
  const typeTheme = POST_TYPE_THEMES[post.type];
  const catMeta = CATEGORIES.find((c) => c.slug === post.category);
  const isQuoteOrThought = post.type === "quote" || post.type === "thought";
  const { ref, inView } = useInView<HTMLElement>({ threshold: 0.08, once: true });

  const revealClass = inView
    ? "opacity-100 translate-y-0 scale-100"
    : "opacity-0 translate-y-5 scale-[0.98]";

  // Archetype A: Cosmos / YourQuote-style Full-Bleed Art Print Card
  if (isQuoteOrThought) {
    return (
      <article
        ref={ref}
        style={{ ...bg.style }}
        className={`akshar-card-lift group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-black/10 p-6 transition-all duration-500 ease-out sm:p-7 ${
          layout === "grid" ? "min-h-[300px]" : "min-h-[240px]"
        } ${bg.className} ${
          bg.isDark ? "text-[#FAF7F2]" : "text-[#141210]"
        } ${revealClass}`}
      >
        <CornerFlourish className="pointer-events-none absolute top-3 left-3 h-7 w-7 opacity-65 transition-transform duration-300 group-hover:scale-110" />
        <CornerFlourish className="pointer-events-none absolute right-3 bottom-3 h-7 w-7 rotate-180 opacity-65 transition-transform duration-300 group-hover:scale-110" />

        {/* Top Floating Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/u/${post.authorUsername}`}
            className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 backdrop-blur-md transition ${
              bg.isDark
                ? "bg-black/30 text-white hover:bg-black/45"
                : "bg-white/65 text-ink hover:bg-white/85"
            }`}
          >
            <UserAvatar
              name={post.authorName}
              photoURL={post.authorPhotoURL}
              size="xs"
            />
            <span className="text-xs font-medium">{post.authorName}</span>
          </Link>

          <div className="flex items-center gap-1.5">
            {showStatusBadge && post.status !== "published" && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold capitalize text-amber-900">
                {post.status}
              </span>
            )}
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md ${
                bg.isDark
                  ? "border-white/20 bg-white/10 text-white/90"
                  : typeTheme.pillClass
              }`}
            >
              {TYPE_LABELS[post.type]}
            </span>
          </div>
        </div>

        {/* Center Literary Verse */}
        <Link href={`/p/${post.slug}`} className="relative z-10 my-6 block">
          <p
            style={{ fontFamily: font.cssFamily }}
            className="whitespace-pre-line text-xl leading-relaxed sm:text-2xl"
          >
            {post.quoteText || post.excerpt}
          </p>
          {post.quoteAttribution && (
            <p
              className={`mt-3 text-xs font-medium tracking-wide ${
                bg.isDark ? "text-stone-300" : "text-ink-muted"
              }`}
            >
              — {post.quoteAttribution}
            </p>
          )}
        </Link>

        {/* Bottom Glass Metadata Strip */}
        <div
          className={`relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-[11px] backdrop-blur-md ${
            bg.isDark
              ? "border border-white/12 bg-black/25 text-stone-200"
              : "border border-black/5 bg-white/60 text-ink-muted"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" />
              {post.likeCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {post.commentCount}
            </span>
            {(post.audioNarrationUrl ||
              (post.backgroundMusicId && post.backgroundMusicId !== "none")) && (
              <span className="inline-flex items-center gap-1">
                <Volume2 className="h-3.5 w-3.5" />
                Audio
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {post.tags.slice(0, 2).map((tag) => (
              <Link
                key={tag}
                href={`/tag/${encodeURIComponent(tag)}`}
                className="rounded-full px-2 py-0.5 opacity-85 hover:underline"
              >
                #{tag}
              </Link>
            ))}
          </div>
        </div>
      </article>
    );
  }

  // Archetype B: Substack / Medium Magazine Editorial Card
  return (
    <article
      ref={ref}
      className={`akshar-card-lift group flex flex-col justify-between overflow-hidden rounded-3xl border border-border-warm/90 bg-paper-elevated transition-all duration-500 ease-out ${revealClass}`}
    >
      {/* Optional Cover Image Header or Editorial Accent Strip */}
      {post.coverImageUrl ? (
        <Link href={`/p/${post.slug}`} className="relative block overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="h-48 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
          <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md ${typeTheme.pillClass}`}
            >
              {TYPE_LABELS[post.type]}
            </span>
            {post.isSerial && (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                <BookOpen className="h-3 w-3" />
                {post.chapters?.length || 1} ch
              </span>
            )}
          </div>
        </Link>
      ) : (
        <div
          aria-hidden="true"
          className={`h-1.5 w-full bg-gradient-to-r ${typeTheme.stripClass}`}
        />
      )}

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          {/* Meta row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {!post.coverImageUrl && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${typeTheme.pillClass}`}
                >
                  {TYPE_LABELS[post.type]}
                </span>
              )}
              {catMeta && (
                <Link
                  href={`/category/${catMeta.slug}`}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted transition hover:text-ink"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${catMeta.dotClass}`} />
                  <span>{catMeta.label}</span>
                </Link>
              )}
              {showStatusBadge && post.status !== "published" && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold capitalize text-amber-900">
                  {post.status}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {post.featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF9EB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                  <Sparkles className="h-3 w-3" />
                  Featured
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                <Clock className="h-3 w-3" />
                {post.readingTimeMinutes} min
              </span>
            </div>
          </div>

          {/* Headline & Excerpt */}
          <Link href={`/p/${post.slug}`} className="mt-4 block">
            <h2
              style={{ fontFamily: font.cssFamily }}
              className="text-xl font-semibold leading-snug text-ink sm:text-2xl"
            >
              <span className="akshar-editorial-underline pb-0.5">
                {post.title}
              </span>
            </h2>
            {post.subtitle && (
              <p className="mt-1.5 text-sm text-ink-muted">{post.subtitle}</p>
            )}
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-muted">
              {post.excerpt}
            </p>
          </Link>
        </div>

        {/* Author & Engagement Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-warm/70 pt-4">
          <Link
            href={`/u/${post.authorUsername}`}
            className="flex items-center gap-2.5"
          >
            <UserAvatar
              name={post.authorName}
              photoURL={post.authorPhotoURL}
              size="sm"
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-ink hover:text-accent">
                  {post.authorName}
                </span>
                <ProfessionBadge profession={post.authorProfession} />
              </div>
              <p className="text-[11px] text-ink-muted">
                {formatRelativeDate(post.publishedAt || post.updatedAt)}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs text-ink-muted">
            {(post.audioNarrationUrl ||
              (post.backgroundMusicId && post.backgroundMusicId !== "none")) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EFFBF9] px-2 py-0.5 text-[11px] font-medium text-[#0F766E]">
                <Volume2 className="h-3 w-3" />
                Audio
              </span>
            )}
            <span className="inline-flex items-center gap-1 transition group-hover:text-[#BE185D]">
              <Heart className="h-3.5 w-3.5" />
              {post.likeCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {post.commentCount}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
