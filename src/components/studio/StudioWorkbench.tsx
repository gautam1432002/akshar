"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  Eye,
  Feather,
  ImagePlus,
  Maximize2,
  Minimize2,
  Music,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import { CATEGORIES, POST_TYPE_THEMES } from "@/config/brand";
import {
  ALL_PRESET_BACKGROUNDS,
  AMBIENT_TRACKS,
  GRADIENT_BACKGROUNDS,
  SOLID_BACKGROUNDS,
  TEXTURE_BACKGROUNDS,
  getBackgroundStyle,
} from "@/config/backgrounds";
import { FONT_OPTIONS, MOOD_PRESETS, getFontById } from "@/config/typography";
import { useAuth } from "@/components/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { IOSSegmentedControl } from "@/components/ui/IOSSegmentedControl";
import { RichTextEditor } from "@/components/studio/RichTextEditor";
import { VoiceNarrationRecorder } from "@/components/studio/VoiceNarrationRecorder";
import { savePost } from "@/lib/data/store";
import { uploadMediaFile } from "@/lib/firebase/storage";
import { inspectImageFile } from "@/lib/utils/fileReader";
import {
  countWords,
  createExcerpt,
  estimateReadingTimeMinutes,
  generateUniqueSlug,
  sanitizeRichHtml,
} from "@/lib/utils/text";
import { postSubmitSchema } from "@/lib/validation/schemas";
import type {
  BackgroundConfig,
  Chapter,
  MoodPreset,
  Post,
  PostLanguage,
  PostStatus,
  PostType,
} from "@/types/domain";

interface StudioWorkbenchProps {
  initialPost?: Post | null;
}

const POST_TYPES: { id: PostType; label: string; hint: string }[] = [
  { id: "blog", label: "Blog / Essay", hint: "Long-form thoughts & essays" },
  { id: "story", label: "Sahitya Story", hint: "Short fiction or serial chapters" },
  { id: "quote", label: "Quote", hint: "Couplets, shayari, aphorisms" },
  { id: "thought", label: "Thought", hint: "Brief, resonant reflections" },
];

