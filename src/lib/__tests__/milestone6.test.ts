import { describe, expect, it } from "vitest";
import { adminSettingsSchema } from "@/lib/validation/schemas";
import {
  adminUpdatePost,
  adminUpdateUser,
  createReport,
  getPlatformSettings,
  getPostById,
  getUserProfile,
  resolveReport,
  updatePlatformSettings,
} from "@/lib/data/store";
import { DEFAULT_PLATFORM_SETTINGS } from "@/lib/data/demo-seed";

describe("Milestone 6: Admin Moderation, Safety Reports & Revenue Settings", () => {
  it("validates revenue share percentages sum to 100%", () => {
    expect(
      adminSettingsSchema.safeParse({
        platformSharePercent: 25,
        creatorPoolPercent: 75,
        estimatedRpmInr: 150,
        minPayoutInr: 500,
      }).success
    ).toBe(true);

    expect(
      adminSettingsSchema.safeParse({
        platformSharePercent: 40,
        creatorPoolPercent: 70,
        estimatedRpmInr: 150,
        minPayoutInr: 500,
      }).success
    ).toBe(false);
  });

  it("creates and resolves a plagiarism report and flags the post", async () => {
    const now = new Date().toISOString();
    await createReport({
      id: "rep_test_m6",
      targetType: "post",
      targetId: "post_4",
      postId: "post_4",
      targetTitle: "Nightstand Archives",
      reportedBy: "writer_kabir",
      reporterName: "Kabir Sharma",
      reason: "plagiarism",
      details: "Test plagiarism report verification.",
      status: "open",
      createdAt: now,
      updatedAt: now,
    });

    await resolveReport("rep_test_m6", "resolved", "admin_meera");
    await adminUpdatePost("post_4", {
      plagiarismFlag: true,
      plagiarismNotes: "Under attribution review",
    });

    const flagged = await getPostById("post_4");
    expect(flagged?.plagiarismFlag).toBe(true);
  });

  it("updates user verification/role and persists platform settings", async () => {
    await adminUpdateUser("writer_kabir", { isVerified: true });
    const kabir = await getUserProfile("writer_kabir");
    expect(kabir?.isVerified).toBe(true);

    const updated = await updatePlatformSettings({
      ...DEFAULT_PLATFORM_SETTINGS,
      creatorPoolPercent: 75,
      platformSharePercent: 25,
    });
    expect(updated.creatorPoolPercent).toBe(75);
    const loaded = await getPlatformSettings();
    expect(loaded.platformSharePercent).toBe(25);
  });
});
