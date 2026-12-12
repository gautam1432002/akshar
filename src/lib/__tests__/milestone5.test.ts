import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { AdSlot } from "@/components/ads/AdSlot";
import { POST as createTipOrder } from "@/app/api/tips/create-order/route";
import { NextRequest } from "next/server";
import { recordQualityRead, listTipsForAuthor } from "@/lib/data/store";

describe("Milestone 5: Monetisation (AdSlot, Razorpay Tips, Quality Reads)", () => {
  it("renders house fallback or sponsored creative in AdSlot", () => {
    render(
      React.createElement(AdSlot, {
        placement: "feed",
        enabled: true,
        provider: "sponsored",
        sponsored: {
          id: "sp_1",
          sponsorName: "Sahitya Press",
          headline: "Discover Indie Hindi Translations",
          description: "Curated print editions shipped monthly.",
          ctaLabel: "Explore catalog",
          ctaHref: "/explore",
        },
      })
    );
    expect(screen.getByText("Discover Indie Hindi Translations")).toBeDefined();
  });

  it("creates a Razorpay demo tip order when keys are unset and validates invalid amounts", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/tips/create-order", {
      method: "POST",
      body: JSON.stringify({
        authorId: "writer_ananya",
        authorName: "Dr. Ananya Verma",
        amountInr: 2,
        senderName: "Reader",
      }),
    });
    const badRes = await createTipOrder(badReq);
    expect(badRes.status).toBe(400);

    const goodReq = new NextRequest("http://localhost:3000/api/tips/create-order", {
      method: "POST",
      body: JSON.stringify({
        authorId: "writer_ananya",
        authorName: "Dr. Ananya Verma",
        amountInr: 100,
        senderName: "Reader",
      }),
    });
    const goodRes = await createTipOrder(goodReq);
    expect(goodRes.status).toBe(200);
    const json = (await goodRes.json()) as { mode: string; orderId: string };
    expect(json.mode).toBe("demo");
    expect(json.orderId).toContain("order_demo_");
  });

  it("records quality reads and lists author tips", async () => {
    await recordQualityRead({
      postId: "post_1",
      authorId: "writer_ananya",
      sessionId: "test_sid_m5",
      timeOnPageSec: 32,
      maxScrollDepth: 75,
      qualified: true,
    });
    const tips = await listTipsForAuthor("writer_ananya");
    expect(tips.length).toBeGreaterThan(0);
  });
});
