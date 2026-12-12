"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
} from "@/lib/firebase/client";
import { DEMO_USERS } from "@/lib/data/demo-seed";
import { getUserProfile, upsertUserProfile } from "@/lib/data/store";
import { slugify } from "@/lib/utils/text";
import type { ProfessionBadge, UserProfile, UserRole } from "@/types/domain";

const DEMO_AUTH_KEY = "akshar_v1_demo_uid";

interface AuthContextValue {
  user: User | { uid: string; email: string } | null;
  profile: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (params: {
    email: string;
    password: string;
    displayName: string;
    profession: ProfessionBadge;
    role: Exclude<UserRole, "admin">;
  }) => Promise<void>;
  signInDemoUser: (uid: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfileState: (next: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function buildInitialProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  profession?: ProfessionBadge;
  role?: Exclude<UserRole, "admin">;
}): UserProfile {
  const now = new Date().toISOString();
  const baseHandle = slugify(params.displayName || params.email.split("@")[0] || "writer")
    .replace(/-/g, "_")
    .slice(0, 20);
  const username = `${baseHandle || "akshar"}_${params.uid.slice(0, 4).toLowerCase()}`;

  return {
    uid: params.uid,
    username,
    displayName: params.displayName || "New Writer",
    email: params.email,
    photoURL: params.photoURL || "",
    bio: "",
    profession: params.profession || "Author",
    role: params.role || "writer",
    followerCount: 0,
    followingCount: 0,
    postCount: 0,
    totalQualityReads: 0,
    isVerified: false,
    isSuspended: false,
    preferredLanguage: "bilingual",
    createdAt: now,
    updatedAt: now,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | { uid: string; email: string } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const isDemoMode = !isFirebaseConfigured;

  const loadProfileForUid = async (
    uid: string,
    fallback?: { email: string; displayName: string; photoURL?: string }
  ) => {
    let existing = await getUserProfile(uid);
    if (!existing && fallback) {
      existing = await upsertUserProfile(
        buildInitialProfile({
          uid,
          email: fallback.email,
          displayName: fallback.displayName,
          photoURL: fallback.photoURL,
        })
      );
    }
    setProfile(existing);
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      // Demo mode persistence via localStorage
      const savedUid =
        typeof window !== "undefined"
          ? window.localStorage.getItem(DEMO_AUTH_KEY)
          : null;
      if (savedUid) {
        getUserProfile(savedUid).then((p) => {
          const resolved = p ?? DEMO_USERS.find((u) => u.uid === savedUid) ?? null;
          if (resolved) {
            setUser({ uid: resolved.uid, email: resolved.email });
            setProfile(resolved);
          }
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        await loadProfileForUid(fbUser.uid, {
          email: fbUser.email || "",
          displayName: fbUser.displayName || "Akshar Member",
          photoURL: fbUser.photoURL || "",
        });
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth) {
      await signInDemoUser("writer_ananya");
      return;
    }
    const cred = await signInWithPopup(auth, googleProvider);
    await loadProfileForUid(cred.user.uid, {
      email: cred.user.email || "",
      displayName: cred.user.displayName || "Akshar Writer",
      photoURL: cred.user.photoURL || "",
    });
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      const match = DEMO_USERS.find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
      if (!match) {
        throw new Error(
          "Demo mode: use one of the demo personas below or create a new local account."
        );
      }
      await signInDemoUser(match.uid);
      return;
    }
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await loadProfileForUid(cred.user.uid, {
      email: cred.user.email || email,
      displayName: cred.user.displayName || "Akshar Member",
    });
  };

  const signUpWithEmail = async (params: {
    email: string;
    password: string;
    displayName: string;
    profession: ProfessionBadge;
    role: Exclude<UserRole, "admin">;
  }) => {
    if (!isFirebaseConfigured || !auth) {
      const uid = `local_${Date.now().toString(36)}`;
      const created = await upsertUserProfile(
        buildInitialProfile({
          uid,
          email: params.email,
          displayName: params.displayName,
          profession: params.profession,
          role: params.role,
        })
      );
      if (typeof window !== "undefined") {
        window.localStorage.setItem(DEMO_AUTH_KEY, uid);
      }
      setUser({ uid, email: params.email });
      setProfile(created);
      return;
    }

    const cred = await createUserWithEmailAndPassword(
      auth,
      params.email,
      params.password
    );
    await updateProfile(cred.user, { displayName: params.displayName });
    const created = await upsertUserProfile(
      buildInitialProfile({
        uid: cred.user.uid,
        email: params.email,
        displayName: params.displayName,
        profession: params.profession,
        role: params.role,
      })
    );
    setProfile(created);
  };

  const signInDemoUser = async (uid: string) => {
    const p =
      (await getUserProfile(uid)) ?? DEMO_USERS.find((u) => u.uid === uid) ?? null;
    if (!p) throw new Error("Demo account not found");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DEMO_AUTH_KEY, p.uid);
    }
    setUser({ uid: p.uid, email: p.email });
    setProfile(p);
  };

  const signOut = async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
    }
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(DEMO_AUTH_KEY);
    }
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (!user) return;
    const latest = await getUserProfile(user.uid);
    if (latest) setProfile(latest);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isDemoMode,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signInDemoUser,
        signOut,
        refreshProfile,
        setProfileState: setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
