"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Clock, Play, X } from "lucide-react";

export interface ColumnRecord {
  id: number;
  slug: string;
  title: string;
  author: string;
  publishedDate: string;
  readingTime: string;
  category: string;
  excerpt: string;
  body: string;
  imageUrl: string;
}

interface ColumnsClientProps {
  columns: ColumnRecord[];
  initialSlug?: string;
  readArticleLabel: string;
}

const TOP_SLIDES = 5;
const MAX_TOTAL = 20;
const ROTATE_MS = 4800;

export function ColumnsClient({ columns, initialSlug, readArticleLabel }: ColumnsClientProps) {
  // Catalogue capped at 20 columns: the latest 5 rotate on top and the full
  // catalogue (up to 20) is browsed in the slide strip below.
  const all = useMemo(() => columns.slice(0, MAX_TOTAL), [columns]);
  const slides = useMemo(() => all.slice(0, TOP_SLIDES), [all]);

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [activeCat, setActiveCat] = useState("All");
  const [selected, setSelected] = useState<ColumnRecord | null>(() =>
    initialSlug ? all.find((c) => c.slug === initialSlug) ?? null : null
  );
  const [slideEdge, setSlideEdge] = useState({ start: true, end: true });
  const trackRef = useRef<HTMLDivElement>(null);

  const step = useCallback(
    (direction: number) => {
      if (slides.length < 2) return;
      setActive((index) => (index + direction + slides.length) % slides.length);
    },
    [slides.length]
  );

  useEffect(() => {
    if (paused || slides.length < 2 || selected) return;
    const timer = setTimeout(() => step(1), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [active, paused, selected, step, slides.length]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  const categories = ["All", ...Array.from(new Set(all.map((c) => c.category)))];
  const filtered = activeCat === "All" ? all : all.filter((c) => c.category === activeCat);
  const current = slides[active];

  const updateEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    const position = Math.abs(track.scrollLeft);
    setSlideEdge({ start: position <= 4, end: position >= max - 4 });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const frame = requestAnimationFrame(updateEdges);
    track.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [updateEdges, filtered.length]);

  const slide = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const rtl = document.documentElement.dir === "rtl";
    const card = track.querySelector<HTMLElement>("[data-slide-item]");
    track.scrollBy({
      left: direction * (rtl ? -1 : 1) * (card ? card.offsetWidth + 28 : track.clientWidth * 0.8),
      behavior: "smooth",
    });
  };

  return (
    <div data-testid="columns-hub">
      {/* Top: stacked rotating slides, no numbering — only dots */}
      {slides.length > 0 && (
        <section
          className="stacked-slides mb-16"
          aria-roledescription="carousel"
          aria-label="Latest columns"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          data-testid="stacked-slides"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <span className="eyebrow-rule">Latest</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => step(-1)}
                className="rounded-full w-10 h-10 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)]"
              >
                <ChevronLeft className="w-5 h-5 flip-rtl" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => step(1)}
                className="rounded-full w-10 h-10 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)]"
              >
                <ChevronRight className="w-5 h-5 flip-rtl" />
              </button>
            </div>
          </div>

          <div className="relative grid lg:grid-cols-12 gap-7 items-center" data-testid="slide-deck">
            <div className="lg:col-span-7 relative h-[300px] sm:h-[380px]" data-testid="slide-stack">
              {slides.map((slideItem, index) => {
                const offset = (index - active + slides.length) % slides.length;
                const isCurrent = offset === 0;
                return (
                  <button
                    key={slideItem.id}
                    type="button"
                    aria-hidden={!isCurrent}
                    tabIndex={isCurrent ? 0 : -1}
                    onClick={() => (isCurrent ? setSelected(slideItem) : setActive(index))}
                    className={`slide-card absolute inset-x-0 top-0 h-[270px] sm:h-[340px] text-left overflow-hidden bg-[var(--c-ink-deep)] border border-[var(--c-hairline)] group ${
                      isCurrent ? "slide-card--active" : ""
                    }`}
                    style={{
                      zIndex: slides.length - offset,
                      transform: isCurrent
                        ? "translateY(0) scale(1)"
                        : `translateY(${Math.min(offset, 3) * 10}px) scale(${1 - Math.min(offset, 3) * 0.035})`,
                      opacity: offset > 3 ? 0 : 1,
                    }}
                    data-testid="slide-card"
                    data-active={isCurrent ? "true" : "false"}
                  >
                    {slideItem.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={slideItem.imageUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-70" />
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-[var(--c-ink-deep)] via-[var(--c-ink-deep)]/55 to-transparent" />
                    <span className="absolute top-4 left-4 px-2.5 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                      {slideItem.category}
                    </span>
                    <span className="absolute bottom-5 inset-x-5 text-white">
                      <span className="block font-display text-2xl sm:text-4xl font-black uppercase leading-tight">
                        {slideItem.title}
                      </span>
                      <span className="block text-xs text-white/75 mt-2">
                        {slideItem.author} · {slideItem.readingTime}
                      </span>
                    </span>
                    {isCurrent && (
                      <span className="absolute top-4 right-4 w-11 h-11 rounded-full bg-[var(--c-brand)] text-[var(--c-on-brand)] flex items-center justify-center">
                        <Play className="w-4 h-4 ml-0.5 fill-current" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)]">
                Now showing
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-black uppercase text-[var(--c-text)] mt-3 leading-tight slide-title" key={current?.id}>
                {current?.title}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--c-muted)] leading-relaxed line-clamp-4">
                {current?.excerpt}
              </p>
              <div className="mt-5 flex items-center gap-2" data-testid="slide-dots">
                {slides.map((slideItem, index) => (
                  <button
                    key={slideItem.id}
                    type="button"
                    aria-label={`Slide ${index + 1}`}
                    aria-current={index === active ? "true" : undefined}
                    onClick={() => setActive(index)}
                    className={`h-1.5 rounded-full transition-all ${
                      index === active ? "w-10 bg-[var(--c-brand)]" : "w-4 bg-[var(--c-hairline-strong)]"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => current && setSelected(current)}
                className="mt-6 inline-flex items-center gap-2 px-5 py-3 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.18em] hover:bg-[var(--c-accent2-deep)]"
              >
                {readArticleLabel}
                <ArrowRight className="w-4 h-4 flip-rtl" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Below: remaining columns in one continuous slide, no numbered pages */}
      <section data-testid="columns-list">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="eyebrow-rule">All Columns</div>
            <p className="text-xs text-[var(--c-muted)] mt-2" data-testid="columns-count">
              Showing {filtered.length} {filtered.length === 1 ? "column" : "columns"} · up to {MAX_TOTAL} supported
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-2 me-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] border transition-colors ${
                    activeCat === cat
                      ? "bg-[var(--c-ink)] text-white border-[var(--c-text)]"
                      : "bg-[var(--c-surface)] text-[var(--c-muted)] border-[var(--c-hairline)] hover:border-[var(--c-brand)]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="Previous columns"
              disabled={slideEdge.start}
              onClick={() => slide(-1)}
              className="rounded-full w-10 h-10 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)] disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-5 h-5 flip-rtl" />
            </button>
            <button
              type="button"
              aria-label="Next columns"
              disabled={slideEdge.end}
              onClick={() => slide(1)}
              className="rounded-full w-10 h-10 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)] disabled:opacity-35 disabled:pointer-events-none"
            >
              <ChevronRight className="w-5 h-5 flip-rtl" />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className="columns-track flex gap-7 overflow-x-auto snap-x snap-mandatory pb-5"
          data-testid="columns-slider"
        >
          {filtered.map((col) => (
            <article
              key={col.id}
              data-slide-item
              onClick={() => setSelected(col)}
              className="group cursor-pointer snap-start shrink-0 basis-[86%] sm:basis-[47%] lg:basis-[31.8%] flex flex-col bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] transition-all duration-300 overflow-hidden"
              data-testid="column-slide"
            >
              <div className="aspect-[16/10] bg-[var(--c-ink)] overflow-hidden relative">
                {col.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={col.imageUrl} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                )}
                <span className="absolute top-4 left-4 px-3 py-1 bg-[var(--c-ink)]/90 text-[var(--c-on-ink)] text-[10px] font-bold uppercase tracking-[0.2em] border border-[var(--c-brand)]/40">
                  {col.category}
                </span>
              </div>
              <div className="p-7 flex flex-col flex-1">
                <div className="flex items-center gap-2 text-[11px] text-[var(--c-accent2-deep)] font-semibold uppercase tracking-wider mb-2.5">
                  <span>{col.publishedDate}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{col.readingTime}</span>
                </div>
                <h3 className="font-display text-2xl font-black uppercase text-[var(--c-text)] group-hover:text-[var(--c-brand-paper)] leading-snug transition-colors">
                  {col.title}
                </h3>
                <p className="mt-3 text-sm text-[var(--c-muted)] leading-relaxed flex-1">{col.excerpt}</p>
                <div className="mt-6 pt-4 border-t border-[var(--c-hairline)] flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--c-text)]">{col.author}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-brand-paper)]">
                    {readArticleLabel}<ArrowRight className="w-3.5 h-3.5 flip-rtl" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Article reader */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}
        >
          <div className="relative w-full max-w-3xl bg-[var(--c-surface)] border border-[var(--c-hairline)] shadow-2xl max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close"
              className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center bg-[var(--c-ink)] text-[var(--c-on-ink)] hover:bg-[var(--c-brand)] hover:text-[var(--c-on-brand)] transition-colors z-20"
            >
              <X className="w-4 h-4" />
            </button>
            {selected.imageUrl && (
              <div className="aspect-[21/9] bg-[var(--c-ink)] overflow-hidden relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selected.imageUrl} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--c-ink-deep)]/70 to-transparent" />
              </div>
            )}
            <div className="p-8 sm:p-12">
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--c-brand-paper)] mb-3">
                <span>{selected.category}</span><span>·</span><span>{selected.readingTime}</span>
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-black uppercase text-[var(--c-text)] leading-[1.1]">{selected.title}</h2>
              <div className="mt-5 pb-6 border-b border-[var(--c-hairline)] flex items-center gap-3 text-xs text-[var(--c-muted)]">
                <span className="font-bold text-[var(--c-text)]">{selected.author}</span><span>·</span><span>{selected.publishedDate}</span>
              </div>
              <div className="mt-8 space-y-5 text-base sm:text-[17px] text-[var(--c-text)]/85 leading-[1.88]">
                {selected.body.split("\n\n").map((para, i) => (
                  <p key={i} className={i === 0 ? "editorial-dropcap" : ""}>{para}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
