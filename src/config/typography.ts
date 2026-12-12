import type { MoodPreset } from "@/types/domain";

export interface FontOption {
  id: string;
  name: string;
  cssFamily: string;
  scripts: ("en" | "hi")[];
  mood: MoodPreset;
  sampleEn: string;
  sampleHi: string;
  styleNote: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: "newsreader",
    name: "Newsreader",
    cssFamily: "var(--font-newsreader), 'Newsreader', Georgia, serif",
    scripts: ["en"],
    mood: "calm",
    sampleEn: "Words settle gently like rain on warm stone.",
    sampleHi: "शब्द धीरे से उतरते हैं, जैसे शांत पत्थरों पर बारिश।",
    styleNote: "Editorial literary serif",
  },
  {
    id: "lora",
    name: "Lora",
    cssFamily: "var(--font-lora), 'Lora', Georgia, serif",
    scripts: ["en"],
    mood: "romantic",
    sampleEn: "Every margin remembers a handwritten secret.",
    sampleHi: "हर हाशिये में एक अनकहा क़िस्सा ठहरा है।",
    styleNote: "Calligraphic, warm & expressive",
  },
  {
    id: "cormorant",
    name: "Cormorant Garamond",
    cssFamily: "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif",
    scripts: ["en"],
    mood: "vintage",
    sampleEn: "In the hush of old libraries, ink never fades.",
    sampleHi: "पुरानी किताबों की खामोशी में स्याही कभी नहीं मिटती।",
    styleNote: "Classic high-contrast book serif",
  },
  {
    id: "playfair",
    name: "Playfair Display",
    cssFamily: "var(--font-playfair), 'Playfair Display', Georgia, serif",
    scripts: ["en"],
    mood: "dark",
    sampleEn: "Midnight teaches what daylight dares not speak.",
    sampleHi: "आधी रात वो कह जाती है जो दिन कह न सका।",
    styleNote: "Dramatic nocturnal display serif",
  },
  {
    id: "noto-serif-devanagari",
    name: "Noto Serif Devanagari",
    cssFamily:
      "var(--font-noto-serif-devanagari), 'Noto Serif Devanagari', var(--font-newsreader), serif",
    scripts: ["hi", "en"],
    mood: "calm",
    sampleEn: "Bilingual Sahitya & clear essays.",
    sampleHi: "मन के भीतर एक शांत नदी बहती है, जो केवल शब्दों में दिखती है।",
    styleNote: "Crisp Hindi & bilingual literary serif",
  },
  {
    id: "tiro-devanagari",
    name: "Tiro Devanagari Hindi",
    cssFamily:
      "var(--font-tiro-devanagari), 'Tiro Devanagari Hindi', var(--font-lora), serif",
    scripts: ["hi", "en"],
    mood: "vintage",
    sampleEn: "Classical storytelling & verse.",
    sampleHi: "धूप और छाँव के बीच कोई पुरानी कहानी साँस ले रही है।",
    styleNote: "Traditional Hindi book typography",
  },
  {
    id: "kalam",
    name: "Kalam",
    cssFamily: "var(--font-kalam), 'Kalam', var(--font-lora), cursive",
    scripts: ["hi", "en"],
    mood: "romantic",
    sampleEn: "Intimate handwritten diary notes.",
    sampleHi: "काग़ज़ के कोने पर आज फिर तुम्हारा नाम लिख दिया।",
    styleNote: "Handwritten Hindi & English pen script",
  },
  {
    id: "noto-sans-devanagari",
    name: "Noto Sans Devanagari",
    cssFamily:
      "var(--font-noto-sans-devanagari), 'Noto Sans Devanagari', var(--font-inter), sans-serif",
    scripts: ["hi", "en"],
    mood: "dark",
    sampleEn: "Minimalist modern thoughts.",
    sampleHi: "सन्नाटे का भी अपना एक व्याकरण होता है।",
    styleNote: "Clean contemporary Hindi & English sans",
  },
];

export const MOOD_PRESETS: Record<
  MoodPreset,
  {
    label: string;
    description: string;
    defaultFontId: string;
    accentColor: string;
    badgeClass: string;
  }
> = {
  calm: {
    label: "Calm",
    description: "Airy margins, unhurried editorial serif, quiet paper warmth.",
    defaultFontId: "newsreader",
    accentColor: "#B44C2E",
    badgeClass: "bg-stone-100 text-stone-800 border-stone-200",
  },
  romantic: {
    label: "Romantic",
    description: "Soft rosewood warmth, flowing curves, intimate verse.",
    defaultFontId: "lora",
    accentColor: "#9D4452",
    badgeClass: "bg-rose-50 text-rose-900 border-rose-200",
  },
  dark: {
    label: "Dark",
    description: "Nocturnal charcoal canvas with luminous cream typography.",
    defaultFontId: "playfair",
    accentColor: "#D97757",
    badgeClass: "bg-stone-900 text-stone-100 border-stone-700",
  },
  vintage: {
    label: "Vintage",
    description: "Aged manuscript parchment, classic bookish proportions.",
    defaultFontId: "cormorant",
    accentColor: "#8C5A2B",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
  },
};

export function getFontById(fontId?: string): FontOption {
  return FONT_OPTIONS.find((f) => f.id === fontId) ?? FONT_OPTIONS[0];
}
