# Akshar (अक्षर) — Creative Writing & Sahitya Platform

> *Where quiet words linger.* A calm, bilingual (English & Hindi Devanagari) creative writing community for **Blogs, Quotes, Thoughts, and serial Sahitya Stories**, featuring rich typography, paper textures, audio narration, PNG quote-card exports, in-feed native ads with creator revenue sharing, and Razorpay reader tips.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 + Google Fonts (`Newsreader`, `Lora`, `Cormorant Garamond`, `Playfair Display`, `Inter`, `Noto Serif Devanagari`, `Noto Sans Devanagari`, `Tiro Devanagari Hindi`, `Kalam`)
- **Rich Text Editor**: TipTap (`StarterKit`, `Image`, `Highlight`, `TextAlign`, `Typography`, `CharacterCount`, `Placeholder`)
- **Backend**: Firebase Auth (Google + Email/Password), Cloud Firestore, Firebase Storage, Firebase Cloud Functions v2
- **Share Cards**: `html-to-image` (Square `1:1`, Story `9:16`, Wide `1.91:1` PNG exports)
- **Monetisation**: Provider-agnostic `AdSlot` (Google AdSense + sponsored/house fallback) & Razorpay Checkout + HMAC verification
- **Deploy Target**: Vercel (Next.js) + Firebase (Firestore/Storage rules & Cloud Functions)

---

## Folder Structure

```text
akshar/
├── firebase.json                 # Firebase rules, indexes, functions wiring
├── firestore.rules               # Role-based access, validation, rate limits
├── firestore.indexes.json        # Composite query indexes
├── storage.rules                 # Image & audio upload limits + MIME guards
├── env.example                   # Environment template
├── functions/                    # Firebase Cloud Functions v2 (TypeScript)
│   ├── package.json
│   ├── tsconfig.json
│   └── src/index.ts              # Scheduled post publisher + read aggregator
└── src/
    ├── config/
    │   ├── brand.ts              # Platform name, categories, profession badges
    │   ├── typography.ts         # Mood presets + EN/Devanagari fonts
    │   └── backgrounds.ts        # Solids, gradients, paper textures, ambient tracks
    ├── types/domain.ts           # Full TypeScript domain & Firestore schema
    ├── lib/
    │   ├── firebase/             # Client SDK, Admin SDK, Storage uploader
    │   ├── data/                 # Unified repository + demo seed fallback
    │   ├── utils/text.ts         # EN/Hindi word count, reading time, sanitizer
    │   ├── validation/schemas.ts # Zod validation schemas
    │   └── __tests__/            # Vitest milestone suites (1..6)
    ├── components/
    │   ├── auth/                 # AuthProvider context
    │   ├── layout/               # SiteShell header & footer
    │   ├── studio/               # TipTap RichTextEditor, StudioWorkbench, Audio player
    │   ├── feed/                 # HomeFeed, PostCard
    │   ├── reader/               # PostReaderView, SaveToCollectionModal, ReportModal
    │   ├── share/                # ShareCardModal (html-to-image)
    │   ├── ads/                  # Provider-agnostic AdSlot
    │   ├── monetisation/         # TipModal (Razorpay), useQualityReadTracker
    │   └── ui/                   # UserAvatar, ProfessionBadge, Skeleton, EmptyState
    └── app/
        ├── page.tsx              # Home feed (Trending / New / Following)
        ├── auth/page.tsx         # Sign in / Sign up + demo personas
        ├── u/[username]/         # Public writer profile
        ├── settings/profile/     # Edit profile, avatar, profession, UPI ID
        ├── studio/               # Writer desk, /new, /edit/[id], /earnings
        ├── p/[slug]/             # Reader page + dynamic OpenGraph metadata
        ├── explore/              # Categories & curated works
        ├── category/[slug]/      # Category archive
        ├── tag/[tag]/            # Tag archive
        ├── search/               # Full-text client search
        ├── collections/          # Personal & public reading shelves
        ├── admin/                # Moderation, reports, users, revenue share, flags
        ├── guidelines/           # Content & originality charter
        ├── sitemap.ts & robots.ts
        └── api/tips/             # Razorpay create-order & HMAC verify routes
```

