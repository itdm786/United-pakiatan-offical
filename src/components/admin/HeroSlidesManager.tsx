"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Image as ImageIcon, Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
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
        if (Array.isArray(stored) && stored.length) {
          setSlides(stored.map((item: Partial<Slide>, i: number) => ({
            word: typeof item?.word === "string" ? item.word : `Slide ${i + 1}`,
            image: typeof item?.image === "string" ? item.image : "",
          })));
        }
      })
      .catch(() => setError("Could not load hero slides."))
      .finally(() => setLoading(false));
  }, []);

  const updateSlide = (index: number, patch: Partial<Slide>) =>
    setSlides((prev) => prev.map((slide, i) => i === index ? { ...slide, ...patch } : slide));

  const moveSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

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
    <div className="max-w-6xl space-y-6">
      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--c-text)]">Hero Slider Manager</h2>
          <p className="text-xs text-[var(--c-muted)] mt-1">Add as many rotating hero backgrounds as needed, edit their animated words and images, or change their order.</p>
          <p className="text-xs text-[var(--c-muted)] mt-1">{slides.length} slides currently configured.</p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && (
            <>
              <button type="button" onClick={() => setSlides((prev) => [...prev, { word: `New Word ${prev.length + 1}`, image: "" }])} className="inline-flex items-center gap-2 px-4 py-3 border border-[var(--c-hairline)] text-[var(--c-text)] text-xs font-bold uppercase tracking-wider hover:border-[var(--c-brand)]">
                <Plus className="w-4 h-4" /> Add Slider
              </button>
              <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4 text-[var(--c-brand)]" /> : <Save className="w-4 h-4" />}
                {saved ? "Saved" : "Save Sliders"}
              </button>
            </>
          )}
        </div>
      </div>

      {error && <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs">{error}</div>}
      {saved && <div role="status" className="p-3 bg-green-50 border border-green-200 text-green-800 text-xs font-semibold">Hero sliders saved successfully.</div>}

      <div className="grid md:grid-cols-2 gap-5">
        {slides.map((slide, index) => (
          <div key={index} className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold text-sm text-[var(--c-text)]">Slider {index + 1}</h3>
              {canEdit && (
                <div className="flex items-center gap-1">
                  <button type="button" title="Move up" aria-label={`Move slider ${index + 1} up`} disabled={index === 0} onClick={() => moveSlide(index, -1)} className="p-2 border border-[var(--c-hairline)] disabled:opacity-30"><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" title="Move down" aria-label={`Move slider ${index + 1} down`} disabled={index === slides.length - 1} onClick={() => moveSlide(index, 1)} className="p-2 border border-[var(--c-hairline)] disabled:opacity-30"><ArrowDown className="w-4 h-4" /></button>
                  <button type="button" title="Delete slider" aria-label={`Delete slider ${index + 1}`} disabled={slides.length <= 1} onClick={() => setSlides((prev) => prev.filter((_, i) => i !== index))} className="p-2 border border-red-200 text-red-700 disabled:opacity-30"><Trash2 className="w-4 h-4" /></button>
                </div>
              )}
            </div>
            <div className="aspect-video bg-[var(--c-paper-alt)] border border-[var(--c-hairline)] overflow-hidden">
              {slide.image ? <img src={slide.image} alt={slide.word} className="w-full h-full object-cover" /> : <div className="h-full flex flex-col gap-2 items-center justify-center text-[var(--c-muted)]"><ImageIcon className="w-8 h-8" /><span className="text-xs">No image selected</span></div>}
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--c-muted)] mb-1.5">Animated Word</label>
              <input disabled={!canEdit} value={slide.word} onChange={(e) => updateSlide(index, { word: e.target.value })} className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm disabled:opacity-60" />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--c-muted)] mb-1.5">Background Image URL</label>
              <div className="flex gap-2">
                <input disabled={!canEdit} value={slide.image} onChange={(e) => updateSlide(index, { image: e.target.value })} placeholder="/images/your-image.jpg" className="min-w-0 flex-1 h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-xs disabled:opacity-60" />
                <button type="button" disabled={!canEdit} onClick={() => setPickerIndex(index)} className="px-3 h-10 bg-[var(--c-ink)] text-white text-xs font-bold uppercase disabled:opacity-60"><Upload className="w-3.5 h-3.5 inline mr-1" /> Browse</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {canEdit && (
        <div className="flex justify-end">
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-wider disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save All Sliders
          </button>
        </div>
      )}

      <MediaPickerModal open={pickerIndex !== null} onClose={() => setPickerIndex(null)} onSelect={(url) => { if (pickerIndex !== null) updateSlide(pickerIndex, { image: url }); }} />
    </div>
  );
}