export function StudioWorkbench({ initialPost }: StudioWorkbenchProps) {
  const router = useRouter();
  const { profile, loading: authLoading } = useAuth();

  const [postId] = useState(
    () => initialPost?.id || `post_${Date.now().toString(36)}`
  );
  const [slug] = useState(() => initialPost?.slug || "");

  const [type, setType] = useState<PostType>(initialPost?.type ?? "blog");
  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? "");
  const [contentHtml, setContentHtml] = useState(
    initialPost?.contentHtml ?? ""
  );
  const [quoteText, setQuoteText] = useState(initialPost?.quoteText ?? "");
  const [quoteAttribution, setQuoteAttribution] = useState(
    initialPost?.quoteAttribution ?? ""
  );

  // Story chapters / serial option
  const [isSerial, setIsSerial] = useState(initialPost?.isSerial ?? false);
  const [serialStatus, setSerialStatus] = useState<"ongoing" | "completed">(
    initialPost?.serialStatus ?? "ongoing"
  );
  const [chapters, setChapters] = useState<Chapter[]>(
    initialPost?.chapters?.length
      ? initialPost.chapters
      : [
          {
            id: "ch_1",
            title: "Chapter 1",
            contentHtml: "",
            wordCount: 0,
            order: 1,
          },
        ]
  );
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  // Mood, Typography & Background
  const [mood, setMood] = useState<MoodPreset>(initialPost?.mood ?? "calm");
  const [fontId, setFontId] = useState(initialPost?.fontId ?? "newsreader");
  const [background, setBackground] = useState<BackgroundConfig>(
    initialPost?.background ?? SOLID_BACKGROUNDS[0]
  );
  const [bgTab, setBgTab] = useState<"solid" | "gradient" | "texture" | "image">(
    initialPost?.background?.kind ?? "solid"
  );

  // Media
  const [coverImageUrl, setCoverImageUrl] = useState(
    initialPost?.coverImageUrl ?? ""
  );
  const [audioNarrationUrl, setAudioNarrationUrl] = useState(
    initialPost?.audioNarrationUrl ?? ""
  );
  const [backgroundMusicId, setBackgroundMusicId] = useState(
    initialPost?.backgroundMusicId ?? "none"
  );
  const [backgroundMusicUrl, setBackgroundMusicUrl] = useState(
    initialPost?.backgroundMusicUrl ?? ""
  );

  // Metadata & Scheduling
  const [category, setCategory] = useState(
    initialPost?.category ?? CATEGORIES[0].slug
  );
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>(initialPost?.tags ?? []);
  const [language, setLanguage] = useState<PostLanguage>(
    initialPost?.language ?? "bilingual"
  );
  const [scheduledAt, setScheduledAt] = useState(
    initialPost?.scheduledAt ? initialPost.scheduledAt.slice(0, 16) : ""
  );
  const [originalWorkDeclared, setOriginalWorkDeclared] = useState(true);

  // UI state
  const [focusMode, setFocusMode] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<
    "idle" | "saving" | "saved"
  >("idle");
  const [publishing, setPublishing] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [coverMeta, setCoverMeta] = useState<string>("");
  const [error, setError] = useState("");
  const firstMountRef = useRef(true);

  const selectedFont = getFontById(fontId);
  const bgStyle = getBackgroundStyle(background);

  const combinedWordCount = useMemo(() => {
    if (type === "quote" || type === "thought") {
      return countWords(quoteText || contentHtml);
    }
    if (type === "story" && isSerial) {
      return chapters.reduce((acc, ch) => acc + countWords(ch.contentHtml), 0);
    }
    return countWords(contentHtml);
  }, [type, isSerial, chapters, contentHtml, quoteText]);

  const readingTimeMinutes = useMemo(
    () => estimateReadingTimeMinutes(combinedWordCount),
    [combinedWordCount]
  );

  const buildPostPayload = useCallback(
    (status: PostStatus): Post => {
      const resolvedTitle =
        title.trim() ||
        (type === "quote" || type === "thought"
          ? quoteText.trim().slice(0, 60) || "Untitled reflection"
          : "Untitled draft");

      const cleanContent = sanitizeRichHtml(
        type === "quote" || type === "thought"
          ? `<p>${quoteText.replace(/\n/g, "<br/>")}</p>`
          : type === "story" && isSerial
            ? chapters[0]?.contentHtml || contentHtml
            : contentHtml
      );

      const normalizedChapters =
        type === "story" && isSerial
          ? chapters.map((c, idx) => ({
              ...c,
              contentHtml: sanitizeRichHtml(c.contentHtml),
              wordCount: countWords(c.contentHtml),
              order: idx + 1,
            }))
          : undefined;

      const resolvedSlug =
        slug || initialPost?.slug || generateUniqueSlug(resolvedTitle);

      return {
        id: postId,
        slug: resolvedSlug,
        authorId: profile?.uid || "",
        authorName: profile?.displayName || "Writer",
        authorUsername: profile?.username || "writer",
        authorPhotoURL: profile?.photoURL || "",
        authorProfession:
          profile?.profession === "Other" && profile?.professionCustom
            ? profile.professionCustom
            : profile?.profession || "Author",
        type,
        title: resolvedTitle,
        subtitle: subtitle.trim() || undefined,
        excerpt:
          type === "quote" || type === "thought"
            ? quoteText.trim().slice(0, 180)
            : createExcerpt(cleanContent, 180),
        contentHtml: cleanContent,
        quoteText:
          type === "quote" || type === "thought" ? quoteText.trim() : undefined,
        quoteAttribution:
          type === "quote" && quoteAttribution.trim()
            ? quoteAttribution.trim()
            : undefined,
        isSerial: type === "story" ? isSerial : false,
        serialStatus: type === "story" && isSerial ? serialStatus : undefined,
        chapters: normalizedChapters,
        mood,
        fontId,
        background,
        coverImageUrl: coverImageUrl || undefined,
        audioNarrationUrl: audioNarrationUrl || undefined,
        backgroundMusicId: backgroundMusicId || undefined,
        backgroundMusicUrl: backgroundMusicUrl || undefined,
        category,
        tags,
        language,
        wordCount: combinedWordCount,
        readingTimeMinutes,
        status,
        scheduledAt:
          status === "scheduled" && scheduledAt
            ? new Date(scheduledAt).toISOString()
            : null,
        publishedAt:
          status === "published"
            ? initialPost?.publishedAt || new Date().toISOString()
            : initialPost?.publishedAt ?? null,
        createdAt: initialPost?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        likeCount: initialPost?.likeCount ?? 0,
        commentCount: initialPost?.commentCount ?? 0,
        saveCount: initialPost?.saveCount ?? 0,
        qualityReadCount: initialPost?.qualityReadCount ?? 0,
        viewCount: initialPost?.viewCount ?? 0,
        shareCount: initialPost?.shareCount ?? 0,
        featured: initialPost?.featured ?? false,
        plagiarismFlag: initialPost?.plagiarismFlag ?? false,
      };
    },
    [
      title,
      type,
      quoteText,
      quoteAttribution,
      isSerial,
      serialStatus,
      chapters,
      contentHtml,
      slug,
      initialPost,
      postId,
      profile,
      subtitle,
      mood,
      fontId,
      background,
      coverImageUrl,
      audioNarrationUrl,
      backgroundMusicId,
      backgroundMusicUrl,
      category,
      tags,
      language,
      combinedWordCount,
      readingTimeMinutes,
      scheduledAt,
    ]
  );

  // Debounced autosave to drafts when editing
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    if (!profile || (!title.trim() && !contentHtml.trim() && !quoteText.trim())) {
      return;
    }

    setAutosaveStatus("saving");
    const timer = setTimeout(async () => {
      try {
        const targetStatus: PostStatus =
          initialPost?.status === "published" ? "published" : "draft";
        await savePost(buildPostPayload(targetStatus));
        setAutosaveStatus("saved");
      } catch {
        setAutosaveStatus("idle");
      }
    }, 1800);

    return () => clearTimeout(timer);
  }, [
    title,
    subtitle,
    contentHtml,
    quoteText,
    chapters,
    mood,
    fontId,
    background,
    category,
    tags,
    language,
    profile,
    initialPost?.status,
    buildPostPayload,
  ]);

  const handleMoodSelect = (nextMood: MoodPreset) => {
    setMood(nextMood);
    const preset = MOOD_PRESETS[nextMood];
    setFontId(preset.defaultFontId);
    if (nextMood === "dark") {
      setBackground(
        SOLID_BACKGROUNDS.find((b) => b.id === "midnight-ink") ??
          ALL_PRESET_BACKGROUNDS[0]
      );
      setBgTab("solid");
    } else if (nextMood === "vintage") {
      setBackground(
        TEXTURE_BACKGROUNDS.find((b) => b.id === "parchment") ??
          ALL_PRESET_BACKGROUNDS[0]
      );
      setBgTab("texture");
    } else if (nextMood === "romantic") {
      setBackground(
        GRADIENT_BACKGROUNDS.find((b) => b.id === "gulmohar-blush") ??
          ALL_PRESET_BACKGROUNDS[0]
      );
      setBgTab("gradient");
    } else {
      setBackground(SOLID_BACKGROUNDS[0]);
      setBgTab("solid");
    }
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const clean = tagInput
        .trim()
        .toLowerCase()
        .replace(/^#/, "")
        .replace(/\s+/g, "-");
      if (clean && !tags.includes(clean) && tags.length < 6) {
        setTags([...tags, clean]);
      }
      setTagInput("");
    }
  };

  const handleFileUpload = async (
    file: File,
    kind: "cover" | "bgImage" | "audioNarration" | "bgMusic"
  ) => {
    if (!profile) return;
    setUploadingMedia(true);
    setError("");
    try {
      // Instant local preview via FileReader API for image files
      if (kind === "cover" || kind === "bgImage") {
        const preview = await inspectImageFile(file);
        if (kind === "cover") {
          setCoverImageUrl(preview.dataUrl);
          if (preview.width > 0) {
            setCoverMeta(`${preview.width}×${preview.height} · ${preview.sizeLabel}`);
          } else {
            setCoverMeta(preview.sizeLabel);
          }
        } else {
          setBackground({
            kind: "image",
            id: "custom-image",
            label: "Custom Image",
            value: preview.dataUrl,
            textColor: "light",
            overlayOpacity: 0.45,
          });
        }
      }

      const folder =
        kind === "audioNarration" || kind === "bgMusic"
          ? `posts/${profile.uid}/audio`
          : `posts/${profile.uid}/images`;
      const url = await uploadMediaFile({ file, folder });
      if (kind === "cover") setCoverImageUrl(url);
      if (kind === "bgImage") {
        setBackground({
          kind: "image",
          id: "custom-image",
          label: "Custom Image",
          value: url,
          textColor: "light",
          overlayOpacity: 0.45,
        });
      }
      if (kind === "audioNarration") setAudioNarrationUrl(url);
      if (kind === "bgMusic") {
        setBackgroundMusicId("custom");
        setBackgroundMusicUrl(url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSaveOrPublish = async (targetStatus: PostStatus) => {
    if (!profile) return;
    setError("");

    if (!originalWorkDeclared && targetStatus !== "draft") {
      setError("Please confirm this work is your original writing.");
      return;
    }

    if (targetStatus === "scheduled" && !scheduledAt) {
      setError("Pick a future date and time to schedule publishing.");
      return;
    }

    const payload = buildPostPayload(targetStatus);
    const parsed = postSubmitSchema.safeParse({
      type: payload.type,
      title: payload.title,
      subtitle: payload.subtitle,
      contentHtml:
        type === "quote" || type === "thought"
          ? payload.quoteText || " "
          : payload.contentHtml,
      quoteText: payload.quoteText,
      quoteAttribution: payload.quoteAttribution,
      category: payload.category,
      tags: payload.tags,
      language: payload.language,
      mood: payload.mood,
      fontId: payload.fontId,
    });

    if (!parsed.success && targetStatus !== "draft") {
      setError(parsed.error.issues[0]?.message ?? "Please complete required fields");
      return;
    }

    setPublishing(true);
    try {
      const saved = await savePost(payload);
      if (targetStatus === "published") {
        router.push(`/p/${saved.slug}`);
      } else {
        router.push("/studio");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save work");
    } finally {
      setPublishing(false);
    }
  };

  const addChapter = () => {
    const nextNum = chapters.length + 1;
    const next: Chapter = {
      id: `ch_${Date.now().toString(36)}`,
      title: `Chapter ${nextNum}`,
      contentHtml: "",
      wordCount: 0,
      order: nextNum,
    };
    setChapters([...chapters, next]);
    setActiveChapterIdx(chapters.length);
  };

  const updateActiveChapter = (patch: Partial<Chapter>) => {
    setChapters((prev) =>
      prev.map((ch, i) => (i === activeChapterIdx ? { ...ch, ...patch } : ch))
    );
  };

  const removeChapter = (idx: number) => {
    if (chapters.length <= 1) return;
    setChapters((prev) => prev.filter((_, i) => i !== idx));
    setActiveChapterIdx(Math.max(0, activeChapterIdx - 1));
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-2xl bg-paper-muted" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Sign in to open the Writing Studio"
          description="Create blogs, quotes, fleeting thoughts, and serial Sahitya stories with Hindi & English typography."
          actionHref="/auth"
          actionLabel="Sign in / Join"
        />
      </div>
    );
  }

  if (profile.role === "reader") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Switch to a Writer role to publish"
          description="Your account is currently set to Reader only. Sign in with a writer account or contact admin to upgrade."
          actionHref="/settings/profile"
          actionLabel="Profile settings"
        />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors ${
        focusMode ? "bg-paper px-4 py-6 sm:px-8" : "mx-auto max-w-7xl px-4 py-6 sm:px-6"
      }`}
    >
      {/* Top iOS Glass Studio Bar */}
      <div className="ios-glass sticky top-3 z-30 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-2.5 sm:rounded-full sm:px-5">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-paper-elevated px-3.5 py-1.5 text-xs font-medium text-ink hover:border-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Desk</span>
          </Link>
          <span className="text-xs text-ink-muted">
            {combinedWordCount} words · {readingTimeMinutes} min read
          </span>
          <span className="text-xs text-ink-muted">
            {autosaveStatus === "saving" && "Autosaving…"}
            {autosaveStatus === "saved" && (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <Check className="h-3 w-3" /> Draft saved
              </span>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-paper-elevated px-3.5 py-1.5 text-xs font-medium text-ink hover:border-ink"
          >
            {focusMode ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit Focus</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Focus Mode</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={() => handleSaveOrPublish("draft")}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-paper-elevated px-4 py-1.5 text-xs font-medium text-ink hover:border-ink"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save draft</span>
          </button>

          {scheduledAt && (
            <button
              type="button"
              disabled={publishing}
              onClick={() => handleSaveOrPublish("scheduled")}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent/10 px-4 py-1.5 text-xs font-medium text-accent hover:bg-accent hover:text-white"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Schedule</span>
            </button>
          )}

          <button
            type="button"
            disabled={publishing}
            onClick={() => handleSaveOrPublish("published")}
            className="ios-press inline-flex items-center gap-1.5 rounded-full bg-[#B83B24] px-5 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-[#992E1A] disabled:opacity-60"
          >
            <Feather className="h-3.5 w-3.5" />
            <span>{publishing ? "Publishing…" : "Publish"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      <div className={focusMode ? "mx-auto max-w-3xl" : "grid gap-8 lg:grid-cols-12"}>
        {/* Main Editorial Canvas */}
        <div className={focusMode ? "w-full" : "lg:col-span-8"}>
          {/* Post Type Switcher */}
          {!focusMode && (
            <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {POST_TYPES.map((pt) => {
                const theme = POST_TYPE_THEMES[pt.id];
                const active = type === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setType(pt.id)}
                    className={`relative overflow-hidden rounded-xl border p-3 text-left transition ${
                      active
                        ? `${theme.pillClass} shadow-xs`
                        : "border-border-warm bg-paper/70 hover:border-ink-muted/40 hover:bg-paper-elevated"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${theme.stripClass}`}
                      />
                    )}
                    <p className="text-xs font-semibold text-ink">{pt.label}</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">{pt.hint}</p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Literary Canvas with chosen Background & Typography */}
          <div
            style={{ ...bgStyle.style, fontFamily: selectedFont.cssFamily }}
            className={`rounded-2xl border border-border-warm p-6 shadow-xs transition-all sm:p-10 ${bgStyle.className} ${
              bgStyle.isDark ? "text-[#FAF7F2]" : "text-ink"
            }`}
          >
            {coverImageUrl && type !== "quote" && type !== "thought" && (
              <div className="relative mb-6 overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverImageUrl}
                  alt="Cover preview"
                  className="max-h-64 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setCoverImageUrl("")}
                  className="absolute top-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white"
                >
                  Remove cover
                </button>
              </div>
            )}

            {type === "quote" || type === "thought" ? (
              <div className="space-y-4 py-6">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Optional title (e.g. सन्नाटे का व्याकरण)"
                  className={`w-full bg-transparent text-sm font-medium focus:outline-none ${
                    bgStyle.isDark
                      ? "placeholder:text-stone-400"
                      : "placeholder:text-stone-400"
                  }`}
                />
                <textarea
                  rows={5}
                  value={quoteText}
                  onChange={(e) => setQuoteText(e.target.value)}
                  placeholder={
                    type === "quote"
                      ? "Write your couplet, quote, or shayari in English or हिन्दी…"
                      : "Capture a quiet thought…"
                  }
                  className={`w-full resize-none bg-transparent text-2xl leading-relaxed focus:outline-none sm:text-3xl ${
                    bgStyle.isDark
                      ? "text-[#FAF7F2] placeholder:text-stone-400"
                      : "text-ink placeholder:text-stone-400"
                  }`}
                />
                {type === "quote" && (
                  <input
                    type="text"
                    value={quoteAttribution}
                    onChange={(e) => setQuoteAttribution(e.target.value)}
                    placeholder="— Attribution (defaults to your pen name)"
                    className="w-full bg-transparent text-sm italic opacity-80 focus:outline-none"
                  />
                )}
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    type === "story"
                      ? "Story title (English or हिन्दी)…"
                      : "Headline of your essay or blog…"
                  }
                  className={`w-full bg-transparent text-3xl font-semibold leading-tight focus:outline-none sm:text-4xl ${
                    bgStyle.isDark
                      ? "text-[#FAF7F2] placeholder:text-stone-400"
                      : "text-ink placeholder:text-stone-400"
                  }`}
                />
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Optional subtitle or logline…"
                  className={`mt-3 mb-6 w-full bg-transparent text-base opacity-80 focus:outline-none ${
                    bgStyle.isDark
                      ? "placeholder:text-stone-400"
                      : "placeholder:text-stone-400"
                  }`}
                />

                {type === "story" && (
                  <div
                    className={`mb-6 rounded-xl border p-3.5 font-sans text-xs ${
                      bgStyle.isDark
                        ? "border-white/15 bg-black/25 text-stone-200"
                        : "border-border-warm bg-paper/75 text-ink"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={isSerial}
                          onChange={(e) => setIsSerial(e.target.checked)}
                          className="accent-[#B44C2E]"
                        />
                        <BookOpen className="h-3.5 w-3.5 text-accent" />
                        <span>Serial story (multiple chapters)</span>
                      </label>

                      {isSerial && (
                        <select
                          value={serialStatus}
                          onChange={(e) =>
                            setSerialStatus(
                              e.target.value as "ongoing" | "completed"
                            )
                          }
                          className="rounded-lg border border-border-warm bg-paper px-2.5 py-1 text-xs text-ink"
                        >
                          <option value="ongoing">Ongoing serial</option>
                          <option value="completed">Completed story</option>
                        </select>
                      )}
                    </div>

                    {isSerial && (
                      <div className="mt-3 space-y-3 border-t border-border-warm/50 pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {chapters.map((ch, idx) => (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => setActiveChapterIdx(idx)}
                              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                                activeChapterIdx === idx
                                  ? "bg-accent text-white"
                                  : "bg-paper-muted text-ink hover:bg-paper"
                              }`}
                            >
                              Ch {idx + 1}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={addChapter}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-accent px-3 py-1 text-xs font-medium text-accent hover:bg-accent/10"
                          >
                            <Plus className="h-3 w-3" /> Add chapter
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={chapters[activeChapterIdx]?.title ?? ""}
                            onChange={(e) =>
                              updateActiveChapter({ title: e.target.value })
                            }
                            placeholder="Chapter title"
                            className="flex-1 rounded-lg border border-border-warm bg-paper px-3 py-1.5 text-xs text-ink"
                          />
                          {chapters.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeChapter(activeChapterIdx)}
                              aria-label="Delete chapter"
                              className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {type === "story" && isSerial ? (
                  <RichTextEditor
                    value={chapters[activeChapterIdx]?.contentHtml ?? ""}
                    onChange={(html) =>
                      updateActiveChapter({
                        contentHtml: html,
                        wordCount: countWords(html),
                      })
                    }
                    fontFamily={selectedFont.cssFamily}
                    isDark={bgStyle.isDark}
                    userId={profile.uid}
                    focusMode={focusMode}
                    placeholder={`Write ${chapters[activeChapterIdx]?.title || "this chapter"}…`}
                  />
                ) : (
                  <RichTextEditor
                    value={contentHtml}
                    onChange={setContentHtml}
                    fontFamily={selectedFont.cssFamily}
                    isDark={bgStyle.isDark}
                    userId={profile.uid}
                    focusMode={focusMode}
                  />
                )}
              </>
            )}
          </div>
        </div>

        {/* Studio Inspector Sidebar (hidden in Focus Mode) */}
        {!focusMode && (
          <aside className="space-y-5 lg:col-span-4">
            {/* Mood & Typography */}
            <section className="rounded-2xl border border-border-warm bg-paper-elevated p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Mood &amp; Typography</span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {(Object.keys(MOOD_PRESETS) as MoodPreset[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleMoodSelect(m)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                      mood === m
                        ? "border-accent bg-accent/10 font-semibold text-accent"
                        : "border-border-warm bg-paper text-ink hover:border-ink"
                    }`}
                  >
                    {MOOD_PRESETS[m].label}
                  </button>
                ))}
              </div>

              <label
                htmlFor="font-picker"
                className="mt-4 block text-xs font-medium text-ink-muted"
              >
                Font family (English &amp; Devanagari हिन्दी)
              </label>
              <select
                id="font-picker"
                value={fontId}
                onChange={(e) => setFontId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-xs text-ink"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.scripts.includes("hi") ? "EN + हिन्दी" : "EN"}) — {f.styleNote}
                  </option>
                ))}
              </select>
            </section>

            {/* Background Picker */}
            <section className="rounded-2xl border border-border-warm bg-paper-elevated p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Canvas Background
              </p>

              <div className="mt-3">
                <IOSSegmentedControl
                  ariaLabel="Canvas background style"
                  size="sm"
                  value={bgTab}
                  onChange={setBgTab}
                  className="w-full justify-between"
                  options={[
                    { value: "solid", label: "Solid" },
                    { value: "gradient", label: "Gradient" },
                    { value: "texture", label: "Texture" },
                    { value: "image", label: "Image" },
                  ]}
                />
              </div>

              <div className="mt-3">
                {bgTab === "solid" && (
                  <div className="grid grid-cols-3 gap-2">
                    {SOLID_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => setBackground(bg)}
                        className={`rounded-xl border p-2 text-left text-[11px] ${
                          background.id === bg.id
                            ? "border-accent ring-1 ring-accent"
                            : "border-border-warm"
                        }`}
                      >
                        <div
                          className="mb-1.5 h-6 w-full rounded-md border border-black/10"
                          style={{ backgroundColor: bg.value }}
                        />
                        <span className="line-clamp-1">{bg.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {bgTab === "gradient" && (
                  <div className="grid grid-cols-2 gap-2">
                    {GRADIENT_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => setBackground(bg)}
                        className={`rounded-xl border p-2 text-left text-[11px] ${
                          background.id === bg.id
                            ? "border-accent ring-1 ring-accent"
                            : "border-border-warm"
                        }`}
                      >
                        <div
                          className="mb-1.5 h-8 w-full rounded-md"
                          style={{ backgroundImage: bg.value }}
                        />
                        <span>{bg.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {bgTab === "texture" && (
                  <div className="grid grid-cols-2 gap-2">
                    {TEXTURE_BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => setBackground(bg)}
                        className={`rounded-xl border p-2 text-left text-[11px] ${
                          background.id === bg.id
                            ? "border-accent ring-1 ring-accent"
                            : "border-border-warm"
                        }`}
                      >
                        <div
                          className={`mb-1.5 h-8 w-full rounded-md border border-black/10 ${bg.value}`}
                        />
                        <span>{bg.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {bgTab === "image" && (
                  <div className="space-y-3">
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border-warm bg-paper p-4 text-xs font-medium text-ink hover:border-accent">
                      <Upload className="h-4 w-4 text-accent" />
                      <span>
                        {uploadingMedia
                          ? "Uploading…"
                          : "Upload custom background image"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleFileUpload(f, "bgImage");
                        }}
                        className="sr-only"
                      />
                    </label>
                    {background.kind === "image" && (
                      <div>
                        <label className="block text-[11px] text-ink-muted">
                          Readability tint (
                          {Math.round((background.overlayOpacity ?? 0.45) * 100)}
                          %)
                        </label>
                        <input
                          type="range"
                          min={0.15}
                          max={0.8}
                          step={0.05}
                          value={background.overlayOpacity ?? 0.45}
                          onChange={(e) =>
                            setBackground({
                              ...background,
                              overlayOpacity: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[#B44C2E]"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Media: Cover, Audio Narration, Background Music */}
            <section className="space-y-3.5 rounded-2xl border border-border-warm bg-paper-elevated p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Media &amp; Soundscape
              </p>

              <div>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-xs hover:border-ink">
                  <span className="inline-flex items-center gap-2 font-medium text-ink">
                    <ImagePlus className="h-4 w-4 text-accent" />
                    {coverImageUrl ? "Change cover image" : "Add cover image"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, "cover");
                    }}
                    className="sr-only"
                  />
                </label>
                {coverMeta && coverImageUrl && (
                  <p className="mt-1 text-[10px] text-ink-muted">
                    Preview ready ({coverMeta})
                  </p>
                )}
              </div>

              <VoiceNarrationRecorder
                disabled={uploadingMedia}
                onAttachAudio={async (file) => {
                  await handleFileUpload(file, "audioNarration");
                }}
              />

              <div>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-xs hover:border-ink">
                  <span className="inline-flex items-center gap-2 font-medium text-ink">
                    <Volume2 className="h-4 w-4 text-accent" />
                    {audioNarrationUrl
                      ? "Replace audio narration file"
                      : "Or upload audio file"}
                  </span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, "audioNarration");
                    }}
                    className="sr-only"
                  />
                </label>
                {audioNarrationUrl && (
                  <div className="mt-2 flex items-center justify-between text-[11px] text-emerald-700">
                    <span>Narration attached</span>
                    <button
                      type="button"
                      onClick={() => setAudioNarrationUrl("")}
                      className="text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="bg-music"
                  className="flex items-center gap-1.5 text-xs font-medium text-ink-muted"
                >
                  <Music className="h-3.5 w-3.5 text-accent" />
                  <span>Background music (optional)</span>
                </label>
                <select
                  id="bg-music"
                  value={backgroundMusicId}
                  onChange={(e) => {
                    setBackgroundMusicId(e.target.value);
                    if (e.target.value !== "custom") setBackgroundMusicUrl("");
                  }}
                  className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-xs text-ink"
                >
                  {AMBIENT_TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                  {backgroundMusicUrl && (
                    <option value="custom">Custom uploaded audio</option>
                  )}
                </select>
                <label className="mt-2 inline-block cursor-pointer text-[11px] font-medium text-accent hover:underline">
                  Or upload custom background track (MP3/WAV)
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, "bgMusic");
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </section>

            {/* Publishing Metadata & Schedule */}
            <section className="space-y-3.5 rounded-2xl border border-border-warm bg-paper-elevated p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                Publishing Details
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="post-cat"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Category
                  </label>
                  <select
                    id="post-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-2.5 py-2 text-xs text-ink"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="post-lang"
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Language
                  </label>
                  <select
                    id="post-lang"
                    value={language}
                    onChange={(e) =>
                      setLanguage(e.target.value as PostLanguage)
                    }
                    className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-2.5 py-2 text-xs text-ink"
                  >
                    <option value="bilingual">Bilingual</option>
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="post-tags"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Tags (press Enter, max 6)
                </label>
                <input
                  id="post-tags"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="sahitya, monsoon, poetry…"
                  className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-xs text-ink"
                />
                {tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-paper-muted px-2.5 py-0.5 text-[11px] text-ink"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() =>
                            setTags(tags.filter((t) => t !== tag))
                          }
                          className="text-ink-muted hover:text-red-700"
                          aria-label={`Remove tag ${tag}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="schedule-at"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Schedule publishing (optional)
                </label>
                <input
                  id="schedule-at"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-xs text-ink"
                />
              </div>

              <label className="flex items-start gap-2 pt-1 text-[11px] text-ink-muted">
                <input
                  type="checkbox"
                  checked={originalWorkDeclared}
                  onChange={(e) => setOriginalWorkDeclared(e.target.checked)}
                  className="mt-0.5 accent-[#B44C2E]"
                />
                <span>
                  I confirm this is my original work and adheres to{" "}
                  <Link href="/guidelines" className="text-accent underline">
                    Akshar content guidelines
                  </Link>
                  .
                </span>
              </label>

              {initialPost?.slug && (
                <Link
                  href={`/p/${initialPost.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" /> View reader page
                </Link>
              )}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}
