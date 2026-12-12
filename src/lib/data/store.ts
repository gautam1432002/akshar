import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_COLLECTIONS,
  DEMO_COMMENTS,
  DEMO_PAYOUTS,
  DEMO_POSTS,
  DEMO_REPORTS,
  DEMO_TIPS,
  DEMO_USERS,
} from "@/lib/data/demo-seed";
import type {
  Comment,
  PayoutRecord,
  PlatformSettings,
  Post,
  ReadingCollection,
  ReportRecord,
  TipRecord,
  UserProfile,
  UserRole,
} from "@/types/domain";

const LS_PREFIX = "akshar_v1_";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readLocal<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(LS_PREFIX + key);
    if (!raw) {
      window.localStorage.setItem(LS_PREFIX + key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

async function touchRateLimit(uid: string): Promise<void> {
  if (!db || !uid) return;
  await setDoc(
    doc(db, "rateLimits", uid),
    { lastWriteAt: new Date().toISOString() },
    { merge: true }
  );
}

// ==========================================
// USERS & PROFILES
// ==========================================

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !db) {
    const users = readLocal<UserProfile[]>("users", DEMO_USERS);
    return users.find((u) => u.uid === uid) ?? null;
  }
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function getUserByUsername(
  username: string
): Promise<UserProfile | null> {
  const clean = username.toLowerCase().trim();
  if (!isFirebaseConfigured || !db) {
    const users = readLocal<UserProfile[]>("users", DEMO_USERS);
    return users.find((u) => u.username.toLowerCase() === clean) ?? null;
  }
  const q = query(
    collection(db, "users"),
    where("username", "==", clean),
    limit(1)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].data() as UserProfile;
}

export async function isUsernameAvailable(
  username: string,
  excludeUid?: string
): Promise<boolean> {
  const existing = await getUserByUsername(username);
  if (!existing) return true;
  return Boolean(excludeUid && existing.uid === excludeUid);
}

export async function upsertUserProfile(profile: UserProfile): Promise<UserProfile> {
  const normalized: UserProfile = {
    ...profile,
    username: profile.username.toLowerCase().trim(),
    updatedAt: new Date().toISOString(),
  };

  if (!isFirebaseConfigured || !db) {
    const users = readLocal<UserProfile[]>("users", DEMO_USERS);
    const idx = users.findIndex((u) => u.uid === normalized.uid);
    if (idx >= 0) {
      users[idx] = normalized;
    } else {
      users.push(normalized);
    }
    writeLocal("users", users);
    return normalized;
  }

  await setDoc(doc(db, "users", normalized.uid), normalized, { merge: true });
  await setDoc(
    doc(db, "usernames", normalized.username),
    { uid: normalized.uid },
    { merge: true }
  );
  return normalized;
}

export async function listAllUsers(): Promise<UserProfile[]> {
  if (!isFirebaseConfigured || !db) {
    return readLocal<UserProfile[]>("users", DEMO_USERS);
  }
  const snap = await getDocs(
    query(collection(db, "users"), orderBy("createdAt", "desc"), limit(100))
  );
  return snap.docs.map((d) => d.data() as UserProfile);
}

export async function adminUpdateUser(
  uid: string,
  patch: Partial<Pick<UserProfile, "role" | "isSuspended" | "isVerified">>
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const users = readLocal<UserProfile[]>("users", DEMO_USERS);
    const idx = users.findIndex((u) => u.uid === uid);
    if (idx >= 0) {
      users[idx] = {
        ...users[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      writeLocal("users", users);
    }
    return;
  }
  await updateDoc(doc(db, "users", uid), {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

// ==========================================
// FOLLOWS
// ==========================================

export async function getFollowingIds(followerId: string): Promise<string[]> {
  if (!followerId) return [];
  if (!isFirebaseConfigured || !db) {
    const map = readLocal<Record<string, string[]>>("follows", {
      writer_ananya: ["writer_radhika"],
    });
    return map[followerId] ?? [];
  }
  const q = query(
    collection(db, "follows"),
    where("followerId", "==", followerId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => String(d.data().followingId));
}

export async function toggleFollow(
  followerId: string,
  followingId: string
): Promise<boolean> {
  if (!followerId || !followingId || followerId === followingId) return false;

  if (!isFirebaseConfigured || !db) {
    const map = readLocal<Record<string, string[]>>("follows", {});
    const current = map[followerId] ?? [];
    const exists = current.includes(followingId);
    map[followerId] = exists
      ? current.filter((id) => id !== followingId)
      : [...current, followingId];
    writeLocal("follows", map);

    const users = readLocal<UserProfile[]>("users", DEMO_USERS);
    const targetIdx = users.findIndex((u) => u.uid === followingId);
    const actorIdx = users.findIndex((u) => u.uid === followerId);
    if (targetIdx >= 0) {
      users[targetIdx].followerCount = Math.max(
        0,
        users[targetIdx].followerCount + (exists ? -1 : 1)
      );
    }
    if (actorIdx >= 0) {
      users[actorIdx].followingCount = Math.max(
        0,
        users[actorIdx].followingCount + (exists ? -1 : 1)
      );
    }
    writeLocal("users", users);
    return !exists;
  }

  const followRef = doc(db, "follows", `${followerId}_${followingId}`);
  const followerRef = doc(db, "users", followerId);
  const targetRef = doc(db, "users", followingId);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(followRef);
    if (snap.exists()) {
      tx.delete(followRef);
      tx.update(targetRef, { followerCount: increment(-1) });
      tx.update(followerRef, { followingCount: increment(-1) });
      return false;
    } else {
      tx.set(followRef, {
        followerId,
        followingId,
        createdAt: new Date().toISOString(),
      });
      tx.update(targetRef, { followerCount: increment(1) });
      tx.update(followerRef, { followingCount: increment(1) });
      return true;
    }
  });
}

// ==========================================
// POSTS (BLOGS, QUOTES, THOUGHTS, STORIES)
// ==========================================

export async function listPublishedPosts(options?: {
  type?: string;
  category?: string;
  tag?: string;
  language?: string;
  sort?: "new" | "trending";
  limitCount?: number;
}): Promise<Post[]> {
  const max = options?.limitCount ?? 50;
  let posts: Post[];

  if (!isFirebaseConfigured || !db) {
    posts = readLocal<Post[]>("posts", DEMO_POSTS).filter(
      (p) => p.status === "published"
    );
  } else {
    const q = query(
      collection(db, "posts"),
      where("status", "==", "published"),
      orderBy(
        options?.sort === "trending" ? "qualityReadCount" : "publishedAt",
        "desc"
      ),
      limit(max)
    );
    const snap = await getDocs(q);
    posts = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Post);
  }

  if (options?.type && options.type !== "all") {
    posts = posts.filter((p) => p.type === options.type);
  }
  if (options?.category) {
    posts = posts.filter((p) => p.category === options.category);
  }
  if (options?.tag) {
    const t = options.tag.toLowerCase();
    posts = posts.filter((p) => p.tags.some((pt) => pt.toLowerCase() === t));
  }
  if (options?.language && options.language !== "all") {
    posts = posts.filter((p) => p.language === options.language);
  }

  if (options?.sort === "trending") {
    posts = [...posts].sort(
      (a, b) =>
        b.qualityReadCount + b.likeCount * 2 - (a.qualityReadCount + a.likeCount * 2)
    );
  } else {
    posts = [...posts].sort((a, b) =>
      (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt)
    );
  }

  return posts.slice(0, max);
}

export async function listAllPostsForAdmin(): Promise<Post[]> {
  if (!isFirebaseConfigured || !db) {
    return readLocal<Post[]>("posts", DEMO_POSTS);
  }
  const snap = await getDocs(
    query(collection(db, "posts"), orderBy("updatedAt", "desc"), limit(120))
  );
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Post);
}

export async function listPostsByAuthor(
  authorId: string,
  includeDrafts = false
): Promise<Post[]> {
  if (!isFirebaseConfigured || !db) {
    const posts = readLocal<Post[]>("posts", DEMO_POSTS).filter(
      (p) => p.authorId === authorId
    );
    return (includeDrafts ? posts : posts.filter((p) => p.status === "published")).sort(
      (a, b) => b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  const q = query(
    collection(db, "posts"),
    where("authorId", "==", authorId),
    orderBy("updatedAt", "desc"),
    limit(80)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Post);
  return includeDrafts ? rows : rows.filter((p) => p.status === "published");
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  if (!isFirebaseConfigured || !db) {
    const posts = readLocal<Post[]>("posts", DEMO_POSTS);
    return posts.find((p) => p.slug === slug || p.id === slug) ?? null;
  }
  const q = query(collection(db, "posts"), where("slug", "==", slug), limit(1));
  const snap = await getDocs(q);
  if (!snap.empty) {
    const d = snap.docs[0];
    return { ...d.data(), id: d.id } as Post;
  }
  const byId = await getDoc(doc(db, "posts", slug));
  return byId.exists() ? ({ ...byId.data(), id: byId.id } as Post) : null;
}

export async function getPostById(id: string): Promise<Post | null> {
  if (!isFirebaseConfigured || !db) {
    const posts = readLocal<Post[]>("posts", DEMO_POSTS);
    return posts.find((p) => p.id === id) ?? null;
  }
  const snap = await getDoc(doc(db, "posts", id));
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as Post) : null;
}

export async function savePost(post: Post): Promise<Post> {
  const now = new Date().toISOString();
  const payload: Post = {
    ...post,
    updatedAt: now,
    publishedAt:
      post.status === "published" ? post.publishedAt || now : post.publishedAt ?? null,
  };

  if (!isFirebaseConfigured || !db) {
    const posts = readLocal<Post[]>("posts", DEMO_POSTS);
    const idx = posts.findIndex((p) => p.id === payload.id);
    if (idx >= 0) {
      posts[idx] = payload;
    } else {
      posts.unshift(payload);
    }
    writeLocal("posts", posts);
    return payload;
  }

  await touchRateLimit(payload.authorId);
  await setDoc(doc(db, "posts", payload.id), payload, { merge: true });
  return payload;
}

export async function adminUpdatePost(
  postId: string,
  patch: Partial<
    Pick<Post, "status" | "featured" | "plagiarismFlag" | "plagiarismNotes">
  >
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const posts = readLocal<Post[]>("posts", DEMO_POSTS);
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx >= 0) {
      posts[idx] = { ...posts[idx], ...patch, updatedAt: new Date().toISOString() };
      writeLocal("posts", posts);
    }
    return;
  }
  await updateDoc(doc(db, "posts", postId), {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export async function deletePost(postId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const posts = readLocal<Post[]>("posts", DEMO_POSTS).filter(
      (p) => p.id !== postId
    );
    writeLocal("posts", posts);
    return;
  }
  await deleteDoc(doc(db, "posts", postId));
}

export async function isPostLiked(postId: string, userId: string): Promise<boolean> {
  if (!userId) return false;
  if (!isFirebaseConfigured || !db) {
    const likes = readLocal<Record<string, string[]>>("likes", {});
    return (likes[postId] ?? []).includes(userId);
  }
  const snap = await getDoc(doc(db, "posts", postId, "likes", userId));
  return snap.exists();
}

export async function toggleLikePost(
  postId: string,
  userId: string
): Promise<{ liked: boolean; likeCount: number }> {
  if (!isFirebaseConfigured || !db) {
    const likes = readLocal<Record<string, string[]>>("likes", {});
    const current = likes[postId] ?? [];
    const exists = current.includes(userId);
    likes[postId] = exists
      ? current.filter((id) => id !== userId)
      : [...current, userId];
    writeLocal("likes", likes);

    const posts = readLocal<Post[]>("posts", DEMO_POSTS);
    const idx = posts.findIndex((p) => p.id === postId);
    let nextCount = 0;
    if (idx >= 0) {
      nextCount = Math.max(0, posts[idx].likeCount + (exists ? -1 : 1));
      posts[idx].likeCount = nextCount;
      writeLocal("posts", posts);
    }
    return { liked: !exists, likeCount: nextCount };
  }

  const likeRef = doc(db, "posts", postId, "likes", userId);
  const postRef = doc(db, "posts", postId);
  return runTransaction(db, async (tx) => {
    const [likeSnap, postSnap] = await Promise.all([
      tx.get(likeRef),
      tx.get(postRef),
    ]);
    const curr = (postSnap.data()?.likeCount as number) ?? 0;
    if (likeSnap.exists()) {
      tx.delete(likeRef);
      tx.update(postRef, { likeCount: increment(-1) });
      return { liked: false, likeCount: Math.max(0, curr - 1) };
    } else {
      tx.set(likeRef, { userId, createdAt: new Date().toISOString() });
      tx.update(postRef, { likeCount: increment(1) });
      return { liked: true, likeCount: curr + 1 };
    }
  });
}

export async function incrementShareCount(postId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const posts = readLocal<Post[]>("posts", DEMO_POSTS);
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx >= 0) {
      posts[idx].shareCount += 1;
      writeLocal("posts", posts);
    }
    return;
  }
  await updateDoc(doc(db, "posts", postId), { shareCount: increment(1) });
}

// ==========================================
// COMMENTS
// ==========================================

export async function listComments(postId: string): Promise<Comment[]> {
  if (!isFirebaseConfigured || !db) {
    return readLocal<Comment[]>("comments", DEMO_COMMENTS)
      .filter((c) => c.postId === postId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const snap = await getDocs(
    query(
      collection(db, "posts", postId, "comments"),
      orderBy("createdAt", "desc"),
      limit(100)
    )
  );
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Comment);
}

export async function addComment(comment: Comment): Promise<Comment> {
  if (!isFirebaseConfigured || !db) {
    const comments = readLocal<Comment[]>("comments", DEMO_COMMENTS);
    comments.unshift(comment);
    writeLocal("comments", comments);
    const posts = readLocal<Post[]>("posts", DEMO_POSTS);
    const idx = posts.findIndex((p) => p.id === comment.postId);
    if (idx >= 0) {
      posts[idx].commentCount += 1;
      writeLocal("posts", posts);
    }
    return comment;
  }
  await touchRateLimit(comment.authorId);
  await setDoc(doc(db, "posts", comment.postId, "comments", comment.id), comment);
  await updateDoc(doc(db, "posts", comment.postId), {
    commentCount: increment(1),
  });
  return comment;
}

export async function deleteComment(postId: string, commentId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const comments = readLocal<Comment[]>("comments", DEMO_COMMENTS).filter(
      (c) => c.id !== commentId
    );
    writeLocal("comments", comments);
    return;
  }
  await deleteDoc(doc(db, "posts", postId, "comments", commentId));
  await updateDoc(doc(db, "posts", postId), { commentCount: increment(-1) });
}

// ==========================================
// SAVED READING COLLECTIONS
// ==========================================

export async function listUserCollections(
  userId: string
): Promise<ReadingCollection[]> {
  if (!userId) return [];
  if (!isFirebaseConfigured || !db) {
    return readLocal<ReadingCollection[]>("collections", DEMO_COLLECTIONS).filter(
      (c) => c.userId === userId
    );
  }
  const snap = await getDocs(
    query(
      collection(db, "users", userId, "collections"),
      orderBy("updatedAt", "desc")
    )
  );
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as ReadingCollection);
}

