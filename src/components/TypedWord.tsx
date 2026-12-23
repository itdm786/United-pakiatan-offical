"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  hydrateTypeSound,
  isTypeSoundEnabled,
  onAudioUnlock,
  playTypeClick,
} from "@/lib/typeSound";
import { useLanguage } from "./LanguageProvider";
import urMap from "@/lib/ur-map.json";

interface TypedWordProps {
  text: string;
  className?: string;
  /** Delay before typing starts once audio is allowed (ms) */
  delay?: number;
  /** ms per character */
  speed?: number;
  caret?: boolean;
}

/**
 * Types a word out once — like a typewriter — with a soft "tk tk tk" click per
 * character. It plays exactly once on mount (i.e. once per page load/refresh),
 * never loops. Typing starts as soon as the browser allows audio so the clicks
 * are audible, with a short fallback if the visitor never interacts.
 */
export function TypedWord({
  text,
  className = "",
  delay = 180,
  speed = 85,
  caret = true,
}: TypedWordProps) {
  const { locale, hydrated } = useLanguage();
  const [typed, setTyped] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedRef = useRef(false);

  // Translate the accent word before typing so both languages type out cleanly.
  const localized = useMemo(() => {
    if (locale !== "ur") return text;
    const map = urMap as Record<string, string>;
    return map[text] ?? text;
  }, [locale, text]);

  useEffect(() => {
    hydrateTypeSound();
    if (!hydrated || startedRef.current) return;
    startedRef.current = true;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !localized) {
      const frame = requestAnimationFrame(() => setTyped(localized));
      return () => cancelAnimationFrame(frame);
    }

    let index = 0;
    let cancelled = false;

    const start = () => {
      if (cancelled) return;
      const beginDelay = setTimeout(() => {
        const tick = () => {
          if (cancelled) return;
          index += 1;
          setTyped(localized.slice(0, index));
          if (isTypeSoundEnabled()) playTypeClick();
          if (index < localized.length) {
            timerRef.current = setTimeout(tick, speed);
          }
        };
        tick();
      }, delay);
      timerRef.current = beginDelay;
    };

    // Wait for the first user gesture so the typing clicks are audible.
    const unsubscribe = onAudioUnlock(() => start());
    const fallback = setTimeout(() => start(), 1400);

    return () => {
      cancelled = true;
      clearTimeout(fallback);
      unsubscribe();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  return (
    <span
      className={`typed-word ${className}`}
      data-typed-word={text}
      data-no-translate
    >
      {typed}
      {caret && typed.length < localized.length && (
        <span className="typed-caret" aria-hidden="true" />
      )}
    </span>
  );
}
