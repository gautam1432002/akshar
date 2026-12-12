"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Upload } from "lucide-react";
import { PROFESSION_BADGES } from "@/config/brand";
import { useAuth } from "@/components/auth/AuthProvider";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { isUsernameAvailable, upsertUserProfile } from "@/lib/data/store";
import { uploadMediaFile } from "@/lib/firebase/storage";
import { inspectImageFile } from "@/lib/utils/fileReader";
import { profileUpdateSchema } from "@/lib/validation/schemas";
import type { ProfessionBadge } from "@/types/domain";

export default function ProfileSettingsPage() {
  const { profile, loading, setProfileState } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [profession, setProfession] = useState<ProfessionBadge>("Author");
  const [professionCustom, setProfessionCustom] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<
    "en" | "hi" | "bilingual"
  >("bilingual");
  const [upiId, setUpiId] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoMeta, setPhotoMeta] = useState("");
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setBio(profile.bio);
    setProfession(profile.profession);
    setProfessionCustom(profile.professionCustom ?? "");
    setPreferredLanguage(profile.preferredLanguage ?? "bilingual");
    setUpiId(profile.upiId ?? "");
    setPhotoURL(profile.photoURL ?? "");
  }, [profile]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-paper-muted" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Sign in to edit your profile"
          description="Customize your writer bio, profession badge, and payout preferences."
          actionHref="/auth"
          actionLabel="Sign in"
        />
      </div>
    );
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError("");
    try {
      const preview = await inspectImageFile(file);
      setPhotoURL(preview.dataUrl);
      setPhotoMeta(
        preview.width > 0
          ? `${preview.width}×${preview.height} · ${preview.sizeLabel}`
          : preview.sizeLabel
      );

      const url = await uploadMediaFile({
        file,
        folder: `avatars/${profile.uid}`,
      });
      setPhotoURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload avatar");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSavedNotice(false);

    const parsed = profileUpdateSchema.safeParse({
      displayName,
      username: username.toLowerCase(),
      bio,
      profession,
      professionCustom: profession === "Other" ? professionCustom : "",
      preferredLanguage,
      upiId,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid profile data");
      return;
    }

    setSaving(true);
    try {
      const available = await isUsernameAvailable(
        parsed.data.username,
        profile.uid
      );
      if (!available) {
        setError("That username is already taken. Please choose another.");
        setSaving(false);
        return;
      }

      const updated = await upsertUserProfile({
        ...profile,
        ...parsed.data,
        photoURL,
      });
      setProfileState(updated);
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">
            Writer Profile
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            How readers discover your voice and profession badge.
          </p>
        </div>
        <Link
          href={`/u/${profile.username}`}
          className="text-sm font-medium text-accent hover:underline"
        >
          View public profile →
        </Link>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-border-warm bg-paper-elevated p-6 sm:p-8"
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            {error}
          </div>
        )}
        {savedNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            <span>Profile saved successfully.</span>
          </div>
        )}

        <div className="flex items-center gap-5">
          <UserAvatar name={displayName || profile.displayName} photoURL={photoURL} size="lg" />
          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border-warm bg-paper px-4 py-2 text-xs font-medium text-ink transition hover:border-ink">
              <Upload className="h-3.5 w-3.5 text-accent" />
              <span>{uploadingPhoto ? "Uploading..." : "Upload photo"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="sr-only"
              />
            </label>
            <p className="mt-1.5 text-[11px] text-ink-muted">
              Square JPG or PNG up to 8 MB.
              {photoMeta && <span className="ml-1 text-accent">({photoMeta})</span>}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="p-name"
              className="block text-xs font-medium text-ink-muted"
            >
              Display name
            </label>
            <input
              id="p-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="p-username"
              className="block text-xs font-medium text-ink-muted"
            >
              Username
            </label>
            <input
              id="p-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="p-bio"
            className="block text-xs font-medium text-ink-muted"
          >
            Short literary bio
          </label>
          <textarea
            id="p-bio"
            rows={3}
            maxLength={320}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell readers what you write about..."
            className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="p-prof"
              className="block text-xs font-medium text-ink-muted"
            >
              Profession badge
            </label>
            <select
              id="p-prof"
              value={profession}
              onChange={(e) => setProfession(e.target.value as ProfessionBadge)}
              className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {PROFESSION_BADGES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="p-lang"
              className="block text-xs font-medium text-ink-muted"
            >
              Writing language
            </label>
            <select
              id="p-lang"
              value={preferredLanguage}
              onChange={(e) =>
                setPreferredLanguage(e.target.value as "en" | "hi" | "bilingual")
              }
              className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="bilingual">Bilingual (English &amp; Hindi)</option>
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
            </select>
          </div>
        </div>

        {profession === "Other" && (
          <div>
            <label
              htmlFor="p-custom-prof"
              className="block text-xs font-medium text-ink-muted"
            >
              Custom profession label
            </label>
            <input
              id="p-custom-prof"
              type="text"
              value={professionCustom}
              onChange={(e) => setProfessionCustom(e.target.value)}
              placeholder="e.g. Architect, Filmmaker"
              className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="p-upi"
            className="block text-xs font-medium text-ink-muted"
          >
            UPI ID for creator payouts (optional)
          </label>
          <input
            id="p-upi"
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="name@okaxis"
            className="mt-1.5 w-full rounded-xl border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
