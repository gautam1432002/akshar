"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Compass,
  Feather,
  IndianRupee,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { useAuth } from "@/components/auth/AuthProvider";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { AksharNibEmblem } from "@/components/visuals/LiteraryOrnaments";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, loading, isDemoMode, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStudioFocus = pathname?.startsWith("/studio/new") || pathname?.startsWith("/studio/edit");
  const isReaderPage = pathname?.startsWith("/p/");

  const navLinks = [
    { href: "/", label: "Feed" },
    { href: "/explore", label: "Explore" },
    { href: "/search", label: "Search", icon: Search },
    ...(profile ? [{ href: "/collections", label: "Collections", icon: Bookmark }] : []),
    ...(profile && (profile.role === "writer" || profile.role === "admin")
      ? [{ href: "/studio/earnings", label: "Earnings", icon: IndianRupee }]
      : []),
    ...(profile?.role === "admin"
      ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
      : []),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      {!isStudioFocus && (
        <header
          className={`${
            isReaderPage ? "relative" : "sticky top-0"
          } z-40 border-b border-border-warm/80 bg-paper/90 backdrop-blur-md`}
        >
          {isDemoMode && (
            <div className="border-b border-border-warm bg-paper-muted/90 px-4 py-1.5 text-center text-xs text-ink-muted">
              <span>
                Preview mode active (local browser storage). Connect Firebase in{" "}
                <code className="rounded bg-paper px-1 py-0.5 font-mono text-[11px]">
                  .env.local
                </code>{" "}
                for cloud sync.
              </span>
            </div>
          )}

          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-8">
              <Link
                href="/"
                className="group flex items-center gap-2.5 text-ink transition hover:opacity-90"
              >
                <AksharNibEmblem className="h-7 w-7 text-ink transition-transform duration-300 group-hover:scale-105" />
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-2xl font-semibold tracking-tight">
                    {BRAND.name}
                  </span>
                  <span className="font-serif text-base text-accent">
                    {BRAND.hindiName}
                  </span>
                </div>
              </Link>

              <nav
                aria-label="Main navigation"
                className="hidden items-center gap-6 md:flex"
              >
                {navLinks.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`text-sm transition ${
                        active
                          ? "font-medium text-accent"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/studio/new"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-accent-hover sm:text-sm"
              >
                <Feather className="h-3.5 w-3.5" />
                <span>Write</span>
              </Link>

              {loading ? (
                <div className="h-9 w-9 animate-pulse rounded-full bg-paper-muted" />
              ) : profile ? (
                <div className="hidden items-center gap-2 sm:flex">
                  <Link
                    href={`/u/${profile.username}`}
                    className="flex items-center gap-2 rounded-full border border-border-warm bg-paper-elevated py-1 pl-1 pr-3 text-xs font-medium text-ink transition hover:border-ink-muted/40"
                    title="View profile"
                  >
                    <UserAvatar
                      name={profile.displayName}
                      photoURL={profile.photoURL}
                      size="xs"
                    />
                    <span className="max-w-[110px] truncate">
                      {profile.displayName}
                    </span>
                  </Link>
                  <Link
                    href="/settings/profile"
                    className="rounded-full p-2 text-ink-muted transition hover:bg-paper-muted hover:text-ink"
                    aria-label="Profile settings"
                  >
                    <Settings className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="rounded-full p-2 text-ink-muted transition hover:bg-paper-muted hover:text-ink"
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth"
                  className="hidden rounded-full border border-border-warm bg-paper-elevated px-4 py-2 text-xs font-medium text-ink transition hover:border-ink sm:inline-flex sm:text-sm"
                >
                  Sign in
                </Link>
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="rounded-lg p-2 text-ink-muted hover:bg-paper-muted md:hidden"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="border-t border-border-warm bg-paper-elevated px-4 py-4 md:hidden">
              <div className="flex flex-col gap-3">
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-ink hover:bg-paper-muted"
                  >
                    <Compass className="h-4 w-4 text-accent" />
                    <span>{item.label}</span>
                  </Link>
                ))}
                <hr className="border-border-warm" />
                {profile ? (
                  <>
                    <Link
                      href={`/u/${profile.username}`}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink"
                    >
                      <UserIcon className="h-4 w-4 text-accent" />
                      <span>Profile (@{profile.username})</span>
                    </Link>
                    <Link
                      href="/settings/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink"
                    >
                      <Settings className="h-4 w-4 text-accent" />
                      <span>Profile settings</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        signOut();
                      }}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-red-700"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign out</span>
                    </button>
                  </>
                ) : (
                  <Link
                    href="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-ink px-4 py-2 text-center text-sm font-medium text-white"
                  >
                    Sign in / Join {BRAND.name}
                  </Link>
                )}
              </div>
            </div>
          )}
        </header>
      )}

      <main id="main-content" className="flex-1">
        {children}
      </main>

      {!isStudioFocus && (
        <footer className="border-t border-border-warm bg-paper-muted/50 py-10">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-lg font-semibold text-ink">
                  {BRAND.name}
                </span>
                <span className="font-serif text-sm text-accent">
                  {BRAND.hindiName}
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{BRAND.tagline}</p>
            </div>
            <div className="flex flex-wrap gap-5 text-xs text-ink-muted">
              <Link href="/explore" className="hover:text-ink">
                Explore
              </Link>
              <Link href="/studio/new" className="hover:text-ink">
                Writing Studio
              </Link>
              <Link href="/studio/earnings" className="hover:text-ink">
                Creator Earnings
              </Link>
              <Link href="/guidelines" className="hover:text-ink">
                Content Guidelines
              </Link>
              <Link href="/admin" className="hover:text-ink">
                Moderation
              </Link>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
