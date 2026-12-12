"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { POST_TYPE_THEMES } from "@/config/brand";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";
import type { Post } from "@/types/domain";

interface ManuscriptDeckProps {
  posts: Post[];
}

const DECK_AURA_BY_TYPE: Record<
  Post["type"],
  { cardBg: string; glowA: string; glowB: string; pillAccent: string }
> = {
  story: {
    cardBg: "from-[#141826] via-[#1C2238] to-[#13151F]",
    glowA: "bg-[#3B69B5]/35",
    glowB: "bg-[#B83B24]/25",
    pillAccent: "text-[#9DC0FA]",
  },
  quote: {
    cardBg: "from-[#22141E] via-[#311828] to-[#17131B]",
    glowA: "bg-[#BE185D]/35",
    glowB: "bg-[#D98A36]/25",
    pillAccent: "text-[#F7B2CE]",
  },
  thought: {
    cardBg: "from-[#211A14] via-[#2F2318] to-[#161412]",
    glowA: "bg-[#D98A36]/35",
    glowB: "bg-[#B83B24]/25",
    pillAccent: "text-[#F3CE93]",
  },
  blog: {
    cardBg: "from-[#121E1B] via-[#1A2D28] to-[#131719]",
    glowA: "bg-[#2F7D6B]/35",
    glowB: "bg-[#9A6B2F]/25",
    pillAccent: "text-[#9FE2D1]",
  },
};

/**
 * True 3D iOS-style Flipping & Stacked Manuscript Card Deck.
 * Supports 180-deg 3D flip (front story <-> back literary dossier),
 * GSAP blur+scale stack transitions, pointer 3D tilt, and smooth color-morphing aura.
 */
