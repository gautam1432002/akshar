import React from "react";

/**
 * Custom SVG fountain-nib & lotus-halo brand emblem for Akshar.
 */
export function AksharNibEmblem({
  className = "h-7 w-7",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="21"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <path
        d="M24 6C28.5 13 33 18.2 33 25.2C33 30.8 29 35.5 24 41C19 35.5 15 30.8 15 25.2C15 18.2 19.5 13 24 6Z"
        fill="#B44C2E"
        fillOpacity="0.12"
        stroke="#B44C2E"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M24 6V24"
        stroke="#B44C2E"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24.5" r="2.3" fill="#B44C2E" />
      <path
        d="M11 33.5C15.5 31 19 32.5 24 41C29 32.5 32.5 31 37 33.5"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Ornamental SVG literary divider for editorial sections & reader chapters.
 */
export function LiteraryDivider({
  className = "my-8",
}: {
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-center gap-4 text-accent/75 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 12"
        fill="none"
        className="h-3 w-24 sm:w-32"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M2 6H96C104 6 108 2 114 6C108 10 104 6 96 6"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="h-5 w-5 shrink-0"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M14 3C16.8 8.2 19.5 10.8 25 14C19.5 17.2 16.8 19.8 14 25C11.2 19.8 8.5 17.2 3 14C8.5 10.8 11.2 8.2 14 3Z"
          stroke="currentColor"
          strokeWidth="1.4"
          fill="currentColor"
          fillOpacity="0.12"
        />
        <circle cx="14" cy="14" r="2" fill="currentColor" />
      </svg>
      <svg
        viewBox="0 0 120 12"
        fill="none"
        className="h-3 w-24 rotate-180 sm:w-32"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M2 6H96C104 6 108 2 114 6C108 10 104 6 96 6"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * Subtle SVG corner filigree for highlighted quote & story cards.
 */
export function CornerFlourish({
  className = "h-8 w-8",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 28V10C4 6.68629 6.68629 4 10 4H28"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M9 21V12C9 10.3431 10.3431 9 12 9H21"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <circle cx="4" cy="4" r="1.5" fill="currentColor" fillOpacity="0.4" />
    </svg>
  );
}
