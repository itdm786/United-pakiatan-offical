"use client";

import { useEffect, useRef } from "react";
import { PartyEmblem } from "./PartyEmblem";

const SESSION_FLAG = "up_splash_seen";

/**
 * Site preloader — the splash style from the app reference: deep red field with
 * faint concentric rings, the party emblem on a cream disc, the unitedPakistan
 * wordmark and the five-ideology tagline.
 *
 * Pure CSS timing, so it never blocks the app; once it has been seen, later
 * loads in the same browsing session skip it entirely (no flash, no replay).
 */
export function SitePreloader({ logoUrl, enabled = true }: { logoUrl?: string; enabled?: boolean }) {
  const doneRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const markSeen = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      try {
        sessionStorage.setItem(SESSION_FLAG, "1");
      } catch {
        // storage unavailable — the splash simply replays on the next load
      }
      document.documentElement.classList.add("up-splash-seen");
    };

    let hasSeen = false;
    try {
      hasSeen = sessionStorage.getItem(SESSION_FLAG) === "1";
    } catch {
      hasSeen = false;
    }

    if (hasSeen) {
      markSeen();
      return () => {
        cancelled = true;
      };
    }

    const timer = setTimeout(() => {
      if (!cancelled) markSeen();
    }, 3000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <div data-testid="site-preloader" className="site-preloader" aria-hidden="true">
      <div className="site-preloader__rings" />
      <div className="site-preloader__inner">
        <div className="site-preloader__disc">
          {logoUrl ? (
            <img src={logoUrl} alt="United Pakistan logo" className="no-grayscale w-[72%] h-[72%] object-contain" />
          ) : (
            <PartyEmblem className="w-[68%] h-[68%]" title="United Pakistan emblem" />
          )}
        </div>
      </div>
    </div>
  );
}