export async function createCollection(
  col: ReadingCollection
): Promise<ReadingCollection> {
  if (!isFirebaseConfigured || !db) {
    const cols = readLocal<ReadingCollection[]>("collections", DEMO_COLLECTIONS);
    cols.unshift(col);
    writeLocal("collections", cols);
    return col;
  }
  await setDoc(doc(db, "users", col.userId, "collections", col.id), col);
  return col;
}

export async function togglePostInCollection(
  userId: string,
  collectionId: string,
  postId: string
): Promise<ReadingCollection | null> {
  if (!isFirebaseConfigured || !db) {
    const cols = readLocal<ReadingCollection[]>("collections", DEMO_COLLECTIONS);
    const idx = cols.findIndex((c) => c.id === collectionId && c.userId === userId);
    if (idx < 0) return null;
    const exists = cols[idx].postIds.includes(postId);
    cols[idx].postIds = exists
      ? cols[idx].postIds.filter((id) => id !== postId)
      : [...cols[idx].postIds, postId];
    cols[idx].updatedAt = new Date().toISOString();
    writeLocal("collections", cols);

    const posts = readLocal<Post[]>("posts", DEMO_POSTS);
    const pidx = posts.findIndex((p) => p.id === postId);
    if (pidx >= 0) {
      posts[pidx].saveCount = Math.max(0, posts[pidx].saveCount + (exists ? -1 : 1));
      writeLocal("posts", posts);
    }
    return cols[idx];
  }

  const colRef = doc(db, "users", userId, "collections", collectionId);
  const snap = await getDoc(colRef);
  if (!snap.exists()) return null;
  const data = snap.data() as ReadingCollection;
  const exists = data.postIds.includes(postId);
  const nextIds = exists
    ? data.postIds.filter((id) => id !== postId)
    : [...data.postIds, postId];
  const updated = {
    ...data,
    postIds: nextIds,
    updatedAt: new Date().toISOString(),
  };
  await updateDoc(colRef, {
    postIds: nextIds,
    updatedAt: updated.updatedAt,
  });
  await updateDoc(doc(db, "posts", postId), {
    saveCount: increment(exists ? -1 : 1),
  });
  return updated;
}

