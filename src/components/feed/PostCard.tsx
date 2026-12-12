"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Heart,
  MessageCircle,
  RotateCw,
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

const TYPE_GLOW_SHADOW: Record<Post["type"], string> = {
  blog: "hover:shadow-[0_28px_56px_-22px_rgba(47,93,80,0.28)]",
  story: "hover:shadow-[0_28px_56px_-22px_rgba(30,58,95,0.30)]",
  quote: "hover:shadow-[0_28px_56px_-22px_rgba(159,43,71,0.28)]",
  thought: "hover:shadow-[0_28px_56px_-22px_rgba(154,107,47,0.28)]",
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
  const [peekOpen, setPeekOpen] = useState(false);

  const revealClass = inView
    ? "opacity-100 translate-y-0 scale-100 blur-0"
    : "opacity-0 translate-y-6 scale-[0.96] blur-[6px]";

  const peekOverlay = (
    <div
      aria-hidden={!peekOpen}
      className={`ios-spring absolute inset-0 z-20 flex flex-col justify-between p-6 transition-all duration-400 backdrop-blur-2xl ${
        bg.isDark || isQuoteOrThought
          ? "bg-[#14151B]/88 text-[#FAF7F2]"
          : "bg-[#FFFFFF]/92 text-[#111111]"
      } ${
        peekOpen
          ? "pointer-events-auto opacity-100 scale-100"
          : "pointer-events-none opacity-0 scale-[1.03]"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B83B24]">
          Quick Dossier
        </span>
        <button
          type="button"
          onClick={() => setPeekOpen(false)}
          aria-label="Close card preview"
          className="ios-press inline-flex items-center gap-1 rounded-full border border-current/15 bg-current/5 px-3 py-1 text-[11px] font-medium hover:bg-current/10"
        >
          <RotateCw className="h-3 w-3" />
          <span>Back</span>
        </button>
      </div>

      <div className="my-auto space-y-3">
        <h3 className="font-serif text-lg font-semibold leading-snug">
          {post.title}
        </h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-current/10 bg-current/[0.04] p-2.5">
            <p className="text-xs font-semibold">{post.wordCount}</p>
            <p className="text-[10px] opacity-70">Words</p>
          </div>
          <div className="rounded-2xl border border-current/10 bg-current/[0.04] p-2.5">
            <p className="text-xs font-semibold">{post.readingTimeMinutes}m</p>
            <p className="text-[10px] opacity-70">Read</p>
          </div>
          <div className="rounded-2xl border border-current/10 bg-current/[0.04] p-2.5">
            <p className="text-xs font-semibold uppercase">{post.language}</p>
            <p className="text-[10px] opacity-70">Script</p>
          </div>
        </div>
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.tags.slice(0, 4).map((tag) => (
              <Link
                key={tag}
                href={`/tag/${encodeURIComponent(tag)}`}
                className="rounded-full border border-current/15 px-2.5 py-0.5 text-[10px] opacity-85 hover:opacity-100"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}
      </div>

      <Link
        href={`/p/${post.slug}`}
        className="ios-press inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#B83B24] py-2.5 text-xs font-semibold text-white shadow-md hover:bg-[#992E1A]"
      >
        <span>Open Full Work</span>
        <ArrowUpRight className="h-4 w-4" />
      </Link>
    </div>
  );

  // Archetype A: iOS Gallery Art Print Card
  if (isQuoteOrThought) {
    return (
      <article
        ref={ref}
        style={{ ...bg.style }}
        className={`akshar-card-lift ios-spring group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-black/10 p-6 transition-all duration-700 sm:p-7 ${
          layout === "grid" ? "min-h-[305px]" : "min-h-[245px]"
        } ${bg.className} ${
          bg.isDark ? "text-[#FAF7F2]" : "text-[#111111]"
        } ${TYPE_GLOW_SHADOW[post.type]} ${revealClass}`}
      >
        {peekOverlay}
        <CornerFlourish className="pointer-events-none absolute top-3 left-3 h-7 w-7 opacity-65 transition-transform duration-500 group-hover:scale-110" />
        <CornerFlourish className="pointer-events-none absolute right-3 bottom-3 h-7 w-7 rotate-180 opacity-65 transition-transform duration-500 group-hover:scale-110" />

        {/* Top Floating Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/u/${post.authorUsername}`}
            className={`ios-press inline-flex items-center gap-2 rounded-full px-2.5 py-1 backdrop-blur-md transition ${
              bg.isDark
                ? "bg-black/30 text-white hover:bg-black/45"
                : "bg-white/70 text-ink hover:bg-white/90"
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
            <button
              type="button"
              onClick={() => setPeekOpen(true)}
              aria-label="Quick preview dossier"
              title="Flip for details"
              className={`ios-press inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition ${
                bg.isDark
                  ? "border-white/20 bg-black/25 text-white hover:bg-black/45"
                  : "border-black/10 bg-white/70 text-ink hover:bg-white"
              }`}
            >
              <RotateCw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Center Literary Verse */}
        <Link href={`/p/${post.slug}`} className="relative z-10 my-6 block">
          <p
            style={{ fontFamily: font.cssFamily }}
            className="whitespace-pre-line text-xl leading-relaxed transition-transform duration-300 group-hover:translate-x-0.5 sm:text-2xl"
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
          className={`relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-[11px] backdrop-blur-md transition-colors duration-300 ${
            bg.isDark
              ? "border border-white/12 bg-black/30 text-stone-200 group-hover:bg-black/40"
              : "border border-black/5 bg-white/65 text-ink-muted group-hover:bg-white/85"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 transition group-hover:text-[#B83B24]">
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

  // Archetype B: High-Contrast iOS + Editorial Magazine Card
  return (
    <article
      ref={ref}
      className={`akshar-card-lift ios-spring group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-black/[0.08] bg-white shadow-[0_6px_24px_-12px_rgba(17,17,17,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-700 ${TYPE_GLOW_SHADOW[post.type]} ${revealClass}`}
    >
      {peekOverlay}

      {/* Cover Image Header or Gradient Hairline */}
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
          className={`h-1.5 w-full bg-gradient-to-r opacity-85 transition-opacity group-hover:opacity-100 ${typeTheme.stripClass}`}
        />
      )}

      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          {/* Meta row + Peek Flip Button */}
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
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF4EA] px-2 py-0.5 text-[10px] font-semibold text-[#85581F]">
                  <Sparkles className="h-3 w-3" />
                  Featured
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                <Clock className="h-3 w-3" />
                {post.readingTimeMinutes} min
              </span>
              <button
                type="button"
                onClick={() => setPeekOpen(true)}
                aria-label="Quick preview dossier"
                title="Flip for details"
                className="ios-press inline-flex h-6 w-6 items-center justify-center rounded-full border border-black/10 bg-[#F7F4EE] text-ink-muted hover:border-black/25 hover:text-ink"
              >
                <RotateCw className="h-3 w-3" />
              </button>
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
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4">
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
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6F3] px-2 py-0.5 text-[11px] font-medium text-[#2F5D50]">
                <Volume2 className="h-3 w-3" />
                Audio
              </span>
            )}
            <span className="inline-flex items-center gap-1 transition group-hover:text-[#9F2B47]">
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
