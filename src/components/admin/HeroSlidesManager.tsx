"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Image as ImageIcon, Loader2, Save, Upload } from "lucide-react";
import { MediaPickerModal } from "./MediaLibraryModal";

type Slide = { word: string; image: string };

const DEFAULT_SLIDES: Slide[] = [
  { word: "Workers.", image: "/images/hero-workers.jpg" },
  { word: "Nation.", image: "/images/hero-nation.jpg" },
  { word: "Youth.", image: "/images/hero-youth.jpg" },
  { word: "Farmers.", image: "/images/hero-farmers.jpg" },
];

export function HeroSlidesManager({ canEdit }: { canEdit: boolean }) {
  const [slides, setSlides] = useState<Slide[]>(DEFAULT_SLIDES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((json) => {
        const stored = json.data?.hero_slides?.slides;
        if (Array.isArray(stored)) {
          setSlides(DEFAULT_SLIDES.map((fallback, i) => ({
            word: typeof stored[i]?.word === "string" ? stored[i].word : fallback.word,
            image: typeof stored[i]?.image === "string" ? stored[i].image : fallback.image,
          })));
        }
      })
      .catch(() => setError("Could not load hero slides."))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "hero_slides", value: { slides } }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error || "Could not save hero slides.");
      else {
        setSaved(true);
        window.setTimeout(() => setSaved(false), 2500);
      }
    } catch {
      setError("Network error while saving hero slides.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 flex items-center justify-center gap-2 text-sm text-[var(--c-muted)]"><Loader2 className="w-4 h-4 animate-spin" /> Loading hero slides...</div>;
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--c-text)]">Hero Background Slides</h2>
          <p className="text-xs text-[var(--c-muted)] mt-1">Edit the four rotating backgrounds and their animated words. The main homepage headline and primary hero content are managed in Homepage Manager → Hero.</p>
        </div>
        {canEdit && (
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4 text-[var(--c-brand)]" /> : <Save className="w-4 h-4" />}
            {saved ? "Saved" : "Save Slides"}
          </button>
        )}
      </div>

      {error && <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs">{error}</div>}
      {saved && <div role="status" className="p-3 bg-green-50 border border-green-200 text-green-800 text-xs font-semibold">Hero slides saved successfully.</div>}

      <div className="grid md:grid-cols-2 gap-5">
        {slides.map((slide, index) => (
          <div key={index} className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[var(--c-text)]">Slide {index + 1}</h3>
              <span className="text-[10px] uppercase tracking-wider text-[var(--c-muted)]">Hero background</span>
            </div>
            <div className="aspect-video bg-[var(--c-paper-alt)] border border-[var(--c-hairline)] overflow-hidden">
              {slide.image ? <img src={slide.image} alt={slide.word} className="w-full h-full object-cover" /> : <div className="h-full flex items-center justify-center"><ImageIcon className="w-8 h-8 text-[var(--c-muted)]" /></div>}
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--c-muted)] mb-1.5">Animated Word</label>
              <input disabled={!canEdit} value={slide.word} onChange={(e) => setSlides((prev) => prev.map((s, i) => i === index ? { ...s, word: e.target.value } : s))} className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--c-muted)] mb-1.5">Background Image URL</label>
              <div className="flex gap-2">
                <input disabled={!canEdit} value={slide.image} onChange={(e) => setSlides((prev) => prev.map((s, i) => i === index ? { ...s, image: e.target.value } : s))} className="min-w-0 flex-1 h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-xs disabled:opacity-60" />
                <button type="button" disabled={!canEdit} onClick={() => setPickerIndex(index)} className="px-3 h-10 bg-[var(--c-ink)] text-white text-xs font-bold uppercase disabled:opacity-60"><Upload className="w-3.5 h-3.5 inline mr-1" /> Browse</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        {canEdit && <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-wider disabled:opacity-60">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save All Four Slides</button>}
      </div>

      <MediaPickerModal open={pickerIndex !== null} onClose={() => setPickerIndex(null)} onSelect={(url) => { if (pickerIndex !== null) setSlides((prev) => prev.map((s, i) => i === pickerIndex ? { ...s, image: url } : s)); }} />
    </div>
  );
}
