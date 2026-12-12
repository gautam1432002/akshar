import { NextRequest, NextResponse } from "next/server";
import { tipOrderSchema } from "@/lib/validation/schemas";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = tipOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid tip request" },
        { status: 400 }
      );
    }

    const { authorId, authorName, postId, amountInr } = parsed.data;
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    const isConfigured = Boolean(
      keyId &&
        keySecret &&
        !keyId.includes("xxxxxxxx") &&
        !keySecret.startsWith("your_")
    );

    if (!isConfigured) {
      return NextResponse.json({
        mode: "demo",
        orderId: `order_demo_${Date.now().toString(36)}`,
        amountPaise: amountInr * 100,
        currency: "INR",
      });
    }

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInr * 100,
        currency: "INR",
        receipt: `tip_${Date.now().toString(36)}`,
        notes: {
          authorId,
          authorName,
          postId: postId || "",
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      return NextResponse.json(
        { error: `Razorpay order creation failed: ${errText}` },
        { status: 502 }
      );
    }

    const order = (await rzpRes.json()) as { id: string; amount: number };
    return NextResponse.json({
      mode: "live",
      keyId,
      orderId: order.id,
      amountPaise: order.amount,
      currency: "INR",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
