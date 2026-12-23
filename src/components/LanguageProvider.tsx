"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import urMap from "@/lib/ur-map.json";

export type Locale = "en" | "ur";

interface LanguageValue {
  locale: Locale;
  isUrdu: boolean;
  hydrated: boolean;
  setLocale: (locale: Locale) => void;
  toggle: () => void;
}

const LanguageContext = createContext<LanguageValue>({
  locale: "en",
  isUrdu: false,
  hydrated: false,
  setLocale: () => {},
  toggle: () => {},
});

const STORAGE_KEY = "up_locale";
// Module-level so English source text survives effect re-runs and route changes.
const originalText = new WeakMap<Text, string>();
const COOKIE_KEY = "up_locale";
const translations = urMap as Record<string, string>;

export function LanguageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [locale, setLocaleState] = useState<Locale>("en");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const restoreSavedLocale = () => {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(STORAGE_KEY);
      } catch {
        stored = null;
      }
      if (!stored) {
        const cookie = document.cookie
          .split("; ")
          .find((row) => row.startsWith(`${COOKIE_KEY}=`));
        stored = cookie ? cookie.split("=")[1] : null;
      }
      if (cancelled) return;
      setLocaleState(stored === "ur" ? "ur" : "en");
      setHydrated(true);
    };
    // Read after mount so the server-rendered English markup stays consistent.
    const frame = requestAnimationFrame(restoreSavedLocale);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  const persist = useCallback((next: Locale) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage restrictions
    }
    document.cookie = `${COOKIE_KEY}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      persist(next);
      setLocaleState(next);
    },
    [persist]
  );

  const toggle = useCallback(() => {
    setLocale(locale === "en" ? "ur" : "en");
  }, [locale, setLocale]);

  // Apply language attributes + translate rendered text nodes (English stays
  // in the DOM so switching back is instant and lossless).
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.lang = locale === "ur" ? "ur" : "en";
    root.dir = locale === "ur" ? "rtl" : "ltr";
    document.body.classList.toggle("urdu-mode", locale === "ur");

    const applyTranslations = () => {
      const scope = document.querySelector(".up-site");
      if (!scope) return;
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      let current = walker.nextNode();
      while (current) {
        nodes.push(current as Text);
        current = walker.nextNode();
      }

      for (const node of nodes) {
        const parent = node.parentElement;
        if (!parent) continue;
        if (parent.closest("script, style, textarea, input, [data-no-translate]")) continue;

        const raw = originalText.get(node);
        const source = raw ?? node.textContent ?? "";
        if (raw === undefined) originalText.set(node, source);

        if (locale === "en") {
          if (raw !== undefined && node.textContent !== raw) node.textContent = raw;
          continue;
        }

        const trimmed = source.trim();
        // Only translate genuine English copy; leave numbers, dates, emails alone.
        if (!trimmed || !/[A-Za-z]/.test(trimmed)) continue;
        const translated = translations[trimmed];
        if (!translated) continue;

        const lead = source.match(/^\s*/)?.[0] ?? "";
        const trail = source.match(/\s*$/)?.[0] ?? "";
        const nextValue = `${lead}${translated}${trail}`;
        if (node.textContent !== nextValue) node.textContent = nextValue;
      }
    };

    applyTranslations();

    if (locale !== "ur") return;
    const scope = document.querySelector(".up-site");
    if (!scope) return;

    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(applyTranslations);
    });
    observer.observe(scope, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [locale, hydrated, pathname]);

  const value = useMemo<LanguageValue>(
    () => ({ locale, isUrdu: locale === "ur", hydrated, setLocale, toggle }),
    [locale, hydrated, setLocale, toggle]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
