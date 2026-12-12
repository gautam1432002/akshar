"use client";

import type React from "react";
import { useEffect, useRef } from "react";
import { recordQualityRead } from "@/lib/data/store";

interface TrackerOptions {
  postId: string;
  authorId: string;
  userId?: string | null;
  readingTimeMinutes: number;
  enabled?: boolean;
  targetRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Tracks active visible time on page (verified with IntersectionObserver when targetRef is supplied)
 * and max scroll depth. Records a quality read once the reader spends sufficient engaged time
 * (>= 15s-45s) and reaches >= 45% scroll depth.
 */
export function useQualityReadTracker({
  postId,
  authorId,
  userId,
  readingTimeMinutes,
  enabled = true,
  targetRef,
}: TrackerOptions) {
  const sentRef = useRef(false);
  const activeSecondsRef = useRef(0);
  const maxScrollRef = useRef(0);
  const articleVisibleRef = useRef(true);

  useEffect(() => {
    if (!enabled || !postId || !authorId) return;

    let observer: IntersectionObserver | null = null;
    if (targetRef?.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          articleVisibleRef.current = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.1 }
      );
      observer.observe(targetRef.current);
    }

    const sessionId =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem("akshar_sid") ||
          (() => {
            const id = `sid_${Date.now().toString(36)}_${Math.random()
              .toString(36)
              .slice(2, 7)}`;
            window.sessionStorage.setItem("akshar_sid", id);
            return id;
          })()
        : "server";

    const minSecondsRequired = Math.min(
      45,
      Math.max(15, Math.round(readingTimeMinutes * 18))
    );

    const updateScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      const depth =
        scrollable <= 0
          ? 100
          : Math.min(100, Math.round((window.scrollY / scrollable) * 100));
      if (depth > maxScrollRef.current) {
        maxScrollRef.current = depth;
      }
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });

    const interval = setInterval(() => {
      if (document.visibilityState === "visible" && articleVisibleRef.current) {
        activeSecondsRef.current += 1;
      }
      updateScroll();

      if (
        !sentRef.current &&
        activeSecondsRef.current >= minSecondsRequired &&
        maxScrollRef.current >= 45
      ) {
        sentRef.current = true;
        recordQualityRead({
          postId,
          authorId,
          userId: userId ?? null,
          sessionId,
          timeOnPageSec: activeSecondsRef.current,
          maxScrollDepth: maxScrollRef.current,
          qualified: true,
        }).catch(() => {});
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      window.removeEventListener("scroll", updateScroll);
      observer?.disconnect();
    };
  }, [postId, authorId, userId, readingTimeMinutes, enabled, targetRef]);
}
