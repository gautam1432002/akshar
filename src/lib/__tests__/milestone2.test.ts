import { describe, expect, it } from "vitest";
import { MOOD_PRESETS, getFontById } from "@/config/typography";
import { ALL_PRESET_BACKGROUNDS, getBackgroundStyle } from "@/config/backgrounds";
import { postSubmitSchema } from "@/lib/validation/schemas";
import { getPostById, savePost } from "@/lib/data/store";
import type { Post } from "@/types/domain";

describe("Milestone 2: Writing Studio, post types, typography, and backgrounds", () => {
  it("resolves English and Hindi Devanagari fonts and mood presets", () => {
    const devanagari = getFontById("tiro-devanagari");
    expect(devanagari.scripts).toContain("hi");
    expect(MOOD_PRESETS.vintage.defaultFontId).toBe("cormorant");
  });

  it("computes background styles for solid, gradient, texture, and image", () => {
    const texture = ALL_PRESET_BACKGROUNDS.find((b) => b.kind === "texture");
    expect(texture).toBeDefined();
    const res = getBackgroundStyle(texture);
    expect(res.className).toContain("texture-");

    const imgRes = getBackgroundStyle({
      kind: "image",
      id: "custom",
      label: "Custom",
      value: "https://example.com/paper.jpg",
      textColor: "light",
      overlayOpacity: 0.5,
    });
    expect(imgRes.isDark).toBe(true);
    expect(imgRes.style.backgroundImage).toContain("paper.jpg");
  });

  it("validates and saves a serial Sahitya story draft and scheduled post", async () => {
    const parsed = postSubmitSchema.safeParse({
      type: "story",
      title: "शाम की पहली चिट्ठी",
      contentHtml: "<p>अध्याय १ की शुरुआत</p>",
      category: "sahitya",
      tags: ["sahitya", "hindi"],
      language: "hi",
      mood: "calm",
      fontId: "noto-serif-devanagari",
    });
    expect(parsed.success).toBe(true);

    const story: Post = {
      id: "test_story_m2",
      slug: "sham-ki-pahli-chitthi",
      authorId: "writer_ananya",
      authorName: "Dr. Ananya Verma",
      authorUsername: "ananya_verma",
      authorPhotoURL: "",
      authorProfession: "Doctor",
      type: "story",
      title: "शाम की पहली चिट्ठी",
      excerpt: "अध्याय १ की शुरुआत",
      contentHtml: "<p>अध्याय १ की शुरुआत</p>",
      isSerial: true,
      serialStatus: "ongoing",
      chapters: [
        {
          id: "c1",
          title: "अध्याय १",
          contentHtml: "<p>अध्याय १ की शुरुआत</p>",
          wordCount: 4,
          order: 1,
        },
      ],
      mood: "calm",
      fontId: "noto-serif-devanagari",
      background: ALL_PRESET_BACKGROUNDS[0],
      category: "sahitya",
      tags: ["sahitya", "hindi"],
      language: "hi",
      wordCount: 4,
      readingTimeMinutes: 1,
      status: "scheduled",
      scheduledAt: "2026-12-20T09:00:00.000Z",
      createdAt: "2026-12-12T10:00:00.000Z",
      updatedAt: "2026-12-12T10:00:00.000Z",
      likeCount: 0,
      commentCount: 0,
      saveCount: 0,
      qualityReadCount: 0,
      viewCount: 0,
      shareCount: 0,
    };

    const saved = await savePost(story);
    expect(saved.status).toBe("scheduled");
    const fetched = await getPostById("test_story_m2");
    expect(fetched?.chapters?.length).toBe(1);
  });
});
