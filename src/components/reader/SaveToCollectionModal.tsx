"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Check, Plus, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  createCollection,
  listUserCollections,
  togglePostInCollection,
} from "@/lib/data/store";
import type { ReadingCollection } from "@/types/domain";

interface SaveToCollectionModalProps {
  postId: string;
  onClose: () => void;
  onSavedChange?: (saved: boolean) => void;
}

export function SaveToCollectionModal({
  postId,
  onClose,
  onSavedChange,
}: SaveToCollectionModalProps) {
  const { profile } = useAuth();
  const [collections, setCollections] = useState<ReadingCollection[]>([]);
  const [newName, setNewName] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) {
      setLoading(false);
      return;
    }
    listUserCollections(profile.uid).then((cols) => {
      setCollections(cols);
      setLoading(false);
    });
  }, [profile]);

  const handleToggle = async (collectionId: string) => {
    if (!profile) return;
    const updated = await togglePostInCollection(profile.uid, collectionId, postId);
    if (!updated) return;
    setCollections((prev) =>
      prev.map((c) => (c.id === collectionId ? updated : c))
    );
    const anySaved = collections.some((c) =>
      c.id === collectionId
        ? updated.postIds.includes(postId)
        : c.postIds.includes(postId)
    );
    onSavedChange?.(anySaved);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newName.trim()) return;
    const now = new Date().toISOString();
    const created = await createCollection({
      id: `col_${Date.now().toString(36)}`,
      userId: profile.uid,
      name: newName.trim(),
      postIds: [postId],
      isPublic,
      createdAt: now,
      updatedAt: now,
    });
    setCollections((prev) => [created, ...prev]);
    setNewName("");
    onSavedChange?.(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Save to reading collection"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border-warm bg-paper-elevated p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded-full p-1.5 text-ink-muted hover:bg-paper-muted"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-accent">
          <Bookmark className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Reading Shelf
          </span>
        </div>
        <h2 className="mt-1 font-serif text-2xl font-medium text-ink">
          Save to Collection
        </h2>

        {!profile ? (
          <p className="mt-4 text-sm text-ink-muted">
            Sign in to organize your favourite stories and essays into personal
            shelves.
          </p>
        ) : (
          <>
            <div className="mt-4 max-h-52 space-y-2 overflow-y-auto">
              {loading ? (
                <div className="h-20 animate-pulse rounded-xl bg-paper-muted" />
              ) : collections.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  No collections yet. Create your first shelf below.
                </p>
              ) : (
                collections.map((col) => {
                  const active = col.postIds.includes(postId);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => handleToggle(col.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm transition ${
                        active
                          ? "border-accent bg-accent/10 font-medium text-ink"
                          : "border-border-warm bg-paper text-ink hover:border-ink"
                      }`}
                    >
                      <div>
                        <p>{col.name}</p>
                        <p className="text-[11px] text-ink-muted">
                          {col.postIds.length} works ·{" "}
                          {col.isPublic ? "Public" : "Private"}
                        </p>
                      </div>
                      {active && <Check className="h-4 w-4 text-accent" />}
                    </button>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleCreate}
              className="mt-5 space-y-2.5 border-t border-border-warm pt-4"
            >
              <p className="text-xs font-medium text-ink-muted">
                Create new collection
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Late Night Shayari"
                  className="flex-1 rounded-xl border border-border-warm bg-paper px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-ink px-3.5 py-2 text-xs font-medium text-white hover:bg-ink/90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create</span>
                </button>
              </div>
              <label className="flex items-center gap-2 text-[11px] text-ink-muted">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="accent-[#B44C2E]"
                />
                <span>Make shelf visible on my public profile</span>
              </label>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
