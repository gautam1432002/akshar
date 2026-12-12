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
}

const TYPE_LABELS: Record<Post["type"], string> = {
  blog: "Essay / Blog",
  quote: "Quote",
  thought: "Thought",
  story: "Sahitya Story",
};

export function PostCard({ post, showStatusBadge = false }: PostCardProps) {
  const font = getFontById(post.fontId);
  const bg = getBackgroundStyle(post.background);
  const isQuoteOrThought = post.type === "quote" || post.type === "thought";
  const { ref, inView } = useInView<HTMLElement>({ threshold: 0.08, once: true });

  return (
    <article
      ref={ref}
      className={`akshar-card-lift group overflow-hidden rounded-2xl border border-border-warm bg-paper-elevated hover:border-ink-muted/35 ${
        inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
      } transition-all duration-500`}
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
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
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-ink group-hover:text-accent">
                  {post.authorName}
                </span>
                <ProfessionBadge profession={post.authorProfession} />
              </div>
              <p className="text-[11px] text-ink-muted">
                @{post.authorUsername} ·{" "}
                {formatRelativeDate(post.publishedAt || post.updatedAt)}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {showStatusBadge && post.status !== "published" && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-amber-900">
                {post.status}
              </span>
            )}
            <span className="rounded-full border border-border-warm bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
              {TYPE_LABELS[post.type]}
            </span>
          </div>
        </div>

        <Link href={`/p/${post.slug}`} className="mt-4 block">
          {isQuoteOrThought ? (
            <div
              style={{ ...bg.style, fontFamily: font.cssFamily }}
              className={`relative rounded-xl border border-border-warm/60 px-6 py-7 ${bg.className} ${
                bg.isDark ? "text-[#FAF7F2]" : "text-ink"
              }`}
            >
              <CornerFlourish className="pointer-events-none absolute top-2.5 left-2.5 h-6 w-6 opacity-70" />
              <CornerFlourish className="pointer-events-none absolute right-2.5 bottom-2.5 h-6 w-6 rotate-180 opacity-70" />
              <p className="whitespace-pre-line text-lg leading-relaxed sm:text-xl">
                {post.quoteText || post.excerpt}
              </p>
              {post.quoteAttribution && (
                <p
                  className={`mt-3 text-xs tracking-wide ${
                    bg.isDark ? "text-stone-300" : "text-ink-muted"
                  }`}
                >
                  — {post.quoteAttribution}
                </p>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-12">
              <div className={post.coverImageUrl ? "sm:col-span-8" : "sm:col-span-12"}>
                <h2
                  style={{ fontFamily: font.cssFamily }}
                  className="text-xl font-semibold leading-snug text-ink transition group-hover:text-accent sm:text-2xl"
                >
                  {post.title}
                </h2>
                {post.subtitle && (
                  <p className="mt-1 text-sm text-ink-muted">{post.subtitle}</p>
                )}
                <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink-muted">
                  {post.excerpt}
                </p>
              </div>
              {post.coverImageUrl && (
                <div className="sm:col-span-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.coverImageUrl}
                    alt={post.title}
                    className="h-32 w-full rounded-xl border border-border-warm object-cover"
                  />
                </div>
              )}
            </div>
          )}
        </Link>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-warm/70 pt-3.5 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.readingTimeMinutes} min read
            </span>
            {post.isSerial && (
              <span className="inline-flex items-center gap-1 text-accent">
                <BookOpen className="h-3.5 w-3.5" />
                {post.chapters?.length || 1} chapters
              </span>
            )}
            {(post.audioNarrationUrl || (post.backgroundMusicId && post.backgroundMusicId !== "none")) && (
              <span className="inline-flex items-center gap-1">
                <Volume2 className="h-3.5 w-3.5 text-accent" />
                Audio
              </span>
            )}
            {post.featured && (
              <span className="inline-flex items-center gap-1 text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                Featured
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" />
              {post.likeCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {post.commentCount}
            </span>
            {post.tags.slice(0, 2).map((tag) => (
              <Link
                key={tag}
                href={`/tag/${encodeURIComponent(tag)}`}
                className="rounded-full bg-paper-muted px-2.5 py-0.5 text-[11px] hover:text-ink"
              >
                #{tag}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
