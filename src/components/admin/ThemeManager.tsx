"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, Moon, Palette, RotateCcw, Sun } from "lucide-react";
import {
  DEFAULT_THEME,
  THEME_PRESETS,
  deriveTokens,
  normalizeHex,
  normalizeTheme,
  tokensToStyle,
  validateTheme,
  type ColourKey,
  type SiteTheme,
} from "@/lib/theme";

const FIELDS: Array<{ key: ColourKey; label: string; role: string }> = [
  { key: "base", label: "Black (base)", role: "Dark sections, headings and primary buttons" },
  { key: "surface", label: "White (surface)", role: "Page background and cards" },
  { key: "accent", label: "Colour 1 (primary)", role: "Buttons, bars, borders and heading accent" },
  { key: "accent2", label: "Colour 2 (secondary)", role: "Eyebrows, labels and button hover" },
];

type Status = "idle" | "saving" | "saved" | "error";

export function ThemeManager({ canEdit }: { canEdit: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<SiteTheme>(DEFAULT_THEME);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const validation = useMemo(() => validateTheme(draft), [draft]);
  const tokens = useMemo(() => deriveTokens(draft, draft.defaultMode), [draft]);
  const previewStyle = useMemo(() => tokensToStyle(tokens) as CSSProperties, [tokens]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && json?.data) setDraft(normalizeTheme(json.data.theme));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const save = useCallback(
    async (next: SiteTheme) => {
      setStatus("saving");
      setMessage("");
      try {
        const res = await fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "theme", value: next }),
        });
        const json = await res.json();
        if (!res.ok) {
          setStatus("error");
          setMessage(json.error || "Could not save the theme.");
          return;
        }
        setStatus("saved");
        setMessage("Saved — the public site now uses these colours.");
        router.refresh();
      } catch {
        setStatus("error");
        setMessage("Network error while saving.");
      }
    },
    [router]
  );

  const apply = useCallback(
    (next: SiteTheme) => {
      setDraft(next);
      if (timer.current) clearTimeout(timer.current);
      if (!canEdit) return;
      const check = validateTheme(next);
      if (!check.ok) {
        setStatus("error");
        setMessage(check.issues.join(" "));
        return;
      }
      setStatus("idle");
      setMessage("");
      timer.current = setTimeout(() => {
        void save(next);
      }, 400);
    },
    [canEdit, save]
  );

  const updateField = (key: ColourKey, value: string) =>
    apply({ ...draft, [key]: value });

  const isPresetActive = (preset: SiteTheme) =>
    (["base", "surface", "accent", "accent2"] as ColourKey[]).every(
      (key) => preset[key].toUpperCase() === draft[key].toUpperCase()
    );

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--c-surface)] border border-[var(--c-hairline)] px-5 py-4">
        <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[var(--c-text)]">
          <Palette className="w-4 h-4 text-[var(--c-brand)]" />
          Site Theme
        </div>
        <div className="flex items-center gap-2 text-xs" role="status" aria-live="polite">
          {status === "saving" && (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[var(--c-brand)]" />
              <span className="text-[var(--c-muted)]">Applying…</span>
            </>
          )}
          {status === "saved" && (
            <>
              <CheckCircle2 className="w-4 h-4 text-[var(--c-brand)]" />
              <span className="text-[var(--c-text)] font-semibold">{message}</span>
            </>
          )}
          {status === "error" && (
            <>
              <AlertTriangle className="w-4 h-4 text-[var(--c-brand)]" />
              <span className="text-[var(--c-brand-paper)] font-semibold">{message}</span>
            </>
          )}
          {status === "idle" && (
            <span className="text-[var(--c-muted)]">
              {loaded ? "Pick a colour — changes save automatically." : "Loading current theme…"}
            </span>
          )}
        </div>
      </div>

      {/* Presets */}
      <section className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6">
        <h3 className="font-display text-2xl font-black uppercase text-[var(--c-text)]">
          Ready-made themes
        </h3>
        <p className="text-xs text-[var(--c-muted)] mt-1">
          Black, white and two colours — click any theme to apply it to the whole site.
        </p>
        <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {THEME_PRESETS.map((preset) => {
            const active = isPresetActive(preset.theme);
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!canEdit}
                onClick={() => apply({ ...preset.theme, defaultMode: draft.defaultMode })}
                aria-pressed={active}
                className={`text-left p-4 border transition-colors ${
                  active
                    ? "border-[var(--c-brand)] bg-[var(--c-paper-alt)]"
                    : "border-[var(--c-hairline)] hover:border-[var(--c-brand)]"
                } disabled:opacity-60`}
              >
                <div className="flex items-center gap-1.5">
                  {(["base", "surface", "accent", "accent2"] as Array<ColourKey>).map((key) => (
                    <span
                      key={key}
                      className="w-6 h-6 border border-[var(--c-hairline-strong)]"
                      style={{ backgroundColor: preset.theme[key] }}
                      aria-hidden="true"
                    />
                  ))}
                  {active && (
                    <span className="ml-auto text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--c-brand-paper)]">
                      Active
                    </span>
                  )}
                </div>
                <div className="mt-3 text-sm font-bold text-[var(--c-text)]">{preset.name}</div>
                <div className="text-[11px] text-[var(--c-muted)] mt-0.5">{preset.note}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Four colours */}
      <section className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-black uppercase text-[var(--c-text)]">
              Your four colours
            </h3>
            <p className="text-xs text-[var(--c-muted)] mt-1">
              Change them one by one; the site takes on each colour as soon as it is valid.
            </p>
          </div>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => apply(DEFAULT_THEME)}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--c-hairline-strong)] text-xs font-bold uppercase tracking-[0.16em] text-[var(--c-text)] hover:border-[var(--c-brand)] disabled:opacity-60"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--c-brand)]" />
            Reset to default
          </button>
        </div>

        <div className="mt-5 grid sm:grid-cols-2 gap-4">
          {FIELDS.map((field) => (
            <div
              key={field.key}
              className="p-4 bg-[var(--c-paper)] border border-[var(--c-hairline)]"
            >
              <label
                htmlFor={`theme-${field.key}`}
                className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-text)]"
              >
                {field.label}
              </label>
              <p className="text-[11px] text-[var(--c-muted)] mt-0.5">{field.role}</p>
              <div className="mt-3 flex items-center gap-3">
                <input
                  type="color"
                  aria-label={`${field.label} colour picker`}
                  disabled={!canEdit}
                  value={normalizeHex(draft[field.key], "#000000")}
                  onChange={(e) => updateField(field.key, e.target.value)}
                  className="w-12 h-10 border border-[var(--c-hairline-strong)] cursor-pointer disabled:opacity-60"
                />
                <input
                  id={`theme-${field.key}`}
                  type="text"
                  inputMode="text"
                  spellCheck={false}
                  disabled={!canEdit}
                  value={draft[field.key]}
                  onChange={(e) => updateField(field.key, e.target.value)}
                  placeholder="#000000"
                  className="h-10 px-3 w-36 bg-[var(--c-surface)] border border-[var(--c-hairline)] text-sm font-mono text-[var(--c-text)] focus:outline-none focus:border-[var(--c-brand)] disabled:opacity-60"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 p-4 bg-[var(--c-paper)] border border-[var(--c-hairline)]">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-text)]">
            Default site mode
          </div>
          <p className="text-[11px] text-[var(--c-muted)] mt-0.5">
            What visitors see first — a white or a black site. They can switch any time with the sun/moon button in the header.
          </p>
          <div
            role="group"
            aria-label="Default site mode"
            className="mt-3 inline-flex border border-[var(--c-hairline-strong)] overflow-hidden rounded-lg"
          >
            {(["light", "dark"] as const).map((m) => (
              <button
                key={m}
                type="button"
                disabled={!canEdit}
                aria-pressed={draft.defaultMode === m}
                onClick={() => apply({ ...draft, defaultMode: m })}
                className={`rounded-none inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-colors disabled:opacity-60 ${
                  draft.defaultMode === m
                    ? "bg-[var(--c-brand)] text-[var(--c-on-brand)]"
                    : "text-[var(--c-text)] hover:bg-[var(--c-paper-alt)]"
                }`}
              >
                {m === "light" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {m === "light" ? "White" : "Black"}
              </button>
            ))}
          </div>
        </div>

        {!validation.ok && (
          <ul className="mt-4 space-y-1 text-xs text-[var(--c-brand-paper)] font-medium">
            {validation.issues.map((issue) => (
              <li key={issue}>• {issue}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Live preview */}
      <section className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6">
        <h3 className="font-display text-2xl font-black uppercase text-[var(--c-text)]">
          Preview
        </h3>
        <p className="text-xs text-[var(--c-muted)] mt-1">
          How headings, buttons, labels and cards look with the colours above.
        </p>
        <div
          className="mt-4 border border-[var(--c-hairline)] overflow-hidden"
          style={previewStyle}
        >
          <div className="bg-[var(--c-ink-deep)] p-6">
            <div className="eyebrow-rule-light">The Time Is Now</div>
            <div className="font-display text-4xl font-black uppercase text-[var(--c-on-ink)] mt-2">
              Five <span className="text-[var(--c-brand-ink)]">Pillars</span>
            </div>
            <button
              type="button"
              className="mt-4 px-5 py-2.5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.2em]"
            >
              Join Now
            </button>
          </div>
          <div className="bg-[var(--c-paper)] p-6">
            <div className="eyebrow-rule">About the Movement</div>
            <div className="font-display text-3xl font-black uppercase text-[var(--c-text)] mt-2">
              We Are the <span className="text-[var(--c-brand-paper)]">Storm.</span>
            </div>
            <p className="text-sm text-[var(--c-muted)] mt-2 leading-relaxed">
              Body copy sits on the white surface in the muted text colour.
            </p>
            <div className="mt-4 p-4 bg-[var(--c-surface)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)]">
              Card surface ·{" "}
              <span className="text-[var(--c-accent2-deep)] font-bold uppercase tracking-[0.14em] text-[11px]">
                Secondary label
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
