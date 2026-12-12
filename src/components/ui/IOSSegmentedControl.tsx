"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  ariaLabel?: string;
}

interface IOSSegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: "sm" | "md";
  tone?: "light" | "dark";
  className?: string;
}

/**
 * Apple iOS-style segmented control with an animated sliding pill thumb.
 */
export function IOSSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = "md",
  tone = "light",
  className = "",
}: IOSSegmentedControlProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [thumbStyle, setThumbStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const measure = useCallback(() => {
    const idx = options.findIndex((o) => o.value === value);
    const activeBtn = btnRefs.current[idx];
    if (!activeBtn) return;
    setThumbStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [options, value]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const isDark = tone === "dark";

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex items-center rounded-full p-1 ${
        isDark
          ? "border border-white/12 bg-white/10"
          : "border border-black/[0.06] bg-[#EAE5DC]/85"
      } ${className}`}
    >
      {thumbStyle.ready && (
        <span
          aria-hidden="true"
          style={{
            width: `${thumbStyle.width}px`,
            transform: `translateX(${thumbStyle.left - 4}px)`,
          }}
          className={`ios-spring pointer-events-none absolute top-1 bottom-1 left-1 rounded-full transition-[transform,width] duration-350 ${
            isDark
              ? "bg-white/20 shadow-xs"
              : "bg-white shadow-[0_2px_8px_-2px_rgba(17,17,17,0.14),0_1px_2px_rgba(17,17,17,0.06)]"
          }`}
        />
      )}

      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={opt.ariaLabel}
            onClick={() => onChange(opt.value)}
            className={`ios-press relative z-10 inline-flex items-center gap-1.5 rounded-full font-medium transition-colors ${
              size === "sm" ? "px-3 py-1 text-[11px]" : "px-4 py-1.5 text-xs"
            } ${
              active
                ? isDark
                  ? "text-white"
                  : "text-[#111111]"
                : isDark
                  ? "text-white/65 hover:text-white"
                  : "text-[#5C5750] hover:text-[#111111]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
