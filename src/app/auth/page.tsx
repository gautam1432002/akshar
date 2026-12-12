"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Feather, Sparkles, UserCheck } from "lucide-react";
import { BRAND, PROFESSION_BADGES } from "@/config/brand";
import { DEMO_USERS } from "@/lib/data/demo-seed";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProfessionBadge } from "@/components/ui/ProfessionBadge";
import type { ProfessionBadge as ProfessionType, UserRole } from "@/types/domain";

export default function AuthPage() {
  const router = useRouter();
  const {
    profile,
    isDemoMode,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signInDemoUser,
  } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [profession, setProfession] = useState<ProfessionType>("Author");
  const [role, setRole] = useState<Exclude<UserRole, "admin">>("writer");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail({
          email,
          password,
          displayName,
          profession,
          role,
        });
      }
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setBusy(true);
    try {
      await signInWithGoogle();
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (uid: string) => {
    setBusy(true);
    setError("");
    try {
      await signInDemoUser(uid);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  if (profile) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-2xl border border-border-warm bg-paper-elevated p-8">
          <UserCheck className="mx-auto h-10 w-10 text-accent" />
          <h1 className="mt-4 font-serif text-2xl font-medium">
            Welcome back, {profile.displayName}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Signed in as @{profile.username} ({profile.role})
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push(`/u/${profile.username}`)}
              className="rounded-full border border-border-warm px-5 py-2 text-sm font-medium hover:bg-paper-muted"
            >
              View Profile
            </button>
            <button
              type="button"
              onClick={() => router.push("/studio/new")}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Open Studio
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            {BRAND.name} · {BRAND.hindiName}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-tight text-ink">
            A calm desk for your unhurried words.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            Publish thoughtful essays, Hindi &amp; English Sahitya stories,
            quotes, and fleeting thoughts. Earn fairly through reader appreciation
            and transparent ad-pool revenue sharing.
          </p>

          {isDemoMode && (
            <div className="mt-8 rounded-2xl border border-border-warm bg-paper-elevated p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Instant Preview Personas</span>
              </div>
              <p className="mt-1.5 text-xs text-ink-muted">
                Firebase keys are not set yet. Pick any persona to test writer,
                reader, and admin flows immediately:
              </p>
              <div className="mt-4 space-y-2.5">
                {DEMO_USERS.map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoLogin(u.uid)}
                    className="flex w-full items-center justify-between rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-left transition hover:border-accent"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {u.displayName}
                      </p>
                      <p className="text-xs text-ink-muted">
                        @{u.username} · role: {u.role}
                      </p>
                    </div>
                    <ProfessionBadge profession={u.profession} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="md:col-span-7">
          <div className="rounded-2xl border border-border-warm bg-paper-elevated p-6 sm:p-8">
            <div className="mb-6 flex gap-4 border-b border-border-warm pb-3">
              <button
                type="button"
                onClick={() => setMode("signin")}
                className={`text-sm font-medium pb-1 border-b-2 transition ${
                  mode === "signin"
                    ? "border-accent text-ink"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className={`text-sm font-medium pb-1 border-b-2 transition ${
                  mode === "signup"
                    ? "border-accent text-ink"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                Create account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-border-warm bg-paper px-4 py-2.5 text-sm font-medium text-ink transition hover:border-ink"
            >
              <Feather className="h-4 w-4 text-accent" />
              <span>Continue with Google</span>
            </button>

            <div className="my-6 flex items-center gap-3 text-xs text-ink-muted">
              <div className="h-px flex-1 bg-border-warm" />
              <span>or with email</span>
              <div className="h-px flex-1 bg-border-warm" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <>
                  <div>
                    <label
                      htmlFor="displayName"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Pen name or full name
                    </label>
                    <input
                      id="displayName"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Dr. Ananya Verma"
                      className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profession"
                        className="block text-xs font-medium text-ink-muted"
                      >
                        Profession badge
                      </label>
                      <select
                        id="profession"
                        value={profession}
                        onChange={(e) =>
                          setProfession(e.target.value as ProfessionType)
                        }
                        className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                      >
                        {PROFESSION_BADGES.map((badge) => (
                          <option key={badge} value={badge}>
                            {badge}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="role"
                        className="block text-xs font-medium text-ink-muted"
                      >
                        Primary role
                      </label>
                      <select
                        id="role"
                        value={role}
                        onChange={(e) =>
                          setRole(e.target.value as Exclude<UserRole, "admin">)
                        }
                        className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                      >
                        <option value="writer">Writer &amp; Reader</option>
                        <option value="reader">Reader only</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-ink-muted"
                >
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-accent py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-60"
              >
                {busy
                  ? "Please wait..."
                  : mode === "signin"
                    ? "Sign in"
                    : "Join Akshar"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