---

## Firestore Data Model

- `users/{uid}`: `{ uid, username, displayName, email, photoURL, bio, profession, professionCustom, role ('reader'|'writer'|'admin'), followerCount, followingCount, postCount, totalQualityReads, isVerified, isSuspended, upiId, preferredLanguage, createdAt, updatedAt }`
  - `users/{uid}/collections/{collectionId}`: `{ id, userId, name, postIds, isPublic, createdAt, updatedAt }`
- `usernames/{username}`: `{ uid }` (uniqueness index)
- `posts/{postId}`: `{ id, slug, authorId, authorName, authorUsername, authorProfession, type ('blog'|'quote'|'thought'|'story'), title, subtitle, excerpt, contentHtml, quoteText, quoteAttribution, isSerial, serialStatus, chapters[], mood, fontId, background, coverImageUrl, audioNarrationUrl, backgroundMusicId, backgroundMusicUrl, category, tags[], language, wordCount, readingTimeMinutes, status ('draft'|'scheduled'|'published'|'hidden'), scheduledAt, publishedAt, likeCount, commentCount, saveCount, qualityReadCount, viewCount, shareCount, featured, plagiarismFlag, plagiarismNotes }`
  - `posts/{postId}/likes/{uid}`
  - `posts/{postId}/comments/{commentId}`
- `follows/{followerId}_{followingId}`: `{ followerId, followingId, createdAt }`
- `readEvents/{postId}_{sessionId}`: `{ postId, authorId, userId, sessionId, timeOnPageSec, maxScrollDepth, qualified, createdAt }`
- `tips/{tipId}`: `{ id, postId, authorId, authorName, senderId, senderName, amountInr, razorpayOrderId, razorpayPaymentId, status, message, createdAt }`
- `payouts/{payoutId}`: `{ id, authorId, amountInr, status, periodLabel, qualityReads, adShareInr, tipsInr, createdAt, paidAt }`
- `reports/{reportId}`: `{ id, targetType, targetId, postId, reportedBy, reason, details, status, resolvedBy, createdAt }`
- `settings/platform`: `{ platformSharePercent, creatorPoolPercent, estimatedRpmInr, minPayoutInr, featureFlags }`
- `rateLimits/{uid}`: `{ lastWriteAt }` (2-second write cooldown enforced in `firestore.rules`)

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment**:
   Copy `env.example` to `.env.local`.
   - With `NEXT_PUBLIC_ENABLE_DEMO_DATA=true` and Firebase keys unset, the app runs in **Preview Mode** using `localStorage` + curated demo literary works and personas (Writer, Reader, Admin).
   - Add Firebase client & admin credentials to switch automatically to live Firestore, Auth, and Storage.
   - Add Razorpay test/live keys (`NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`) for live UPI/card tipping.
   - Add Google AdSense IDs (`NEXT_PUBLIC_ADSENSE_CLIENT_ID`, etc.) for live ads.
3. **Run development server & tests**:
   ```bash
   npm run dev
   npm run typecheck
   npm test
   ```

---

## Deploying to Firebase & Vercel

### 1. Firebase Rules, Indexes & Cloud Functions
```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select your Firebase project

# Deploy Firestore security rules, composite indexes & Storage rules
firebase deploy --only firestore,storage

# Build and deploy Cloud Functions (scheduled publishing + quality-read aggregation)
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

### 2. Deploy Next.js Frontend & API Routes to Vercel
1. Push repository to GitHub/GitLab.
2. Import the project in **Vercel**.
3. Add all variables from `env.example` into Vercel Project Settings → **Environment Variables**.
   - Ensure `FIREBASE_ADMIN_PRIVATE_KEY` preserves `\n` escapes.
4. Click **Deploy**. Vercel builds `next build` automatically and serves App Router pages, dynamic OG metadata, `sitemap.xml`, and `/api/tips/*` serverless routes.
