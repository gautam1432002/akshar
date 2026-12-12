import type { BackgroundConfig } from "@/types/domain";

export const SOLID_BACKGROUNDS: BackgroundConfig[] = [
  {
    kind: "solid",
    id: "warm-paper",
    label: "Warm Paper",
    value: "#FAF7F2",
    textColor: "ink",
  },
  {
    kind: "solid",
    id: "ivory-linen",
    label: "Ivory Cream",
    value: "#F5EFE6",
    textColor: "ink",
  },
  {
    kind: "solid",
    id: "blush-clay",
    label: "Rosewood Mist",
    value: "#F7ECE8",
    textColor: "ink",
  },
  {
    kind: "solid",
    id: "sage-leaf",
    label: "Muted Sage",
    value: "#EEF2EC",
    textColor: "ink",
  },
  {
    kind: "solid",
    id: "midnight-ink",
    label: "Midnight Ink",
    value: "#181615",
    textColor: "light",
  },
  {
    kind: "solid",
    id: "deep-espresso",
    label: "Espresso",
    value: "#261E1B",
    textColor: "light",
  },
];

export const GRADIENT_BACKGROUNDS: BackgroundConfig[] = [
  {
    kind: "gradient",
    id: "dawn-parchment",
    label: "Dawn Parchment",
    value: "linear-gradient(135deg, #FAF7F2 0%, #F1E3D3 100%)",
    textColor: "ink",
  },
  {
    kind: "gradient",
    id: "monsoon-dusk",
    label: "Monsoon Dusk",
    value: "linear-gradient(135deg, #2B2D42 0%, #1A1A2E 100%)",
    textColor: "light",
  },
  {
    kind: "gradient",
    id: "terracotta-sunset",
    label: "Terracotta Sunset",
    value: "linear-gradient(135deg, #5C2C22 0%, #241816 100%)",
    textColor: "light",
  },
  {
    kind: "gradient",
    id: "gulmohar-blush",
    label: "Gulmohar Blush",
    value: "linear-gradient(135deg, #FDF2EE 0%, #F3D9D0 100%)",
    textColor: "ink",
  },
];

export const TEXTURE_BACKGROUNDS: BackgroundConfig[] = [
  {
    kind: "texture",
    id: "parchment",
    label: "Handmade Parchment",
    value: "texture-parchment",
    textColor: "ink",
  },
  {
    kind: "texture",
    id: "linen",
    label: "Woven Linen",
    value: "texture-linen",
    textColor: "ink",
  },
  {
    kind: "texture",
    id: "aged-paper",
    label: "Aged Manuscript",
    value: "texture-aged-paper",
    textColor: "ink",
  },
  {
    kind: "texture",
    id: "rice-paper",
    label: "Rice Paper",
    value: "texture-rice-paper",
    textColor: "ink",
  },
];

export const ALL_PRESET_BACKGROUNDS: BackgroundConfig[] = [
  ...SOLID_BACKGROUNDS,
  ...GRADIENT_BACKGROUNDS,
  ...TEXTURE_BACKGROUNDS,
];

export const AMBIENT_TRACKS = [
  {
    id: "none",
    label: "No background music",
    description: "Pure silence",
    url: "",
  },
  {
    id: "monsoon-rain",
    label: "Gentle Monsoon Rain",
    description: "Soft procedural rain ambience",
    url: "ambient://rain",
  },
  {
    id: "tanpura-drone",
    label: "Warm Acoustic Drone",
    description: "Meditative harmonic pad for Sahitya reading",
    url: "ambient://drone",
  },
  {
    id: "library-hush",
    label: "Evening Study Lo-Fi",
    description: "Warm minimal chord resonance",
    url: "ambient://study",
  },
] as const;

export function getBackgroundStyle(bg?: BackgroundConfig): {
  style: React.CSSProperties;
  className: string;
  isDark: boolean;
} {
  if (!bg) {
    return {
      style: { backgroundColor: "#FAF7F2" },
      className: "",
      isDark: false,
    };
  }
  const isDark = bg.textColor === "light";
  if (bg.kind === "solid") {
    return { style: { backgroundColor: bg.value }, className: "", isDark };
  }
  if (bg.kind === "gradient") {
    return { style: { backgroundImage: bg.value }, className: "", isDark };
  }
  if (bg.kind === "texture") {
    return { style: {}, className: bg.value, isDark };
  }
  if (bg.kind === "image" && bg.value) {
    const overlay = bg.overlayOpacity ?? 0.45;
    return {
      style: {
        backgroundImage: `linear-gradient(rgba(20, 17, 15, ${overlay}), rgba(20, 17, 15, ${overlay})), url(${bg.value})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      },
      className: "",
      isDark: true,
    };
  }
  return { style: { backgroundColor: "#FAF7F2" }, className: "", isDark };
}
