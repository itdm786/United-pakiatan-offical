"use client";

import { Moon, Sun } from "lucide-react";
import { useMode } from "./SiteShell";

interface ModeToggleProps {
  variant?: "default" | "light";
  compact?: boolean;
  className?: string;
}

export function ModeToggle({ variant = "default", compact = false, className = "" }: ModeToggleProps) {
  const { mode, toggleMode } = useMode();
  const isDark = mode === "dark";
  const overHero = variant === "light";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleMode}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      data-no-translate
      data-testid="mode-toggle"
      className={`inline-flex items-center justify-center shrink-0 border transition-colors ${
        compact ? "w-8 h-8" : "w-9 h-9"
      } ${
        overHero
          ? "border-white/30 text-white/85 hover:text-white hover:border-white/60"
          : "border-[var(--c-hairline-strong)] text-[var(--c-muted)] hover:text-[var(--c-text)] hover:border-[var(--c-brand)]"
      } ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4" aria-hidden="true" />
      )}
    </button>
  );
}
