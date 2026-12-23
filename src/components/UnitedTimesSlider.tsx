"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, FileText, Layers, User } from "lucide-react";

export interface IssueSlide {
  id: number;
  issueNumber: number;
  title: string;
  author: string;
  publishDate: string;
  topicsCount: number;
  pagesCount: number;
  summary: string;
  coverUrl: string;
  pdfUrl: string;
}

/**
 * United Times slider: one full-width issue per slide, auto-advancing, carrying
 * the complete issue detail — title, writer, topics, pages and the summary.
 */
export function UnitedTimesSlider({ issues, ctaHref }: { issues: IssueSlide[]; ctaHref?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = issues.length;
  const trackRef = useRef<HTMLDivElement>(null);

  const goTo = useCallback(
    (next: number) => {
      const track = trackRef.current;
      if (!track || total < 1) return;
      const safe = ((next % total) + total) % total;
      track.scrollTo({
        left: safe * track.clientWidth,
        behavior: "smooth",
      });
      setIndex(safe);
    },
    [total]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const next = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
      setIndex(Math.min(Math.max(next, 0), total - 1));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, [total]);

  useEffect(() => {
    if (paused || total < 2) return;
    const timer = setTimeout(() => goTo(index + 1), 5200);
    return () => clearTimeout(timer);
  }, [paused, total, index, goTo]);

  if (total === 0) return null;

  return (
    <div
      data-testid="united-times-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        ref={trackRef}
        className="issues-track flex gap-0 overflow-x-auto snap-x snap-mandatory"
        data-testid="united-times-track"
      >
        {issues.map((issue) => (
          <article
            key={issue.id}
            data-issue-slide
            className="group snap-start shrink-0 w-full grid lg:grid-cols-12 bg-[var(--c-surface)] border border-[var(--c-hairline)] overflow-hidden"
          >
            {/* Cover — same vertical 3:4 jacket size as the books row */}
            <div className="lg:col-span-4 p-6 sm:p-8 lg:pe-2 flex items-center justify-center">
              <div
                className="relative w-full max-w-[300px] aspect-[3/4] overflow-hidden border border-[var(--c-hairline)] shadow-[0_18px_40px_rgba(0,0,0,0.28)]"
                data-issue-cover
              >
                {issue.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={issue.coverUrl}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to top, color-mix(in srgb, var(--c-ink-deep) 82%, transparent) 0%, color-mix(in srgb, var(--c-ink-deep) 10%, transparent) 55%, transparent 100%)",
                  }}
                />
                <div className="absolute top-4 left-4 inline-flex items-baseline gap-2 px-3.5 py-2 bg-[var(--c-brand)] text-[var(--c-on-brand)]">
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em]">Issue</span>
                  <span className="font-display text-xl font-semibold leading-none">
                    {issue.issueNumber}
                  </span>
                </div>
                <div className="absolute bottom-4 inset-x-4 font-display text-2xl font-black uppercase leading-tight text-white drop-shadow">
                  {issue.title}
                </div>
              </div>
            </div>

            {/* Full issue detail */}
            <div className="lg:col-span-8 p-7 sm:p-10 lg:ps-4 lg:p-12 flex flex-col">
              <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--c-brand-paper)]">
                United Times
              </div>

              <h3 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-black uppercase leading-[1.06] text-[var(--c-text)]">
                {issue.title}
              </h3>

              {/* Who wrote it */}
              {issue.author && (
                <div className="mt-4 flex items-center gap-2.5">
                  <User className="w-4 h-4 text-[var(--c-brand)]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[var(--c-text)]">{issue.author}</span>
                  <span className="text-xs text-[var(--c-muted)]">· {issue.publishDate}</span>
                </div>
              )}

              {/* How many topics + pages */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)]">
                <span className="inline-flex items-center gap-1.5 text-[var(--c-brand-paper)]">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  {issue.topicsCount} topics
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  {issue.pagesCount} pages
                </span>
                {!issue.author && <span>{issue.publishDate}</span>}
              </div>

              {/* The detail */}
              <p className="mt-5 text-sm sm:text-base text-[var(--c-muted)] leading-[1.85] max-w-2xl">
                {issue.summary}
              </p>

              <div className="mt-7 pt-6 border-t border-[var(--c-hairline)] flex flex-wrap items-center gap-3">
                {ctaHref && (
                  <a
                    href={ctaHref}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.18em] hover:bg-[var(--c-accent2-deep)] transition-colors"
                  >
                    Read this issue
                  </a>
                )}
                {(issue.pdfUrl || true) && (
                  <a
                    href={issue.pdfUrl || `/api/publications/united-times/${issue.issueNumber}`}
                    target={issue.pdfUrl ? "_blank" : undefined}
                    rel={issue.pdfUrl ? "noopener noreferrer" : undefined}
                    className="inline-flex items-center gap-2 px-5 py-3 border border-[var(--c-hairline-strong)] text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-text)] hover:border-[var(--c-brand)] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[var(--c-brand)]" aria-hidden="true" />
                    PDF
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Slider controls */}
      {total > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {issues.map((issue, i) => (
              <button
                key={issue.id}
                type="button"
                aria-label={`Go to issue ${issue.issueNumber}`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => goTo(i)}
                data-testid="issue-dot"
                className={`h-1.5 rounded-full transition-all ${
                  i === index
                    ? "w-10 bg-[var(--c-brand)]"
                    : "w-4 bg-[var(--c-hairline-strong)] hover:bg-[var(--c-muted)]"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous issue"
              onClick={() => goTo(index - 1)}
              className="rounded-full w-11 h-11 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)] hover:text-[var(--c-brand-paper)] transition-colors"
            >
              <ChevronLeft className="w-5 h-5 flip-rtl" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next issue"
              onClick={() => goTo(index + 1)}
              className="rounded-full w-11 h-11 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)] hover:text-[var(--c-brand-paper)] transition-colors"
            >
              <ChevronRight className="w-5 h-5 flip-rtl" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