export function ManuscriptDeck({ posts }: ManuscriptDeckProps) {
  const items = posts.slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deckWrapperRef = useRef<HTMLDivElement | null>(null);
  const flipperRef = useRef<HTMLDivElement | null>(null);

  const count = items.length;
  const activePost = items[activeIdx % Math.max(count, 1)];
  const aura = activePost ? DECK_AURA_BY_TYPE[activePost.type] : DECK_AURA_BY_TYPE.story;

  // GSAP stack entrance: blur -> sharp + depth rise on card change
  useEffect(() => {
    if (prefersReducedMotion() || !deckWrapperRef.current) return;
    const { gsap } = getGsap();
    gsap.fromTo(
      deckWrapperRef.current,
      {
        y: 16,
        scale: 0.94,
        filter: "blur(7px)",
        opacity: 0.72,
      },
      {
        y: 0,
        scale: 1,
        filter: "blur(0px)",
        opacity: 1,
        duration: 0.62,
        ease: "power3.out",
        clearProps: "transform,filter,opacity",
      }
    );
  }, [activeIdx]);

  // GSAP 3D Flip physics (0 <-> 180 deg)
  useEffect(() => {
    if (!flipperRef.current) return;
    if (prefersReducedMotion()) {
      flipperRef.current.style.transform = flipped ? "rotateY(180deg)" : "rotateY(0deg)";
      return;
    }
    const { gsap } = getGsap();
    gsap.to(flipperRef.current, {
      rotateY: flipped ? 180 : 0,
      duration: 0.72,
      ease: "back.out(1.25)",
    });
  }, [flipped]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || !deckWrapperRef.current) return;
    const rect = deckWrapperRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    const { gsap } = getGsap();
    gsap.to(deckWrapperRef.current, {
      rotateY: px * 9,
      rotateX: -py * 9,
      transformPerspective: 1200,
      duration: 0.42,
      ease: "power2.out",
    });
  };

  const handlePointerLeave = () => {
    if (prefersReducedMotion() || !deckWrapperRef.current) return;
    const { gsap } = getGsap();
    gsap.to(deckWrapperRef.current, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.65,
      ease: "elastic.out(1, 0.52)",
    });
  };

  if (!activePost) return null;

  const goNext = () => {
    setFlipped(false);
    setActiveIdx((prev) => (prev + 1) % count);
  };
  const goPrev = () => {
    setFlipped(false);
    setActiveIdx((prev) => (prev - 1 + count) % count);
  };

  return (
    <div className="relative mx-auto w-full max-w-[440px] pt-3 pb-10">
      {/* Dynamic color-transitioning ambient shadow glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-4 rounded-[40px] opacity-65 blur-3xl transition-colors duration-700 ${aura.glowA}`}
      />

      {/* Stacked depth card layers behind active card */}
      {count > 2 && (
        <div
          onClick={goNext}
          aria-hidden="true"
          className="ios-spring absolute inset-x-7 top-0 h-[318px] translate-y-7 scale-[0.90] rotate-[1.8deg] cursor-pointer rounded-[28px] border border-black/8 bg-[#E8E1D4]/90 shadow-sm backdrop-blur-md transition-all duration-300 hover:translate-y-6"
        />
      )}
      {count > 1 && (
        <div
          onClick={goNext}
          aria-hidden="true"
          className="ios-spring absolute inset-x-3.5 top-0 h-[318px] translate-y-3.5 scale-[0.95] -rotate-[1.4deg] cursor-pointer rounded-[28px] border border-white/60 bg-white/80 shadow-md backdrop-blur-md transition-all duration-300 hover:translate-y-2.5"
        />
      )}

      {/* 3D Tilt & Flip Stage */}
      <div
        ref={deckWrapperRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ perspective: "1400px" }}
        className="relative z-10 h-[318px] w-full will-change-transform"
      >
        <div
          ref={flipperRef}
          style={{ transformStyle: "preserve-3d" }}
          className="relative h-full w-full"
        >
          {/* FRONT FACE */}
          <div
            style={{ backfaceVisibility: "hidden" }}
            className={`absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[28px] border border-white/18 bg-gradient-to-br ${aura.cardBg} p-6 text-[#FAF7F2] shadow-[0_32px_64px_-22px_rgba(17,17,17,0.58)] transition-colors duration-700 sm:p-7`}
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full blur-3xl transition-colors duration-700 ${aura.glowA}`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full blur-3xl transition-colors duration-700 ${aura.glowB}`}
            />

            {/* Top iOS Pill Bar + 3D Flip Trigger */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] backdrop-blur-md ${aura.pillAccent}`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Editor’s Desk</span>
              </span>

              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-white/85 backdrop-blur-md">
                  {POST_TYPE_THEMES[activePost.type].label}
                </span>
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  aria-label="Flip card for details"
                  title="Flip card"
                  className="ios-press inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/12 text-white/90 backdrop-blur-md hover:bg-white/25"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Center Literary Excerpt */}
            <Link
              href={`/p/${activePost.slug}`}
              className="group relative z-10 my-4 block"
            >
              {activePost.type === "quote" || activePost.type === "thought" ? (
                <p className="line-clamp-4 font-serif text-xl leading-relaxed text-white transition group-hover:text-[#F3CE93] sm:text-2xl">
                  “{activePost.quoteText || activePost.excerpt}”
                </p>
              ) : (
                <>
                  <h2 className="line-clamp-2 font-serif text-2xl font-medium leading-snug text-white transition group-hover:text-[#F3CE93]">
                    {activePost.title}
                  </h2>
                  <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-stone-300 sm:text-sm">
                    {activePost.excerpt}
                  </p>
                </>
              )}
            </Link>

            {/* Bottom Author & Deck Controls */}
            <div className="relative z-10 flex items-center justify-between border-t border-white/14 pt-3.5">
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
                  <p className="text-xs font-medium text-white">
                    {activePost.authorName}
                  </p>
                  <p className="inline-flex items-center gap-1 text-[10px] text-stone-300/80">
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
                      className="ios-press flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next featured work"
                      className="ios-press flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
                <Link
                  href={`/p/${activePost.slug}`}
                  aria-label="Open featured work"
                  className="ios-press flex h-8 w-8 items-center justify-center rounded-full bg-[#B83B24] text-white shadow-md hover:bg-[#992E1A]"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* BACK FACE (Literary Dossier) */}
          <div
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
            className={`ios-glass-dark absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[28px] bg-gradient-to-br ${aura.cardBg} p-6 text-[#FAF7F2] shadow-[0_32px_64px_-22px_rgba(17,17,17,0.58)] sm:p-7`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E6BE8A]">
                Manuscript Dossier
              </span>
              <button
                type="button"
                onClick={() => setFlipped(false)}
                aria-label="Flip back to story preview"
                className="ios-press inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/12 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md hover:bg-white/25"
              >
                <RotateCw className="h-3 w-3" />
                <span>Front</span>
              </button>
            </div>

            <div className="my-auto space-y-3">
              <p className="font-serif text-lg font-medium text-white line-clamp-1">
                {activePost.title}
              </p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl border border-white/12 bg-white/8 p-2.5 backdrop-blur-md">
                  <p className="text-xs font-semibold text-white">
                    {activePost.wordCount}
                  </p>
                  <p className="text-[10px] text-stone-300">Words</p>
                </div>
                <div className="rounded-2xl border border-white/12 bg-white/8 p-2.5 backdrop-blur-md">
                  <p className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-white">
                    <Heart className="h-3 w-3 text-[#F7B2CE]" />
                    {activePost.likeCount}
                  </p>
                  <p className="text-[10px] text-stone-300">Likes</p>
                </div>
                <div className="rounded-2xl border border-white/12 bg-white/8 p-2.5 backdrop-blur-md">
                  <p className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-white">
                    <MessageCircle className="h-3 w-3 text-[#9DC0FA]" />
                    {activePost.commentCount}
                  </p>
                  <p className="text-[10px] text-stone-300">Notes</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] capitalize text-stone-200">
                  Mood: {activePost.mood}
                </span>
                <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] uppercase text-stone-200">
                  {activePost.language}
                </span>
                {activePost.tags.slice(0, 2).map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] text-stone-300"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            <Link
              href={`/p/${activePost.slug}`}
              className="ios-press inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B83B24] py-2.5 text-xs font-semibold text-white shadow-md hover:bg-[#992E1A]"
            >
              <span>Read Full Piece</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Subtle iOS Page Control Dots */}
      {count > 1 && (
        <div className="mt-9 flex items-center justify-center gap-1.5">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setFlipped(false);
                setActiveIdx(i);
              }}
              aria-label={`Select featured card ${i + 1}`}
              className={`ios-spring h-1.5 rounded-full transition-all duration-300 ${
                i === activeIdx
                  ? "w-6 bg-[#111111]"
                  : "w-1.5 bg-[#111111]/20 hover:bg-[#111111]/45"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
