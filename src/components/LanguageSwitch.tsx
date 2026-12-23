"use client";

import { useLanguage } from "./LanguageProvider";

interface LanguageSwitchProps {
  variant?: "default" | "light";
  compact?: boolean;
  className?: string;
}

export function LanguageSwitch({
  variant = "default",
  compact = false,
  className = "",
}: LanguageSwitchProps) {
  const { locale, setLocale } = useLanguage();
  const light = variant === "light";

  const base =
    "inline-flex items-center rounded-lg border transition-colors overflow-hidden";
  const border = light ? "border-white/30" : "border-[var(--c-hairline)]";
  const active = "bg-[var(--c-brand)] text-white";
  const inactive = light
    ? "text-white/75 hover:text-white"
    : "text-[var(--c-muted)] hover:text-[var(--c-text)]";

  return (
    <div
      className={`${base} ${border} ${compact ? "text-[10px]" : "text-[11px]"} font-bold uppercase tracking-[0.14em] ${className}`}
      role="group"
      aria-label="Language / زبان"
      data-no-translate
    >
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={`rounded-none ${compact ? "px-2 py-1.5" : "px-2.5 py-1.5"} transition-colors ${
          locale === "en" ? active : inactive
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("ur")}
        aria-pressed={locale === "ur"}
        className={`rounded-none ${compact ? "px-2 py-1.5" : "px-2.5 py-1.5"} transition-colors border-l ${
          light ? "border-white/25" : "border-[var(--c-hairline)]"
        } ${locale === "ur" ? active : inactive} font-urdu`}
        lang="ur"
      >
        اردو
      </button>
    </div>
  );
}
