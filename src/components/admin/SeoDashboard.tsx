"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleAlert, Loader2, Search, Sparkles, Wand2 } from "lucide-react";

interface ColumnSeo {
  id: number;
  slug: string;
  title: string;
  author: string;
  excerpt: string;
  imageUrl: string;
  status: string;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  ogImage: string;
  canonicalUrl: string;
  robots: string;
}

interface Score {
  score: number;
  checks: Array<{ label: string; ok: boolean; hint: string }>;
}

function scoreColumn(c: ColumnSeo): Score {
  const checks = [
    {
      label: "SEO title",
      ok: c.seoTitle.length >= 15 && c.seoTitle.length <= 60,
      hint: "15–60 characters",
    },
    {
      label: "Meta description",
      ok: c.seoDescription.length >= 70 && c.seoDescription.length <= 160,
      hint: "70–160 characters",
    },
    {
      label: "Focus keyword",
      ok: Boolean(c.focusKeyword) && c.title.toLowerCase().includes(c.focusKeyword.toLowerCase()),
      hint: "Present and used in the headline",
    },
    { label: "Social share image", ok: Boolean(c.ogImage), hint: "Add an OG image" },
    { label: "Canonical URL", ok: Boolean(c.canonicalUrl), hint: "Set the canonical URL" },
    { label: "Robots directive", ok: /index/.test(c.robots || ""), hint: "Allow indexing" },
  ];
  return { score: Math.round((checks.filter((x) => x.ok).length / checks.length) * 100), checks };
}

function goalOf(c: ColumnSeo): Partial<ColumnSeo> {
  return {
    seoTitle: c.seoTitle || `${c.title} — United Pakistan`.slice(0, 60),
    seoDescription:
      c.seoDescription || `${c.excerpt} Read the full column by ${c.author} on United Pakistan.`.slice(0, 160),
    focusKeyword: c.focusKeyword || c.title.split(" ").slice(0, 2).join(" "),
    ogImage: c.ogImage || c.imageUrl || "",
    canonicalUrl: c.canonicalUrl || `/columns?article=${c.slug}`,
    robots: c.robots || "index,follow",
  };
}

