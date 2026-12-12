import { z } from "zod";
import { PROFESSION_BADGES } from "@/config/brand";

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(30)
    .regex(/^[a-z0-9_]+$/, "Only lowercase letters, numbers, and underscores allowed"),
  bio: z.string().trim().max(320, "Bio cannot exceed 320 characters"),
  profession: z.enum(PROFESSION_BADGES),
  professionCustom: z.string().trim().max(40).optional(),
  preferredLanguage: z.enum(["en", "hi", "bilingual"]).optional(),
  upiId: z
    .string()
    .trim()
    .max(80)
    .refine(
      (val) => !val || /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(val),
      "Enter a valid UPI ID (e.g. name@upi) or leave blank"
    )
    .optional(),
});

export const postSubmitSchema = z.object({
  type: z.enum(["blog", "quote", "thought", "story"]),
  title: z.string().trim().min(1, "Title is required").max(160),
  subtitle: z.string().trim().max(240).optional(),
  contentHtml: z.string().min(1, "Content cannot be empty"),
  quoteText: z.string().trim().max(600).optional(),
  quoteAttribution: z.string().trim().max(100).optional(),
  category: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1).max(32)).max(6),
  language: z.enum(["en", "hi", "bilingual"]),
  mood: z.enum(["calm", "romantic", "dark", "vintage"]),
  fontId: z.string().min(1),
});

export const commentSchema = z.object({
  body: z.string().trim().min(2, "Comment is too short").max(1200, "Comment too long"),
});

export const reportSchema = z.object({
  targetType: z.enum(["post", "comment", "user"]),
  targetId: z.string().min(1),
  postId: z.string().optional(),
  reason: z.enum([
    "plagiarism",
    "spam",
    "hate_speech",
    "harassment",
    "misinformation",
    "other",
  ]),
  details: z.string().trim().min(5, "Please describe the issue briefly").max(800),
});

export const tipOrderSchema = z.object({
  authorId: z.string().min(1),
  authorName: z.string().min(1),
  postId: z.string().optional(),
  amountInr: z.number().int().min(10, "Minimum tip is ₹10").max(50000),
  senderName: z.string().trim().min(1).max(60),
  message: z.string().trim().max(240).optional(),
});

export const adminSettingsSchema = z
  .object({
    platformSharePercent: z.number().min(5).max(80),
    creatorPoolPercent: z.number().min(20).max(95),
    estimatedRpmInr: z.number().min(10).max(2000),
    minPayoutInr: z.number().min(100).max(10000),
  })
  .refine((d) => d.platformSharePercent + d.creatorPoolPercent === 100, {
    message: "Platform share and creator pool must sum to 100%",
  });
