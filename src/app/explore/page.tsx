"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/config/brand";
import { listPublishedPosts } from "@/lib/data/store";
import { PostCard } from "@/components/feed/PostCard";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { InkAtmosphereCanvas } from "@/components/visuals/InkAtmosphereCanvas";
import { LiteraryDivider } from "@/components/visuals/LiteraryOrnaments";
import { getGsap, prefersReducedMotion } from "@/lib/motion/gsap";
import type { Post } from "@/types/domain";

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
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.05,
        ease: "power2.out",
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="relative mb-8 overflow-hidden rounded-3xl border border-border-warm bg-paper-elevated px-6 py-8 sm:px-8">
        <InkAtmosphereCanvas
          className="absolute inset-0 h-full w-full opacity-85"
          variant="warm"
          intensity={0.9}
        />
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            Curated Shelves
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Explore Categories &amp; Literary Traditions
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Discover Hindi Sahitya, Urdu/Hindustani couplets, reflective essays,
            and serialized stories curated by tradition.
          </p>
        </div>
      </div>

      <div ref={gridRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((cat) => (
          <Link
            key={cat.slug}
            data-cat-card
            href={`/category/${cat.slug}`}
            className="akshar-card-lift rounded-2xl border border-border-warm bg-paper-elevated p-5 hover:border-accent"
          >
            <p className="font-serif text-lg text-accent">{cat.hindiLabel}</p>
            <h2 className="mt-1 font-medium text-ink">{cat.label}</h2>
            <p className="mt-2 text-xs text-ink-muted">
              Browse works →
            </p>
          </Link>
        ))}
      </div>

      <LiteraryDivider className="my-10" />

      <h2 className="mb-5 font-serif text-2xl font-medium text-ink">
        Editorially Resonant Works
      </h2>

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
        <div className="space-y-5">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