// ==========================================
// QUALITY READS, TIPS & PAYOUTS
// ==========================================

export async function recordQualityRead(params: {
  postId: string;
  authorId: string;
  userId?: string | null;
  sessionId: string;
  timeOnPageSec: number;
  maxScrollDepth: number;
  qualified: boolean;
}): Promise<void> {
  const eventId = `${params.postId}_${params.sessionId}`;

  if (!isFirebaseConfigured || !db) {
    const recorded = readLocal<string[]>("quality_read_sessions", []);
    if (recorded.includes(eventId)) return;
    if (params.qualified) {
      recorded.push(eventId);
      writeLocal("quality_read_sessions", recorded);
      const posts = readLocal<Post[]>("posts", DEMO_POSTS);
      const idx = posts.findIndex((p) => p.id === params.postId);
      if (idx >= 0) {
        posts[idx].qualityReadCount += 1;
        posts[idx].viewCount += 1;
        writeLocal("posts", posts);
      }
      const users = readLocal<UserProfile[]>("users", DEMO_USERS);
      const uidx = users.findIndex((u) => u.uid === params.authorId);
      if (uidx >= 0) {
        users[uidx].totalQualityReads += 1;
        writeLocal("users", users);
      }
    }
    return;
  }

  await setDoc(
    doc(db, "readEvents", eventId),
    {
      id: eventId,
      ...params,
      createdAt: new Date().toISOString(),
    },
    { merge: true }
  );

  if (params.qualified) {
    await updateDoc(doc(db, "posts", params.postId), {
      qualityReadCount: increment(1),
      viewCount: increment(1),
    });
  }
}

