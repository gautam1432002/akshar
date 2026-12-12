"use client";

import React, { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Check, Copy, Download, Share2, Sparkles, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { getBackgroundStyle } from "@/config/backgrounds";
import { getFontById } from "@/config/typography";
import { incrementShareCount } from "@/lib/data/store";
import { CornerFlourish } from "@/components/visuals/LiteraryOrnaments";
import type { BackgroundConfig, Post } from "@/types/domain";

export type CardAspect = "square" | "story" | "wide";

interface ShareCardModalProps {
  post: Post;
  highlightedText?: string;
  onClose: () => void;
}

const ASPECT_CONFIG: Record<
  CardAspect,
  {
    label: string;
    ratioHint: string;
    previewClass: string;
    exportWidth: number;
    exportHeight: number;
  }
> = {
  square: {
    label: "Square",
    ratioHint: "1:1 (Instagram / X)",
    previewClass: "aspect-square max-w-[360px]",
    exportWidth: 1080,
    exportHeight: 1080,
  },
  story: {
    label: "Story",
    ratioHint: "9:16 (WhatsApp / Reels)",
    previewClass: "aspect-[9/16] max-w-[260px]",
    exportWidth: 1080,
    exportHeight: 1920,
  },
  wide: {
    label: "Wide",
    ratioHint: "1.91:1 (LinkedIn / Blog)",
    previewClass: "aspect-[1200/630] max-w-[440px]",
    exportWidth: 1200,
    exportHeight: 630,
  },
};

export function ShareCardModal({
  post,
  highlightedText,
  onClose,
}: ShareCardModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sealCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [aspect, setAspect] = useState<CardAspect>("square");
  const [fontId, setFontId] = useState(post.fontId);
  const [background] = useState<BackgroundConfig>(post.background);
  const [showInkSeal, setShowInkSeal] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const font = getFontById(fontId);
  const bg = getBackgroundStyle(background);
  const cfg = ASPECT_CONFIG[aspect];

  // HTML5 Canvas API: draw crisp terracotta/gold literary ink seal on card corner
  useEffect(() => {
    const canvas = sealCanvasRef.current;
    if (!canvas || !showInkSeal) return;
    if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect(0, 0, size, size);

    const ringColor = bg.isDark ? "rgba(228, 168, 115, 0.72)" : "rgba(180, 76, 46, 0.65)";
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([2, 2.5]);
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = ringColor;
    ctx.font = "600 13px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("अ", cx, cy + 0.5);
  }, [showInkSeal, bg.isDark, aspect]);

  const cardText =
    highlightedText?.trim() || post.quoteText?.trim() || post.excerpt;

  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    setError("");
    try {
      const rect = cardRef.current.getBoundingClientRect();
      const pixelRatio = Math.max(
        2,
        Math.round((cfg.exportWidth / Math.max(1, rect.width)) * 10) / 10
      );

      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio,
      });

      const link = document.createElement("a");
      link.download = `${post.slug}-${aspect}.png`;
      link.href = dataUrl;
      link.click();

      await incrementShareCount(post.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not render image. Try a preset background if external image CORS blocked export."
      );
    } finally {
      setExporting(false);
    }
  };

  const handleCopyQuote = async () => {
    try {
      await navigator.clipboard.writeText(
        `“${cardText}”\n— ${post.authorName} on ${BRAND.name}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export shareable literary card"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/45 p-4 backdrop-blur-md"
    >
      <div className="ios-glass relative my-auto w-full max-w-2xl rounded-[30px] p-6 shadow-2xl">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15 sm:hidden"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share card modal"
          className="ios-press absolute top-4 right-4 rounded-full bg-black/[0.06] p-2 text-ink-muted hover:bg-black/10"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-accent">
          <Share2 className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Shareable Literary Card
          </span>
        </div>
        <h2 className="mt-1 font-serif text-2xl font-medium text-ink">
          Export Quote Card
        </h2>

        {/* Size Switcher */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(Object.keys(ASPECT_CONFIG) as CardAspect[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setAspect(key)}
                className={`rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                  aspect === key
                    ? "border-accent bg-accent/10 font-semibold text-accent"
                    : "border-border-warm bg-paper text-ink hover:border-ink"
                }`}
              >
                <p>{ASPECT_CONFIG[key].label}</p>
                <p className="text-[10px] opacity-75">
                  {ASPECT_CONFIG[key].ratioHint}
                </p>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowInkSeal((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs transition ${
                showInkSeal
                  ? "border-accent bg-accent/10 font-medium text-accent"
                  : "border-border-warm bg-paper text-ink-muted"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ink Seal</span>
            </button>
            <select
              aria-label="Card font"
              value={fontId}
              onChange={(e) => setFontId(e.target.value)}
              className="rounded-xl border border-border-warm bg-paper px-3 py-2 text-xs text-ink"
            >
              <option value={post.fontId}>Post font ({getFontById(post.fontId).name})</option>
              <option value="newsreader">Newsreader (EN)</option>
              <option value="lora">Lora (EN)</option>
              <option value="cormorant">Cormorant Garamond (EN)</option>
              <option value="noto-serif-devanagari">Noto Serif Devanagari (HI)</option>
              <option value="tiro-devanagari">Tiro Devanagari Hindi (HI)</option>
              <option value="kalam">Kalam Handwritten (HI/EN)</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* Card Preview Canvas */}
        <div className="mt-5 flex justify-center rounded-2xl border border-border-warm bg-paper-muted/60 p-6">
          <div
            ref={cardRef}
            style={{ ...bg.style, fontFamily: font.cssFamily }}
            className={`relative flex w-full flex-col justify-between overflow-hidden rounded-xl border border-black/10 p-7 shadow-md ${cfg.previewClass} ${bg.className} ${
              bg.isDark ? "text-[#FAF7F2]" : "text-[#1C1917]"
            }`}
          >
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] opacity-65">
              <span>{BRAND.name}</span>
              <span>{BRAND.hindiName}</span>
            </div>

            {showInkSeal && (
              <>
                <CornerFlourish className="pointer-events-none absolute top-3 left-3 h-6 w-6 opacity-60" />
                <CornerFlourish className="pointer-events-none absolute right-3 bottom-3 h-6 w-6 rotate-180 opacity-60" />
              </>
            )}

            <div className="my-auto py-4">
              <p
                className={`whitespace-pre-line leading-relaxed ${
                  aspect === "wide"
                    ? "text-base sm:text-lg"
                    : aspect === "story"
                      ? "text-lg sm:text-xl"
                      : "text-lg sm:text-xl"
                }`}
              >
                {cardText}
              </p>
            </div>

            <div className="flex items-end justify-between border-t border-current/15 pt-3">
              <div>
                <p className="text-xs font-semibold">
                  {post.quoteAttribution || post.authorName}
                </p>
                <p className="text-[10px] opacity-75">
                  @{post.authorUsername} · {post.authorProfession}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {showInkSeal && (
                  <canvas
                    ref={sealCanvasRef}
                    width={32}
                    height={32}
                    className="h-7 w-7"
                    aria-hidden="true"
                  />
                )}
                <span className="text-[10px] tracking-wider opacity-60">
                  {BRAND.domain}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={handleCopyQuote}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-paper px-4 py-2 text-xs font-medium text-ink hover:border-ink"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                <span>Copied text</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy quote text</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-medium text-white transition hover:bg-accent-hover disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span>
              {exporting
                ? "Rendering PNG…"
                : `Download ${cfg.label} PNG (${cfg.exportWidth}×${cfg.exportHeight})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
