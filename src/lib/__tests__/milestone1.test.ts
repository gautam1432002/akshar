import { describe, expect, it } from "vitest";
import {
  countWords,
  createExcerpt,
  estimateReadingTimeMinutes,
  sanitizeRichHtml,
  slugify,
} from "@/lib/utils/text";
import { profileUpdateSchema } from "@/lib/validation/schemas";
import { isUsernameAvailable, toggleFollow, upsertUserProfile } from "@/lib/data/store";
import { DEMO_USERS } from "@/lib/data/demo-seed";

describe("Milestone 1: Text utils, validation, and profile store", () => {
  it("counts English and Hindi Devanagari words accurately", () => {
    expect(countWords("<p>Hello quiet world</p>")).toBe(3);
    expect(countWords("<p>शब्द धीरे से उतरते हैं</p>")).toBe(5);
    expect(estimateReadingTimeMinutes(360)).toBe(2);
    expect(estimateReadingTimeMinutes(20)).toBe(1);
  });

  it("sanitizes unsafe HTML scripts and inline handlers", () => {
    const dirty = '<p onclick="alert(1)">Safe</p><script>evil()</script>';
    const clean = sanitizeRichHtml(dirty);
    expect(clean).toContain("<p>Safe</p>");
    expect(clean).not.toContain("script");
    expect(clean).not.toContain("onclick");
  });

  it("slugifies and generates excerpts cleanly", () => {
    expect(slugify("Rain in Allahabad!")).toBe("rain-in-allahabad");
    expect(createExcerpt("<p>One two three four five</p>", 14)).toBe("One two three…");
  });

  it("validates profile schema including profession badge and UPI ID", () => {
    const valid = profileUpdateSchema.safeParse({
      displayName: "Dr. Ananya Verma",
      username: "ananya_verma",
      bio: "Stories & essays.",
      profession: "Doctor",
      preferredLanguage: "bilingual",
      upiId: "ananya@okaxis",
    });
    expect(valid.success).toBe(true);

    const invalid = profileUpdateSchema.safeParse({
      displayName: "A",
      username: "Bad Handle!",
      bio: "",
      profession: "Doctor",
      upiId: "invalid-upi",
    });
    expect(invalid.success).toBe(false);
  });

  it("persists profile updates and toggles follow counts in store", async () => {
    const available = await isUsernameAvailable("ananya_verma", "writer_ananya");
    expect(available).toBe(true);

    const taken = await isUsernameAvailable("ananya_verma", "writer_kabir");
    expect(taken).toBe(false);

    const updated = await upsertUserProfile({
      ...DEMO_USERS[1],
      bio: "Updated engineer poet bio",
    });
    expect(updated.bio).toBe("Updated engineer poet bio");

    const followed = await toggleFollow("writer_kabir", "writer_radhika");
    expect(typeof followed).toBe("boolean");
  });
});