export async function listTipsForAuthor(authorId: string): Promise<TipRecord[]> {
  if (!isFirebaseConfigured || !db) {
    return readLocal<TipRecord[]>("tips", DEMO_TIPS)
      .filter((t) => t.authorId === authorId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const snap = await getDocs(
    query(
      collection(db, "tips"),
      where("authorId", "==", authorId),
      orderBy("createdAt", "desc"),
      limit(100)
    )
  );
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as TipRecord);
}

export async function recordLocalDemoTip(tip: TipRecord): Promise<TipRecord> {
  const tips = readLocal<TipRecord[]>("tips", DEMO_TIPS);
  tips.unshift(tip);
  writeLocal("tips", tips);
  return tip;
}

export async function listPayoutsForAuthor(
  authorId: string
): Promise<PayoutRecord[]> {
  if (!isFirebaseConfigured || !db) {
    return readLocal<PayoutRecord[]>("payouts", DEMO_PAYOUTS)
      .filter((p) => p.authorId === authorId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const snap = await getDocs(
    query(
      collection(db, "payouts"),
      where("authorId", "==", authorId),
      orderBy("createdAt", "desc"),
      limit(50)
    )
  );
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as PayoutRecord);
}

export async function requestPayout(payout: PayoutRecord): Promise<PayoutRecord> {
  if (!isFirebaseConfigured || !db) {
    const payouts = readLocal<PayoutRecord[]>("payouts", DEMO_PAYOUTS);
    payouts.unshift(payout);
    writeLocal("payouts", payouts);
    return payout;
  }
  await setDoc(doc(db, "payouts", payout.id), payout);
  return payout;
}

// ==========================================
// REPORTS & ADMIN SETTINGS
// ==========================================

export async function createReport(report: ReportRecord): Promise<ReportRecord> {
  if (!isFirebaseConfigured || !db) {
    const reports = readLocal<ReportRecord[]>("reports", DEMO_REPORTS);
    reports.unshift(report);
    writeLocal("reports", reports);
    return report;
  }
  await touchRateLimit(report.reportedBy);
  await setDoc(doc(db, "reports", report.id), report);
  return report;
}

export async function listReports(): Promise<ReportRecord[]> {
  if (!isFirebaseConfigured || !db) {
    return readLocal<ReportRecord[]>("reports", DEMO_REPORTS).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }
  const snap = await getDocs(
    query(collection(db, "reports"), orderBy("createdAt", "desc"), limit(100))
  );
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as ReportRecord);
}

export async function resolveReport(
  reportId: string,
  status: "resolved" | "dismissed",
  resolvedBy: string,
  resolutionNote?: string
): Promise<void> {
  const now = new Date().toISOString();
  if (!isFirebaseConfigured || !db) {
    const reports = readLocal<ReportRecord[]>("reports", DEMO_REPORTS);
    const idx = reports.findIndex((r) => r.id === reportId);
    if (idx >= 0) {
      reports[idx] = {
        ...reports[idx],
        status,
        resolvedBy,
        resolutionNote,
        updatedAt: now,
      };
      writeLocal("reports", reports);
    }
    return;
  }
  await updateDoc(doc(db, "reports", reportId), {
    status,
    resolvedBy,
    resolutionNote: resolutionNote ?? "",
    updatedAt: now,
  });
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  if (!isFirebaseConfigured || !db) {
    return readLocal<PlatformSettings>(
      "platform_settings",
      DEFAULT_PLATFORM_SETTINGS
    );
  }
  const snap = await getDoc(doc(db, "settings", "platform"));
  return snap.exists()
    ? (snap.data() as PlatformSettings)
    : DEFAULT_PLATFORM_SETTINGS;
}

export async function updatePlatformSettings(
  settings: PlatformSettings
): Promise<PlatformSettings> {
  if (!isFirebaseConfigured || !db) {
    writeLocal("platform_settings", settings);
    return settings;
  }
  await setDoc(doc(db, "settings", "platform"), settings, { merge: true });
  return settings;
}

export function canUserWrite(role?: UserRole): boolean {
  return role === "writer" || role === "admin";
}
