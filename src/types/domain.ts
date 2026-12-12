export type UserRole = "reader" | "writer" | "admin";

export type ProfessionBadge =
  | "Author"
  | "Poet"
  | "Doctor"
  | "Engineer"
  | "Teacher"
  | "Researcher"
  | "Journalist"
  | "Student"
  | "Artist"
  | "Other";

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  email: string;
  photoURL: string;
  bio: string;
  profession: ProfessionBadge;
  professionCustom?: string;
  role: UserRole;
  followerCount: number;
  followingCount: number;
  postCount: number;
  totalQualityReads: number;
  isVerified?: boolean;
  isSuspended?: boolean;
  upiId?: string;
  payoutNotes?: string;
  preferredLanguage?: "en" | "hi" | "bilingual";
  createdAt: string;
  updatedAt: string;
}

export type PostType = "blog" | "quote" | "thought" | "story";
export type PostLanguage = "en" | "hi" | "bilingual";
export type PostStatus = "draft" | "scheduled" | "published" | "hidden";
export type MoodPreset = "calm" | "romantic" | "dark" | "vintage";

export type BackgroundKind = "solid" | "gradient" | "texture" | "image";

export interface BackgroundConfig {
  kind: BackgroundKind;
  id: string;
  label: string;
  value: string;
  textColor: "ink" | "light";
  overlayOpacity?: number;
}

export interface Chapter {
  id: string;
  title: string;
  contentHtml: string;
  wordCount: number;
  order: number;
}

export interface Post {
  id: string;
  slug: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorPhotoURL: string;
  authorProfession: string;
  type: PostType;
  title: string;
  subtitle?: string;
  excerpt: string;
  contentHtml: string;
  quoteText?: string;
  quoteAttribution?: string;
  isSerial?: boolean;
  serialStatus?: "ongoing" | "completed";
  chapters?: Chapter[];
  mood: MoodPreset;
  fontId: string;
  background: BackgroundConfig;
  coverImageUrl?: string;
  audioNarrationUrl?: string;
  backgroundMusicId?: string;
  backgroundMusicUrl?: string;
  category: string;
  tags: string[];
  language: PostLanguage;
  wordCount: number;
  readingTimeMinutes: number;
  status: PostStatus;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  commentCount: number;
  saveCount: number;
  qualityReadCount: number;
  viewCount: number;
  shareCount: number;
  featured?: boolean;
  plagiarismFlag?: boolean;
  plagiarismNotes?: string;
}

export interface ReadingCollection {
  id: string;
  userId: string;
  name: string;
  description?: string;
  postIds: string[];
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorPhotoURL: string;
  authorProfession?: string;
  body: string;
  createdAt: string;
}

export interface ReadEvent {
  id: string;
  postId: string;
  authorId: string;
  userId?: string | null;
  sessionId: string;
  timeOnPageSec: number;
  maxScrollDepth: number;
  qualified: boolean;
  createdAt: string;
}

export interface TipRecord {
  id: string;
  postId?: string;
  authorId: string;
  authorName: string;
  senderId?: string | null;
  senderName: string;
  amountInr: number;
  currency: "INR";
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  status: "created" | "verified" | "demo";
  message?: string;
  createdAt: string;
}

export interface PayoutRecord {
  id: string;
  authorId: string;
  amountInr: number;
  status: "pending" | "processing" | "paid";
  periodLabel: string;
  qualityReads: number;
  adShareInr: number;
  tipsInr: number;
  createdAt: string;
  paidAt?: string | null;
}

export type ReportReason =
  | "plagiarism"
  | "spam"
  | "hate_speech"
  | "harassment"
  | "misinformation"
  | "other";

export interface ReportRecord {
  id: string;
  targetType: "post" | "comment" | "user";
  targetId: string;
  postId?: string;
  targetTitle?: string;
  reportedBy: string;
  reporterName: string;
  reason: ReportReason;
  details: string;
  status: "open" | "resolved" | "dismissed";
  resolvedBy?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureFlags {
  adsEnabled: boolean;
  tipsEnabled: boolean;
  registrationOpen: boolean;
  scheduledPublishing: boolean;
  audioUploadsEnabled: boolean;
  shareCardsEnabled: boolean;
}

export interface PlatformSettings {
  platformSharePercent: number;
  creatorPoolPercent: number;
  estimatedRpmInr: number;
  minPayoutInr: number;
  featureFlags: FeatureFlags;
  updatedAt: string;
  updatedBy: string;
}
