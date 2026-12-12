import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { DEMO_POSTS } from "@/lib/data/demo-seed";
import { adminDb, isAdminConfigured } from "@/lib/firebase/admin";
import { PostReaderView } from "@/components/reader/PostReaderView";
import type { Post } from "@/types/domain";

async function fetchPostForMetadata(slug: string): Promise<Post | null> {
  if (isAdminConfigured && adminDb) {
    try {
      const snap = await adminDb
        .collection("posts")
        .where("slug", "==", slug)
        .limit(1)
        .get();
      if (!snap.empty) {
        return snap.docs[0].data() as Post;
      }
    } catch {
      // Fallback to demo seed
    }
  }
  return DEMO_POSTS.find((p) => p.slug === slug || p.id === slug) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchPostForMetadata(slug);

  if (!post) {
    return {
      title: "Literary Work",
      description: BRAND.subtitle,
    };
  }

  return {
    title: post.title,
    description: post.excerpt,
    authors: [{ name: post.authorName }],
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt ?? post.createdAt,
      authors: [post.authorName],
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PostReaderView slug={slug} />;
}
