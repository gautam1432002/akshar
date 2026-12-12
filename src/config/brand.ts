export const BRAND = {
  name: "Akshar",
  hindiName: "अक्षर",
  tagline: "Where quiet words linger.",
  subtitle:
    "A literary sanctuary for blogs, quotes, fleeting thoughts, and serial Sahitya stories in English & Hindi.",
  domain: "akshar.ink",
  supportEmail: "editorial@akshar.ink",
  accentHex: "#B44C2E",
  paperHex: "#FAF7F2",
  inkHex: "#1C1917",
} as const;

export const CATEGORIES = [
  { slug: "sahitya", label: "Sahitya & Fiction", hindiLabel: "साहित्य" },
  { slug: "poetry", label: "Poetry & Shayari", hindiLabel: "काव्य" },
  { slug: "essays", label: "Essays & Reflections", hindiLabel: "निबंध" },
  { slug: "philosophy", label: "Philosophy & Life", hindiLabel: "दर्शन" },
  { slug: "memoir", label: "Memoir & Letters", hindiLabel: "संस्मरण" },
  { slug: "culture", label: "Art & Culture", hindiLabel: "संस्कृति" },
  { slug: "craft", label: "Writing Craft", hindiLabel: "लेखन कला" },
] as const;

export const PROFESSION_BADGES = [
  "Author",
  "Poet",
  "Doctor",
  "Engineer",
  "Teacher",
  "Researcher",
  "Journalist",
  "Student",
  "Artist",
  "Other",
] as const;
