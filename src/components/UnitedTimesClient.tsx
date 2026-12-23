"use client";

import { useState } from "react";
import { BookOpen, Download, FileText, Layers, X } from "lucide-react";

export interface IssueRecord {
  id: number;
  issueNumber: number;
  title: string;
  publishDate: string;
  topicsCount: number;
  pagesCount: number;
  summary: string;
  coverUrl: string;
  pdfUrl: string;
  color: string;
}

export function UnitedTimesClient({
  issues,
  initialIssue,
  labels,
}: {
  issues: IssueRecord[];
  initialIssue?: number;
  labels: { readOnline: string; downloadPdf: string; latest: string };
}) {
  const [selected, setSelected] = useState<IssueRecord | null>(() =>
    initialIssue ? issues.find((i) => i.issueNumber === initialIssue) ?? null : null
  );

  return (
    <>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
        {issues.map((issue, idx) => (
          <article
            key={issue.id}
            className="group flex flex-col bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] transition-all duration-300 shadow-[0_6px_24px_rgba(11,11,11,0.04)] overflow-hidden"
          >
            {/* Cover */}
            <div className="relative aspect-[16/9] bg-[var(--c-ink-deep)] overflow-hidden">
              {issue.coverUrl && (
                <img
                  src={issue.coverUrl}
                  alt={issue.title}
                  className="w-full h-full object-cover opacity-75 transition-transform duration-700 group-hover:scale-105"
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top, rgba(0,0,0,0.96) 0%, rgba(11,11,11,0.45) 55%, rgba(0,0,0,0.6) 100%)",
                }}
              />
              <div className="absolute top-4 inset-x-5 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-white/15 backdrop-blur-sm border border-white/25 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-light)]">
                    Issue {issue.issueNumber}
                  </span>
                  {idx === 0 && (
                    <span className="px-2.5 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                      {labels.latest}
                    </span>
                  )}
                </div>
                <span className="font-display text-3xl font-semibold text-[var(--c-brand)] leading-none">
                  {String(issue.issueNumber).padStart(2, "0")}
                </span>
              </div>
              <div className="absolute bottom-4 inset-x-5 text-white">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-light)]">
                  {issue.publishDate}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight mt-1">
                  {issue.title}
                </h2>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--c-accent2-deep)] mb-3.5">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  {issue.topicsCount} topics
                </span>
                <span className="opacity-40">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  {issue.pagesCount} pages
                </span>
              </div>
              <p className="text-sm text-[var(--c-muted)] leading-relaxed flex-1">
                {issue.summary}
              </p>
              <div className="mt-6 pt-4 border-t border-[var(--c-paper-alt)] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelected(issue)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {labels.readOnline}
                </button>
                <a
                  href={issue.pdfUrl || `/api/publications/united-times/${issue.issueNumber}`}
                  target={issue.pdfUrl ? "_blank" : undefined}
                  rel={issue.pdfUrl ? "noopener noreferrer" : undefined}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--c-ink)] text-white text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-[var(--c-brand)] transition-colors hover:text-[var(--c-on-brand)]"
                >
                  <Download className="w-3 h-3" />
                  PDF
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Issue Reader Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] bg-[var(--c-ink-deep)]/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="relative w-full max-w-2xl bg-[var(--c-surface)] border border-[var(--c-hairline)] shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="h-1 bg-gradient-to-r from-[var(--c-ink)] via-[var(--c-brand)] to-[var(--c-brand)]" />
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close"
              className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center bg-[var(--c-paper)] text-[var(--c-text)] hover:bg-[var(--c-ink)] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="p-8 sm:p-10">
              <div className="eyebrow-rule mb-3">
                United Times · Issue {selected.issueNumber}
              </div>
              <h2 className="font-display text-4xl font-semibold text-[var(--c-text)]">
                {selected.title}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--c-muted)]">
                <span>{selected.publishDate}</span>
                <span>·</span>
                <span>{selected.topicsCount} topics</span>
                <span>·</span>
                <span>{selected.pagesCount} pages</span>
              </div>
              <div className="w-14 h-px bg-[var(--c-brand)] my-6" />
              <p className="text-base text-[var(--c-muted)] leading-[1.85]">
                {selected.summary}
              </p>
              <div className="mt-8 p-6 bg-[var(--c-paper)] border border-[var(--c-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--c-text)]">
                    Digital Edition
                  </div>
                  <p className="text-xs text-[var(--c-muted)] mt-1">
                    Distributed free to members, researchers, and readers everywhere.
                  </p>
                </div>
                <a
                  href={selected.pdfUrl || `/api/publications/united-times/${selected.issueNumber}`}
                  target={selected.pdfUrl ? "_blank" : undefined}
                  rel={selected.pdfUrl ? "noopener noreferrer" : undefined}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.18em] hover:bg-[var(--c-brand)] transition-colors shrink-0 hover:text-[var(--c-on-brand)]"
                >
                  <Download className="w-4 h-4 text-[var(--c-brand)]" />
                  {labels.downloadPdf}
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