export function SeoDashboard({ canEdit }: { canEdit: boolean }) {
  const [columns, setColumns] = useState<ColumnSeo[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState<number | null>(null);
  const [allWorking, setAllWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [previewId, setPreviewId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [colsRes, settingsRes] = await Promise.all([
        fetch("/api/admin/collection/columns"),
        fetch("/api/admin/settings"),
      ]);
      const colsJson = await colsRes.json();
      const settingsJson = await settingsRes.json();
      setColumns(colsJson.data || []);
      setSettings(settingsJson.data?.seo_defaults || {});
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

  const scores = useMemo(() => columns.map((c) => ({ column: c, ...scoreColumn(c) })), [columns]);
  const average = scores.length
    ? Math.round(scores.reduce((sum, item) => sum + item.score, 0) / scores.length)
    : 0;
  const fullyOptimized = scores.filter((x) => x.score === 100).length;

  const optimize = async (c: ColumnSeo) => {
    setWorking(c.id);
    setMessage("");
    try {
      const res = await fetch(`/api/admin/collection/columns/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(goalOf(c)),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Optimization failed");
      await load();
      setMessage(`Optimized “${c.title}”. Audit trail recorded.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Optimization failed");
    } finally {
      setWorking(null);
    }
  };

  const optimizeAll = async () => {
    setAllWorking(true);
    setMessage("");
    try {
      for (const c of columns) {
        if (scoreColumn(c).score === 100) continue;
        await fetch(`/api/admin/collection/columns/${c.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(goalOf(c)),
        });
      }
      await load();
      setMessage("All columns optimized. Every change was written to the audit log.");
    } finally {
      setAllWorking(false);
    }
  };

  const preview = columns.find((c) => c.id === previewId) || columns[0];

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Average SEO score", value: `${average}%` },
          { label: "Fully optimized", value: `${fullyOptimized}/${columns.length}` },
          { label: "Columns tracked", value: String(columns.length) },
          { label: "Indexable", value: String(columns.filter((c) => /index/.test(c.robots || "")).length) },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)]">
              {kpi.label}
            </div>
            <div className="font-display text-3xl font-black uppercase text-[var(--c-text)] mt-2">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-black uppercase text-[var(--c-text)] flex items-center gap-2">
              <Search className="w-5 h-5 text-[var(--c-brand)]" />
              Search result preview
            </h2>
            <p className="text-xs text-[var(--c-muted)] mt-1">
              How a column appears in search engines and social shares.
            </p>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={optimizeAll}
              disabled={allWorking || fullyOptimized === columns.length}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.16em] hover:bg-[var(--c-accent2-deep)] disabled:opacity-60"
            >
              {allWorking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              Optimize all
            </button>
          )}
        </div>

        <select
          value={preview?.id ?? ""}
          onChange={(e) => setPreviewId(Number(e.target.value))}
          className="mt-4 h-10 px-3 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-sm text-[var(--c-text)]"
        >
          {columns.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>

        {preview && (
          <div className="mt-4 p-5 bg-[var(--c-paper)] border border-[var(--c-hairline)] max-w-2xl">
            <div className="text-xs text-[var(--c-muted)]">unitedpakistan.pk › columns › {preview.slug}</div>
            <div className="font-display text-2xl font-black uppercase text-[var(--c-brand-paper)] mt-1">
              {preview.seoTitle || `${preview.title} — United Pakistan`}
            </div>
            <p className="text-sm text-[var(--c-muted)] mt-1.5 leading-relaxed">
              {preview.seoDescription || preview.excerpt}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider">
              <span className="px-2 py-1 border border-[var(--c-hairline-strong)] text-[var(--c-text)]">
                {preview.robots || "index,follow"}
              </span>
              {preview.focusKeyword && (
                <span className="px-2 py-1 border border-[var(--c-hairline-strong)] text-[var(--c-text)]">
                  keyword: {preview.focusKeyword}
                </span>
              )}
              <span className="px-2 py-1 border border-[var(--c-hairline-strong)] text-[var(--c-text)]">
                {preview.canonicalUrl || `/columns?article=${preview.slug}`}
              </span>
            </div>
          </div>
        )}

        <div className="mt-5 grid sm:grid-cols-3 gap-4 text-xs">
          {[
            { label: "Default meta title", value: settings.defaultTitle || "—" },
            { label: "Default description", value: settings.defaultDescription || "—" },
            { label: "Default share image", value: settings.ogImage || "—" },
          ].map((f) => (
            <div key={f.label} className="p-4 bg-[var(--c-paper)] border border-[var(--c-hairline)]">
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)]">{f.label}</div>
              <div className="mt-1 text-[var(--c-text)] font-semibold break-words">{f.value}</div>
            </div>
          ))}
        </div>
      </div>

      {message && (
        <div className="p-3.5 bg-[var(--c-surface)] border border-[var(--c-brand)]/40 text-xs font-semibold text-[var(--c-text)] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--c-brand)]" />
          {message}
        </div>
      )}

      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--c-hairline)]">
          <h2 className="font-display text-2xl font-black uppercase text-[var(--c-text)]">
            Column SEO checklist
          </h2>
          <p className="text-xs text-[var(--c-muted)] mt-1">
            Every field is editable in Columns &amp; Authors; every save is audited.
          </p>
        </div>
        {loading ? (
          <div className="p-10 text-center text-sm text-[var(--c-muted)] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading columns…
          </div>
        ) : (
          <div className="divide-y divide-[var(--c-hairline)]">
            {scores.map(({ column, score, checks }) => (
              <div key={column.id} className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display text-xl font-black uppercase text-[var(--c-text)] truncate">
                      {column.title}
                    </div>
                    <div className="text-[11px] text-[var(--c-muted)] mt-1">
                      /{column.slug} · {column.author} · {column.status}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                        score === 100
                          ? "bg-[var(--c-brand)] text-[var(--c-on-brand)]"
                          : "bg-[var(--c-paper-alt)] text-[var(--c-text)]"
                      }`}
                      data-testid="seo-score"
                    >
                      {score}%
                    </span>
                    {canEdit && score < 100 && (
                      <button
                        type="button"
                        onClick={() => optimize(column)}
                        disabled={working === column.id}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--c-hairline-strong)] text-[11px] font-bold uppercase tracking-wider text-[var(--c-text)] hover:border-[var(--c-brand)]"
                      >
                        {working === column.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5 text-[var(--c-brand)]" />}
                        Optimize
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {checks.map((check) => (
                    <span
                      key={check.label}
                      title={check.hint}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border ${
                        check.ok
                          ? "border-[var(--c-brand)]/45 text-[var(--c-text)]"
                          : "border-[var(--c-hairline)] text-[var(--c-muted)]"
                      }`}
                    >
                      {check.ok ? (
                        <CheckCircle2 className="w-3 h-3 text-[var(--c-brand)]" />
                      ) : (
                        <CircleAlert className="w-3 h-3" />
                      )}
                      {check.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
