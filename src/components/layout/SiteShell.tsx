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

  const isStudioFocus =
    pathname?.startsWith("/studio/new") || pathname?.startsWith("/studio/edit");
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
            isReaderPage ? "relative pt-3" : "sticky top-3"
          } z-40 mx-auto w-full max-w-6xl px-3 sm:px-6`}
        >
          <div className="akshar-glass relative flex items-center justify-between gap-3 rounded-full px-3.5 py-2 sm:px-5">
            <div className="flex items-center gap-5">
              <Link
                href="/"
                className="group flex items-center gap-2 text-ink transition hover:opacity-90"
              >
                <AksharNibEmblem className="h-7 w-7 text-ink transition-transform duration-300 group-hover:scale-105" />
                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif text-xl font-semibold tracking-tight sm:text-2xl">
                    {BRAND.name}
                  </span>
                  <span className="font-serif text-sm font-medium text-accent">
                    {BRAND.hindiName}
                  </span>
                </div>
              </Link>

              <nav
                aria-label="Main navigation"
                className="hidden items-center gap-1 md:flex"
              >
                {navLinks.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? "bg-ink text-[#FAF6EE] shadow-2xs"
                          : "text-ink-muted hover:bg-black/5 hover:text-ink"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              {isDemoMode && (
                <span
                  title="Preview mode active (local browser storage). Configure Firebase in .env.local for cloud sync."
                  className="hidden rounded-full border border-[#D97706]/30 bg-[#FFF9EB] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#B45309] lg:inline-flex"
                >
                  Preview Mode
                </span>
              )}

              <Link
                href="/studio/new"
                className="akshar-btn-shine inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#B44C2E] via-[#C95C2B] to-[#D97706] px-4 py-1.5 text-xs font-medium text-white shadow-[0_6px_18px_-8px_rgba(180,76,46,0.75)] transition hover:-translate-y-0.5 sm:text-xs"
              >
                <Feather className="h-3.5 w-3.5" />
                <span>Write</span>
              </Link>

              {loading ? (
                <div className="h-8 w-8 animate-pulse rounded-full bg-paper-muted" />
              ) : profile ? (
                <div className="hidden items-center gap-1.5 sm:flex">
                  <Link
                    href={`/u/${profile.username}`}
                    className="flex items-center gap-2 rounded-full border border-border-warm/80 bg-white/80 py-0.5 pl-0.5 pr-2.5 text-xs font-medium text-ink transition hover:border-ink/40"
                    title="View profile"
                  >
                    <UserAvatar
                      name={profile.displayName}
                      photoURL={profile.photoURL}
                      size="xs"
                    />
                    <span className="max-w-[96px] truncate">
                      {profile.displayName}
                    </span>
                  </Link>
                  <Link
                    href="/settings/profile"
                    className="rounded-full p-1.5 text-ink-muted transition hover:bg-black/5 hover:text-ink"
                    aria-label="Profile settings"
                  >
                    <Settings className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="rounded-full p-1.5 text-ink-muted transition hover:bg-black/5 hover:text-ink"
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth"
                  className="hidden rounded-full border border-border-warm bg-white/85 px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink sm:inline-flex"
                >
                  Sign in
                </Link>
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="rounded-full p-1.5 text-ink-muted hover:bg-black/5 md:hidden"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="akshar-glass mt-2 rounded-3xl p-4 md:hidden">
              <div className="flex flex-col gap-2">
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm font-medium ${
                      pathname === item.href
                        ? "bg-ink text-[#FAF6EE]"
                        : "text-ink hover:bg-black/5"
                    }`}
                  >
                    <Compass className="h-4 w-4 text-accent" />
                    <span>{item.label}</span>
                  </Link>
                ))}
                <hr className="my-1 border-border-warm" />
                {profile ? (
                  <>
                    <Link
                      href={`/u/${profile.username}`}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm text-ink hover:bg-black/5"
                    >
                      <UserIcon className="h-4 w-4 text-accent" />
                      <span>Profile (@{profile.username})</span>
                    </Link>
                    <Link
                      href="/settings/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm text-ink hover:bg-black/5"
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
                      className="flex items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign out</span>
                    </button>
                  </>
                ) : (
                  <Link
                    href="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full bg-ink px-4 py-2 text-center text-sm font-medium text-white"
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
        <footer className="relative mt-12 overflow-hidden border-t border-[#2c2420] bg-[#141210] py-14 text-[#EDE6DB]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 right-10 select-none font-serif text-[180px] font-bold leading-none text-white/[0.03]"
          >
            अक्षर
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#B44C2E] via-[#D97706] via-[#BE185D] to-[#2B4C7E]"
          />
          <div className="relative z-10 mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-12 sm:px-6">
            <div className="sm:col-span-5">
              <div className="flex items-center gap-2.5">
                <AksharNibEmblem className="h-7 w-7 text-[#F5BA6E]" />
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-xl font-semibold text-[#FFFDF9]">
                    {BRAND.name}
                  </span>
                  <span className="font-serif text-sm text-[#F5BA6E]">
                    {BRAND.hindiName}
                  </span>
                </div>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-stone-400">
                {BRAND.subtitle}
              </p>
              {isDemoMode && (
                <p className="mt-3 text-[11px] text-amber-300/80">
                  Preview mode active (local browser storage). Connect Firebase in{" "}
                  <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[10px]">
                    .env.local
                  </code>{" "}
                  for cloud sync.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-6 text-xs text-stone-300 sm:col-span-7 sm:justify-items-end">
              <div className="space-y-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">
                  Discover
                </p>
                <div className="flex flex-col gap-2">
                  <Link href="/" className="transition hover:text-[#F5BA6E]">
                    Home Feed
                  </Link>
                  <Link href="/explore" className="transition hover:text-[#F5BA6E]">
                    Explore Shelves
                  </Link>
                  <Link href="/search" className="transition hover:text-[#F5BA6E]">
                    Search Works
                  </Link>
                </div>
              </div>
              <div className="space-y-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-500">
                  Creators &amp; Trust
                </p>
                <div className="flex flex-col gap-2">
                  <Link href="/studio/new" className="transition hover:text-[#F5BA6E]">
                    Writing Studio
                  </Link>
                  <Link href="/studio/earnings" className="transition hover:text-[#F5BA6E]">
                    Creator Earnings
                  </Link>
                  <Link href="/guidelines" className="transition hover:text-[#F5BA6E]">
                    Content Guidelines
                  </Link>
                  <Link href="/admin" className="transition hover:text-[#F5BA6E]">
                    Moderation
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
