"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CATEGORIES } from "@/config/brand";
import { listPublishedPosts } from "@/lib/data/store";
import { PostCard } from "@/components/feed/PostCard";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { InkAtmosphereCanvas } from "@/components/visuals/InkAtmosphereCanvas";
import { LiteraryDivider } from "@/components/visuals/LiteraryOrnaments";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";
import type { Post } from "@/types/domain";

const BENTO_SPANS = [
  "lg:col-span-5", // sahitya
  "lg:col-span-4", // poetry
  "lg:col-span-3", // essays
  "lg:col-span-3", // philosophy
  "lg:col-span-3", // memoir
  "lg:col-span-3", // culture
  "lg:col-span-3", // craft
];

export default function ExplorePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listPublishedPosts({ sort: "trending", limitCount: 30 }).then((rows) => {
      setPosts(rows);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || !gridRef.current) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      gsap.from(gridRef.current!.querySelectorAll("[data-cat-card]"), {
        y: 20,
        scale: 0.96,
        opacity: 0,
        duration: 0.6,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: gridRef.current,
          start: "top 90%",
          once: true,
        },
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <div>
      {/* Full-Bleed WebGL Atmospheric Header */}
      <section className="relative -mt-[70px] overflow-hidden pt-[104px] pb-10 sm:pt-[112px]">
        <InkAtmosphereCanvas
          className="absolute inset-0 h-full w-full"
          variant="warm"
          intensity={1.05}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#FAF6EE]"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Curated Shelves · साहित्य कोष
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Explore{" "}
            <span className="akshar-gradient-text italic">
              Literary Traditions
            </span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Browse Hindi Sahitya, Urdu &amp; Hindustani couplets, reflective
            essays, philosophy, and personal memoirs arranged by tradition.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        {/* Asymmetric Bento Category Mosaic */}
        <div
          ref={gridRef}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12"
        >
          {CATEGORIES.map((cat, idx) => (
            <Link
              key={cat.slug}
              data-cat-card
              href={`/category/${cat.slug}`}
              className={`akshar-card-lift group relative flex min-h-[158px] flex-col justify-between overflow-hidden rounded-3xl border border-border-warm bg-gradient-to-br ${cat.gradientClass} p-6 ${cat.glowClass} ${
                BENTO_SPANS[idx] ?? "lg:col-span-3"
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-2 -bottom-4 select-none font-serif text-7xl font-bold opacity-[0.07] transition-transform duration-500 group-hover:scale-110"
              >
                {cat.hindiLabel}
              </span>
              <div className="relative z-10 flex items-center justify-between">
                <span
                  className={`inline-block rounded-full border px-3 py-0.5 font-serif text-xs font-medium ${cat.tintClass}`}
                >
                  {cat.hindiLabel}
                </span>
                <ArrowUpRight className="h-4 w-4 text-ink-muted transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
              </div>

              <div className="relative z-10 mt-5">
                <h2 className="font-serif text-xl font-semibold text-ink transition group-hover:text-accent">
                  {cat.label}
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Open shelf →
                </p>
              </div>
            </Link>
          ))}
        </div>

        <LiteraryDivider className="my-12" />

        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              Gallery Selection
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
              Editorially Resonant Works
            </h2>
          </div>
        </div>

        {loading ? (
          <FeedSkeleton />
        ) : posts.length === 0 ? (
          <EmptyState
            title="Nothing published yet"
            description="Be the first writer to publish in this shelf."
            actionHref="/studio/new"
            actionLabel="Write now"
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} layout="grid" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
