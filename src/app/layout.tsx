import type { Metadata } from "next";
import {
  Inter,
  Newsreader,
  Lora,
  Cormorant_Garamond,
  Playfair_Display,
  Noto_Serif_Devanagari,
  Noto_Sans_Devanagari,
  Tiro_Devanagari_Hindi,
  Kalam,
} from "next/font/google";
import "./globals.css";
import { BRAND } from "@/config/brand";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { SiteShell } from "@/components/layout/SiteShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const notoSerifDevanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-serif-devanagari",
  display: "swap",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans-devanagari",
  display: "swap",
});

const tiroDevanagari = Tiro_Devanagari_Hindi({
  subsets: ["devanagari", "latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-tiro-devanagari",
  display: "swap",
});

const kalam = Kalam({
  subsets: ["devanagari", "latin"],
  weight: ["400", "700"],
  variable: "--font-kalam",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://akshar.ink";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND.name} (${BRAND.hindiName}) — ${BRAND.tagline}`,
    template: `%s | ${BRAND.name}`,
  },
  description: BRAND.subtitle,
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    title: `${BRAND.name} — Literary Community for Blogs, Quotes, Thoughts & Sahitya`,
    description: BRAND.subtitle,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: BRAND.subtitle,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const fontClasses = [
    inter.variable,
    newsreader.variable,
    lora.variable,
    cormorant.variable,
    playfair.variable,
    notoSerifDevanagari.variable,
    notoSansDevanagari.variable,
    tiroDevanagari.variable,
    kalam.variable,
  ].join(" ");

  return (
    <html lang="en" className={fontClasses}>
      <body className="min-h-screen bg-paper text-ink antialiased selection:bg-[#B44C2E]/20 selection:text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <AuthProvider>
          <SiteShell>{children}</SiteShell>
        </AuthProvider>
      </body>
    </html>
  );
}
