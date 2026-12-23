"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type SiteMode = "light" | "dark";

interface ModeValue {
  mode: SiteMode;
  setMode: (mode: SiteMode) => void;
  toggleMode: () => void;
}

const ModeContext = createContext<ModeValue>({
  mode: "light",
  setMode: () => {},
  toggleMode: () => {},
});

const MODE_COOKIE = "up_mode";

export function useMode() {
  return useContext(ModeContext);
}

/**
 * Outermost public wrapper. The server renders the visitor's saved mode (cookie)
 * or the admin-chosen default, so the first paint is already correct.
 */
export function SiteShell({ initialMode, children }: { initialMode: SiteMode; children: ReactNode }) {
  const [mode, setModeState] = useState<SiteMode>(initialMode);

  const setMode = useCallback((next: SiteMode) => {
    setModeState(next);
    document.cookie = `${MODE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const toggleMode = useCallback(() => {
    setMode(mode === "dark" ? "light" : "dark");
  }, [mode, setMode]);

  const value = useMemo(() => ({ mode, setMode, toggleMode }), [mode, setMode, toggleMode]);

  return (
    <ModeContext.Provider value={value}>
      <div
        className="up-site bg-[var(--c-paper)] text-[var(--c-text)]"
        data-mode={mode}
      >
        {children}
      </div>
    </ModeContext.Provider>
  );
}
