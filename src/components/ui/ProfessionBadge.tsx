import {
  BookOpen,
  Briefcase,
  Code2,
  Feather,
  GraduationCap,
  Microscope,
  Newspaper,
  Palette,
  Stethoscope,
} from "lucide-react";

interface ProfessionBadgeProps {
  profession?: string;
  custom?: string;
  size?: "sm" | "md";
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Doctor: Stethoscope,
  Engineer: Code2,
  Teacher: GraduationCap,
  Poet: Feather,
  Author: BookOpen,
  Researcher: Microscope,
  Journalist: Newspaper,
  Artist: Palette,
};

export function ProfessionBadge({
  profession = "Author",
  custom,
  size = "sm",
}: ProfessionBadgeProps) {
  const label = profession === "Other" && custom ? custom : profession;
  const Icon = ICON_MAP[profession] ?? Briefcase;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-border-warm bg-paper-muted/80 font-medium text-ink-muted ${
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
    >
      <Icon className={size === "sm" ? "h-3 w-3 text-accent" : "h-3.5 w-3.5 text-accent"} />
      <span>{label}</span>
    </span>
  );
}
