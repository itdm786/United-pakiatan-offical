"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutTemplate,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { MediaPickerModal } from "./MediaLibraryModal";

interface Section {
  id: number;
  sectionKey: string;
  eyebrow: string;
  heading: string;
  accent: string;
  description: string;
  buttonLabel: string;
  buttonHref: string;
  imageUrl: string;
  sortOrder: number;
  status: string;
}

const CORE_SECTIONS = new Set([
  "hero", "about", "ideologies", "history", "roadmap", "manifesto", "news",
  "gallery", "books", "columns", "united_times", "leadership", "videos", "cta",
]);

const EMPTY: Omit<Section, "id"> = {
  sectionKey: "",
  eyebrow: "",
  heading: "",
  accent: "",
  description: "",
  buttonLabel: "",
  buttonHref: "",
  imageUrl: "",
  sortOrder: 100,
  status: "draft",
};

type FormState = Omit<Section, "id">;

const FIELD_LABELS: Record<string, string> = {
  eyebrow: "Eyebrow",
  heading: "Main Heading",
  accent: "Heading Accent",
  description: "Description",
  buttonLabel: "Button Label",
  buttonHref: "Button Link",
  imageUrl: "Section Image",
  sortOrder: "Order",
  status: "Visibility",
};

export function HomepageManager({ canEdit, canEditHeroSlides, onEditHeroSlides }: { canEdit: boolean; canEditHeroSlides: boolean; onEditHeroSlides: () => void }) {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<FormState>({ ...EMPTY });
  const [busy, setBusy] = useState<number | "new" | null>(null);
  const [message, setMessage] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = (text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 3200);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/collection/homepage_sections");
      const json = await res.json();
      setSections((json.data || []).sort((a: Section, b: Section) => a.sortOrder - b.sortOrder));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      if (!cancelled) void load();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [load]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const patch = async (id: number, payload: Record<string, unknown>) => {
    setBusy(id);
    const res = await fetch(`/api/admin/collection/homepage_sections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(null);
    if (!res.ok) {
      const json = await res.json();
      flash(json.error || "Could not save changes.");
      return false;
    }
    await load();
    return true;
  };

  const toggleVisibility = async (section: Section) => {
    const next = section.status === "published" ? "draft" : "published";
    if (await patch(section.id, { status: next })) {
      flash(next === "published" ? `“${section.heading}” is now visible on the homepage.` : `“${section.heading}” is hidden from the homepage.`);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const a = sections[index];
    const b = sections[target];
    setBusy(a.id);
    await Promise.all([
      fetch(`/api/admin/collection/homepage_sections/${a.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: b.sortOrder }),
      }),
      fetch(`/api/admin/collection/homepage_sections/${b.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: a.sortOrder }),
      }),
    ]);
    await load();
    setBusy(null);
    flash("Section order updated.");
  };

  const openEdit = (section: Section) => {
    setForm({
      sectionKey: section.sectionKey,
      eyebrow: section.eyebrow,
      heading: section.heading,
      accent: section.accent,
      description: section.description,
      buttonLabel: section.buttonLabel,
      buttonHref: section.buttonHref,
      imageUrl: section.imageUrl,
      sortOrder: section.sortOrder,
      status: section.status,
    });
    setEditing(section.id);
  };

  const openCreate = () => {
    setForm({ ...EMPTY, sortOrder: Math.max(100, ...sections.map((x) => x.sortOrder + 1)) });
    setEditing("new");
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(editing);
    const isNew = editing === "new";
    const payload: Record<string, unknown> = { ...form };
    if (!isNew) delete payload.sectionKey;
    const res = await fetch(
      isNew ? "/api/admin/collection/homepage_sections" : `/api/admin/collection/homepage_sections/${editing}`,
      {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    setBusy(null);
    const json = await res.json();
    if (!res.ok) {
      flash(json.error || "Could not save this section.");
      return;
    }
    setEditing(null);
    await load();
    flash(isNew ? "New homepage section added — it is live on the public site." : "Homepage section updated.");
  };

  const remove = async (section: Section) => {
    if (!confirm(`Delete the custom section “${section.heading || section.sectionKey}”? This is audited.`)) return;
    const res = await fetch(`/api/admin/collection/homepage_sections/${section.id}`, { method: "DELETE" });
    if (!res.ok) {
      flash((await res.json()).error || "Could not delete this section.");
      return;
    }
    await load();
    flash("Custom section removed.");
  };

  const published = sections.filter((s) => s.status === "published").length;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--c-surface)] border border-[var(--c-hairline)] px-5 py-4">
        <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[var(--c-text)]">
          <LayoutTemplate className="w-4 h-4 text-[var(--c-brand)]" />
          Homepage Manager · {published}/{sections.length} visible
        </div>
        <div className="flex items-center gap-3">
          {canEditHeroSlides && (
            <button type="button" onClick={onEditHeroSlides} className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--c-hairline)] text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-text)] hover:border-[var(--c-brand)] hover:text-[var(--c-brand)] transition-colors">
              <ImageIcon className="w-4 h-4" /> Edit 4 Hero Slides
            </button>
          )}
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-text)] hover:text-[var(--c-brand-paper)]">
            View site <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          {canEdit && (
            <button type="button" onClick={openCreate} data-testid="add-section" className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.16em] hover:bg-[var(--c-accent2-deep)]">
              <Plus className="w-4 h-4" /> Add section
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className="p-3.5 bg-[var(--c-surface)] border border-[var(--c-brand)]/40 text-xs font-semibold text-[var(--c-text)] flex items-center gap-2" role="status">
          <CheckCircle2 className="w-4 h-4 text-[var(--c-brand)]" /> {message}
        </div>
      )}

      {/* Editor / create form */}
      {editing !== null && (
        <form onSubmit={save} className="bg-[var(--c-surface)] border border-[var(--c-brand)]/40 p-6" data-testid="section-editor">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-display text-2xl font-black uppercase text-[var(--c-text)]">
              {editing === "new" ? "Add homepage section" : "Edit homepage section"}
            </h2>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close editor" className="p-2 text-[var(--c-muted)] hover:text-[var(--c-text)]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {editing === "new" && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">Section Key (unique)</label>
                <input required value={form.sectionKey} onChange={(e) => setForm({ ...form, sectionKey: e.target.value })} placeholder="press-releases" className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm" />
              </div>
            )}
            {(["eyebrow", "heading", "accent", "buttonLabel", "buttonHref"] as const).map((key) => (
              <div key={key}>
                <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">{FIELD_LABELS[key]}</label>
                <input value={String(form[key])} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm" />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">Description</label>
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">Section Image</label>
              <div className="flex gap-2">
                <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="/images/..." className="flex-1 h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm" />
                <button type="button" onClick={() => setPickerOpen(true)} className="px-3 h-10 bg-[var(--c-ink)] text-[var(--c-on-ink)] text-xs font-bold uppercase tracking-wider">Browse</button>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">Order</label>
              <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-1.5">Visibility</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm">
                <option value="published">Show on homepage</option>
                <option value="draft">Hidden (draft)</option>
              </select>
            </div>
          </div>
          <div className="mt-5 flex gap-3">
            <button type="submit" disabled={busy === editing} className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.18em] hover:bg-[var(--c-accent2-deep)] disabled:opacity-60">
              {busy === editing && <Loader2 className="w-4 h-4 animate-spin" />} Save section
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-6 py-3 border border-[var(--c-hairline-strong)] text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-text)]">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-14 flex items-center justify-center gap-2 text-sm text-[var(--c-muted)]"><Loader2 className="w-4 h-4 animate-spin" /> Loading homepage sections…</div>
      ) : (
        <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] divide-y divide-[var(--c-hairline)]">
          {sections.map((section, index) => (
            <div key={section.id} className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center" data-testid={`section-row-${section.sectionKey}`}>
              <div className="w-14 h-14 shrink-0 bg-[var(--c-paper-alt)] border border-[var(--c-hairline)] flex items-center justify-center overflow-hidden">
                {section.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={section.imageUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-[var(--c-muted)]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 bg-[var(--c-paper-alt)] border border-[var(--c-hairline)] text-[10px] font-bold uppercase tracking-wider text-[var(--c-accent2-deep)]">{section.sectionKey}</span>
                  <span className="text-[10px] font-bold text-[var(--c-muted)]">#{section.sortOrder}</span>
                  {!CORE_SECTIONS.has(section.sectionKey) && (
                    <span className="px-2 py-0.5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-bold uppercase tracking-wider">Custom</span>
                  )}
                </div>
                <div className="font-display text-xl font-black uppercase text-[var(--c-text)] mt-1 truncate">
                  {section.heading || "Untitled"} {section.accent && <span className="text-[var(--c-brand-paper)]">{section.accent}</span>}
                </div>
                {(section.eyebrow || section.buttonLabel) && (
                  <div className="text-[11px] text-[var(--c-muted)] mt-0.5 truncate">
                    {section.eyebrow}{section.eyebrow && section.buttonLabel ? " · " : ""}{section.buttonLabel}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {canEdit && (
                  <>
                    <button type="button" onClick={() => toggleVisibility(section)} aria-pressed={section.status === "published"} title={section.status === "published" ? "Hide from homepage" : "Show on homepage"} data-testid={`toggle-${section.sectionKey}`} className={`inline-flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold uppercase tracking-wider border transition-colors ${section.status === "published" ? "border-[var(--c-brand)] text-[var(--c-brand-paper)]" : "border-[var(--c-hairline-strong)] text-[var(--c-muted)]"}`}>
                      {busy === section.id ? <Loader2 className="w-3 h-3 animate-spin" /> : section.status === "published" ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {section.status === "published" ? "Shown" : "Hidden"}
                    </button>
                    <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${section.sectionKey} up`} className="p-2 border border-[var(--c-hairline-strong)] text-[var(--c-text)] disabled:opacity-30 hover:border-[var(--c-brand)]"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => move(index, 1)} disabled={index === sections.length - 1} aria-label={`Move ${section.sectionKey} down`} className="p-2 border border-[var(--c-hairline-strong)] text-[var(--c-text)] disabled:opacity-30 hover:border-[var(--c-brand)]"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => openEdit(section)} aria-label={`Edit ${section.sectionKey}`} className="p-2 border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)]"><Pencil className="w-3.5 h-3.5" /></button>
                    {!CORE_SECTIONS.has(section.sectionKey) && (
                      <button type="button" onClick={() => remove(section)} aria-label={`Delete ${section.sectionKey}`} className="p-2 border border-[var(--c-hairline-strong)] text-[var(--c-muted)] hover:text-[var(--c-brand-paper)] hover:border-[var(--c-brand)]"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <MediaPickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
    </div>
  );
}
