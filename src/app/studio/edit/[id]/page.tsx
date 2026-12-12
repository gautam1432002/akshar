"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getPostById } from "@/lib/data/store";
import { StudioWorkbench } from "@/components/studio/StudioWorkbench";
import { EmptyState } from "@/components/ui/EmptyState";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import type { Post } from "@/types/domain";

export default function EditStudioPage() {
  const params = useParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!params?.id) return;
      const found = await getPostById(params.id);
      if (active) {
        setPost(found);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [params?.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <FeedSkeleton />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Draft not found"
          description="This manuscript may have been deleted."
          actionHref="/studio"
          actionLabel="Back to Desk"
        />
      </div>
    );
  }

  return <StudioWorkbench initialPost={post} />;
}
