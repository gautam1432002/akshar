import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";

initializeApp();
const db = getFirestore();

/**
 * Publishes any scheduled literary works whose scheduledAt timestamp has passed.
 */
export const publishScheduledPosts = onSchedule("every 5 minutes", async () => {
  const nowIso = new Date().toISOString();
  const snap = await db
    .collection("posts")
    .where("status", "==", "scheduled")
    .where("scheduledAt", "<=", nowIso)
    .limit(50)
    .get();

  if (snap.empty) return;

  const batch = db.batch();
  snap.docs.forEach((docSnap) => {
    batch.update(docSnap.ref, {
      status: "published",
      publishedAt: nowIso,
      updatedAt: nowIso,
    });
  });
  await batch.commit();
});

/**
 * Aggregates verified quality read events onto the author's user profile.
 */
export const onQualityReadCreated = onDocumentCreated(
  "readEvents/{eventId}",
  async (event) => {
    const data = event.data?.data() as
      | { authorId?: string; qualified?: boolean }
      | undefined;

    if (!data?.qualified || !data.authorId) return;

    await db
      .collection("users")
      .doc(data.authorId)
      .update({
        totalQualityReads: FieldValue.increment(1),
      });
  }
);
