"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { POST_TYPE_THEMES } from "@/config/brand";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";
import type { Post } from "@/types/domain";

interface ManuscriptDeckProps {
  posts: Post[];
}

/**
 * iOS-inspired interactive 3D stacked card deck for featured literary works.
 * Tap Next/Prev or click background cards to shuffle smoothly with GSAP spring physics.
 */
export function ManuscriptDeck({ posts }: ManuscriptDeckProps) {
  const items = posts.slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);
  const frontCardRef = useRef<HTMLDivElement | null>(null);

  const count = items.length;
  const activePost = items[activeIdx % Math.max(count, 1)];

  useEffect(() => {
    if (prefersReducedMotion() || !frontCardRef.current) return;
    const { gsap } = getGsap();
    gsap.fromTo(
      frontCardRef.current,
      { y: 14, scale: 0.96, opacity: 0.7 },
      {
        y: 0,
        scale: 1,
        opacity: 1,
        duration: 0.55,
        ease: "power3.out",
        clearProps: "transform,opacity",
      }
    );
  }, [activeIdx]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || !frontCardRef.current) return;
    const rect = frontCardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    const { gsap } = getGsap();
    gsap.to(frontCardRef.current, {
      rotateY: px * 7,
      rotateX: -py * 7,
      transformPerspective: 1100,
      duration: 0.4,
      ease: "power2.out",
    });
  };

  const handlePointerLeave = () => {
    if (prefersReducedMotion() || !frontCardRef.current) return;
    const { gsap } = getGsap();
    gsap.to(frontCardRef.current, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.6,
      ease: "elastic.out(1, 0.55)",
    });
  };

  if (!activePost) return null;

  const goNext = () => setActiveIdx((prev) => (prev + 1) % count);
  const goPrev = () => setActiveIdx((prev) => (prev - 1 + count) % count);

  return (
    <div className="relative mx-auto w-full max-w-[440px] pt-3 pb-10">
      {/* Stacked background card depth layers (iOS Wallet / Reminders feel) */}
      {count > 2 && (
        <div
          onClick={goNext}
          aria-hidden="true"
          className="ios-spring absolute inset-x-6 top-0 h-full translate-y-6 scale-[0.92] cursor-pointer rounded-[28px] border border-black/8 bg-[#EDE7DC] shadow-sm transition-transform hover:translate-y-5"
        />
      )}
      {count > 1 && (
        <div
          onClick={goNext}
          aria-hidden="true"
          className="ios-spring absolute inset-x-3 top-0 h-full translate-y-3 scale-[0.96] cursor-pointer rounded-[28px] border border-black/10 bg-[#FBF8F3] shadow-md transition-transform hover:translate-y-2.5"
        />
      )}

      {/* Active Front Manuscript Card */}
      <div
        ref={frontCardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative z-10 flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[28px] border border-black/10 bg-[#151720] p-6 text-[#FAF7F2] shadow-[0_30px_60px_-22px_rgba(17,17,17,0.45)] will-change-transform sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-[#B83B24]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-[#9A6B2F]/20 blur-3xl"
        />

        {/* Top iOS Pill Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E6BE8A] backdrop-blur-md">
            <Sparkles className="h-3 w-3" />
            <span>Editor’s Desk</span>
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-white/80">
            {POST_TYPE_THEMES[activePost.type].label}
          </span>
        </div>

        {/* Center Literary Excerpt */}
        <Link href={`/p/${activePost.slug}`} className="group relative z-10 my-5 block">
          {activePost.type === "quote" || activePost.type === "thought" ? (
            <p className="line-clamp-4 font-serif text-xl leading-relaxed text-white transition group-hover:text-[#E6BE8A] sm:text-2xl">
              “{activePost.quoteText || activePost.excerpt}”
            </p>
          ) : (
            <>
              <h2 className="line-clamp-2 font-serif text-2xl font-medium leading-snug text-white transition group-hover:text-[#E6BE8A]">
                {activePost.title}
              </h2>
              <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-stone-300 sm:text-sm">
                {activePost.excerpt}
              </p>
            </>
          )}
        </Link>

        {/* Bottom Author & Deck Controls */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/12 pt-4">
          <Link
            href={`/u/${activePost.authorUsername}`}
            className="flex items-center gap-2.5"
          >
            <UserAvatar
              name={activePost.authorName}
              photoURL={activePost.authorPhotoURL}
              size="xs"
            />
            <div>
              <p className="text-xs font-medium text-white">{activePost.authorName}</p>
              <p className="inline-flex items-center gap-1 text-[10px] text-stone-400">
                <BookOpen className="h-3 w-3" />
                {activePost.readingTimeMinutes} min read
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-1.5">
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous featured work"
                  className="ios-press flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next featured work"
                  className="ios-press flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            <Link
              href={`/p/${activePost.slug}`}
              aria-label="Open featured work"
              className="ios-press flex h-8 w-8 items-center justify-center rounded-full bg-[#B83B24] text-white hover:bg-[#992E1A]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Subtle iOS Page Control Dots */}
      {count > 1 && (
        <div className="mt-8 flex items-center justify-center gap-1.5">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIdx(i)}
              aria-label={`Select featured card ${i + 1}`}
              className={`ios-spring h-1.5 rounded-full transition-all duration-300 ${
                i === activeIdx ? "w-5 bg-[#111111]" : "w-1.5 bg-[#111111]/20 hover:bg-[#111111]/40"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
