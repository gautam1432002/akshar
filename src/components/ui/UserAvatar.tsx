interface UserAvatarProps {
  name: string;
  photoURL?: string;
  size?: "xs" | "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  xs: "h-7 w-7 text-xs",
  sm: "h-9 w-9 text-sm",
  md: "h-12 w-12 text-base",
  lg: "h-20 w-20 text-2xl",
};

export function UserAvatar({ name, photoURL, size = "sm" }: UserAvatarProps) {
  const initials = (name || "A")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  if (photoURL) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoURL}
        alt={name}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full border border-border-warm object-cover`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center rounded-full border border-border-warm bg-paper-muted font-serif font-semibold text-accent`}
    >
      {initials || "A"}
    </div>
  );
}
