import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import {
  addComment,
  createCollection,
  listComments,
  listPublishedPosts,
  toggleLikePost,
  togglePostInCollection,
} from "@/lib/data/store";
import { DEMO_POSTS } from "@/lib/data/demo-seed";
import { ShareCardModal } from "@/components/share/ShareCardModal";

vi.mock("html-to-image", () => ({
  toPng: vi.fn(async () => "data:image/png;base64,iVBORw0KGgo="),
}));

describe("Milestone 3 & 4: Feed, Reader Interactions, Collections & Share Cards", () => {
  it("lists and filters published posts by type and category", async () => {
    const stories = await listPublishedPosts({ type: "story" });
    expect(stories.length).toBeGreaterThan(0);
    expect(stories.every((p) => p.type === "story")).toBe(true);

    const poetry = await listPublishedPosts({ category: "poetry" });
    expect(poetry.length).toBeGreaterThan(0);
    expect(poetry.every((p) => p.category === "poetry")).toBe(true);
  });

  it("toggles likes, adds comments, and saves to collections", async () => {
    const res1 = await toggleLikePost("post_1", "writer_kabir");
    expect(res1.liked).toBe(true);
    const res2 = await toggleLikePost("post_1", "writer_kabir");
    expect(res2.liked).toBe(false);

    await addComment({
      id: "cmt_test_m3",
      postId: "post_2",
      authorId: "writer_ananya",
      authorName: "Dr. Ananya Verma",
      authorUsername: "ananya_verma",
      authorPhotoURL: "",
      body: "Beautiful Hindi couplet!",
      createdAt: new Date().toISOString(),
    });
    const cmts = await listComments("post_2");
    expect(cmts.some((c) => c.id === "cmt_test_m3")).toBe(true);

    const col = await createCollection({
      id: "col_test_m3",
      userId: "writer_kabir",
      name: "Night Thoughts",
      postIds: [],
      isPublic: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const updated = await togglePostInCollection("writer_kabir", col.id, "post_2");
    expect(updated?.postIds).toContain("post_2");
  });

  it("renders ShareCardModal with Square, Story (9:16), and Wide options and highlighted text", () => {
    const quotePost = DEMO_POSTS[1];
    render(
      React.createElement(ShareCardModal, {
        post: quotePost,
        highlightedText: "सन्नाटे का भी अपना एक व्याकरण होता है",
        onClose: () => {},
      })
    );
    expect(screen.getByText("Square")).toBeDefined();
    expect(screen.getByText("Story")).toBeDefined();
    expect(screen.getByText("Wide")).toBeDefined();
    expect(
      screen.getByText("सन्नाटे का भी अपना एक व्याकरण होता है")
    ).toBeDefined();
  });
});
