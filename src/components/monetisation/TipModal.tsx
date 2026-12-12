"use client";

import React, { useState } from "react";
import { CheckCircle2, Heart, IndianRupee, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { recordLocalDemoTip } from "@/lib/data/store";

interface TipModalProps {
  authorId: string;
  authorName: string;
  postId?: string;
  onClose: () => void;
}

const PRESET_AMOUNTS = [50, 100, 250, 500];

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export function TipModal({
  authorId,
  authorName,
  postId,
  onClose,
}: TipModalProps) {
  const { profile } = useAuth();
  const [amount, setAmount] = useState(100);
  const [senderName, setSenderName] = useState(
    profile?.displayName || "An appreciative reader"
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleTip = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const res = await fetch("/api/tips/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorId,
          authorName,
          postId,
          amountInr: amount,
          senderName,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create tip order");
      }

      if (data.mode === "demo") {
        await recordLocalDemoTip({
          id: data.orderId,
          postId,
          authorId,
          authorName,
          senderId: profile?.uid ?? null,
          senderName,
          amountInr: amount,
          currency: "INR",
          razorpayOrderId: data.orderId,
          razorpayPaymentId: `pay_demo_${Date.now()}`,
          status: "demo",
          message,
          createdAt: new Date().toISOString(),
        });
        setDone(true);
        setBusy(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Razorpay checkout script failed to load.");
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: "INR",
        name: "Akshar Creator Tip",
        description: `Appreciation for ${authorName}`,
        order_id: data.orderId,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/tips/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...response,
              authorId,
              authorName,
              postId,
              amountInr: amount,
              senderId: profile?.uid ?? null,
              senderName,
              message,
            }),
          });
          if (!verifyRes.ok) {
            setError("Payment verification failed");
          } else {
            setDone(true);
          }
          setBusy(false);
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
        theme: { color: "#B44C2E" },
      });

      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Send a tip to ${authorName}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border-warm bg-paper-elevated p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tip dialog"
          className="absolute top-4 right-4 rounded-full p-1.5 text-ink-muted hover:bg-paper-muted hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        {done ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-700" />
            <h2 className="mt-3 font-serif text-2xl font-medium text-ink">
              Thank you for supporting {authorName}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Your ₹{amount} appreciation has been recorded for the creator.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-full bg-accent px-6 py-2 text-sm font-medium text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleTip} className="space-y-4">
            <div className="flex items-center gap-2 text-accent">
              <Heart className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Creator Appreciation
              </span>
            </div>
            <h2 className="font-serif text-2xl font-medium text-ink">
              Tip {authorName}
            </h2>
            <p className="text-xs text-ink-muted">
              Processed securely via Razorpay (INR). 100% of tips go directly
              toward the writer&apos;s payout ledger (less payment gateway fees).
            </p>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {error}
              </div>
            )}

            <div>
              <span className="block text-xs font-medium text-ink-muted">
                Choose amount (INR)
              </span>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {PRESET_AMOUNTS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(val)}
                    className={`rounded-xl border py-2 text-sm font-medium transition ${
                      amount === val
                        ? "border-accent bg-accent text-white"
                        : "border-border-warm bg-paper text-ink hover:border-ink"
                    }`}
                  >
                    ₹{val}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-border-warm bg-paper px-3 py-2">
                <IndianRupee className="h-4 w-4 text-ink-muted" />
                <input
                  type="number"
                  min={10}
                  max={50000}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value) || 10)}
                  aria-label="Custom tip amount in INR"
                  className="w-full bg-transparent text-sm text-ink focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tip-name"
                className="block text-xs font-medium text-ink-muted"
              >
                Your name
              </label>
              <input
                id="tip-name"
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="tip-msg"
                className="block text-xs font-medium text-ink-muted"
              >
                Encouragement note (optional)
              </label>
              <textarea
                id="tip-msg"
                rows={2}
                maxLength={240}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a warm note for the writer..."
                className="mt-1 w-full rounded-xl border border-border-warm bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-accent py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-60"
            >
              {busy ? "Processing..." : `Send ₹${amount} tip`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
