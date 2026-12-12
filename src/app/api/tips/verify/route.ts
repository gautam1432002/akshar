import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { adminDb, isAdminConfigured } from "@/lib/firebase/admin";
import type { TipRecord } from "@/types/domain";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      authorId,
      authorName,
      postId,
      amountInr,
      senderId,
      senderName,
      message,
    } = body as {
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
      authorId?: string;
      authorName?: string;
      postId?: string;
      amountInr?: number;
      senderId?: string | null;
      senderName?: string;
      message?: string;
    };

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature ||
      !authorId ||
      !amountInr
    ) {
      return NextResponse.json(
        { error: "Missing required payment fields" },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json(
        { error: "Razorpay secret not configured on server" },
        { status: 500 }
      );
    }

    const expectedSig = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSig !== razorpay_signature) {
      return NextResponse.json(
        { error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    const record: TipRecord = {
      id: razorpay_payment_id,
      postId,
      authorId,
      authorName: authorName || "Writer",
      senderId: senderId ?? null,
      senderName: senderName || "Reader",
      amountInr: Number(amountInr),
      currency: "INR",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      status: "verified",
      message,
      createdAt: new Date().toISOString(),
    };

    if (isAdminConfigured && adminDb) {
      await adminDb.collection("tips").doc(record.id).set(record);
    }

    return NextResponse.json({ verified: true, tip: record });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification error" },
      { status: 500 }
    );
  }
}
