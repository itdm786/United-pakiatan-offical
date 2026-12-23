"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";

export interface BookSlide {
  id: number;
  title: string;
  author: string;
  year: string;
  category: string;
  description: string;
  color: string;
  coverUrl: string;
}

/**
 * Books slider: four covers per row, auto-advancing, with the cover nearest the
 * centre lifting above the row ("pop up") while its neighbours sit back.
 */
export function BookSlider({ books }: { books: BookSlide[] }) {
  const [edge, setEdge] = useState({ start: true, end: true });
  const [center, setCenter] = useState(0);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    const position = Math.abs(track.scrollLeft);
    setEdge({ start: position <= 4, end: position >= max - 4 });

    // Which cover sits closest to the centre of the strip?
    const trackBox = track.getBoundingClientRect();
    const mid = trackBox.left + trackBox.width / 2;
    const cards = Array.from(track.querySelectorAll<HTMLElement>("[data-book-slide]"));
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    cards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const distance = Math.abs(rect.left + rect.width / 2 - mid);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    setCenter(best);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const frame = requestAnimationFrame(update);
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update, books.length]);

  const slide = useCallback(
    (direction: 1 | -1) => {
      const track = trackRef.current;
      if (!track) return;
      const rtl = document.documentElement.dir === "rtl";
      const card = track.querySelector<HTMLElement>("[data-book-slide]");
      track.scrollBy({
        left: direction * (rtl ? -1 : 1) * (card ? card.offsetWidth + 24 : track.clientWidth * 0.8),
        behavior: "smooth",
      });
    },
    []
  );

  // Auto-advance; pause whenever the visitor is interacting.
  useEffect(() => {
    if (paused || books.length < 2) return;
    const timer = setTimeout(() => {
      const track = trackRef.current;
      if (!track) return;
      const atEnd = Math.abs(track.scrollLeft) >= track.scrollWidth - track.clientWidth - 4;
      if (atEnd) {
        track.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        slide(1);
      }
    }, 4200);
    return () => clearTimeout(timer);
  }, [paused, books.length, center, slide]);

  return (
    <div
      data-testid="book-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative"
    >
      <div className="flex items-center justify-end gap-2 mb-5">
        <button
          type="button"
          aria-label="Previous books"
          disabled={edge.start}
          onClick={() => slide(-1)}
          className="rounded-full w-11 h-11 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)] hover:text-[var(--c-brand-paper)] disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft className="w-5 h-5 flip-rtl" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next books"
          disabled={edge.end}
          onClick={() => slide(1)}
          className="rounded-full w-11 h-11 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)] hover:text-[var(--c-brand-paper)] disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <ChevronRight className="w-5 h-5 flip-rtl" aria-hidden="true" />
        </button>
      </div>

      <div
        ref={trackRef}
        className="books-track flex gap-6 overflow-x-auto snap-x snap-mandatory pb-14 pt-4"
        data-testid="book-slider-track"
      >
        {books.map((book, index) => {
          const isCenter = index === center;
          return (
            <article
              key={book.id}
              data-book-slide
              data-center={isCenter ? "true" : "false"}
              className={`book-slide group snap-start shrink-0 basis-[86%] sm:basis-[47%] lg:basis-[23.5%] flex flex-col bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] transition-all duration-500 overflow-hidden ${
                isCenter ? "book-slide--center" : ""
              }`}
            >
              {/* Book jacket */}
              <div
                data-book-cover
                className="relative aspect-[3/4] overflow-hidden flex flex-col justify-between p-6 text-white"
                style={{ backgroundColor: book.color || "var(--c-ink)" }}
              >
                {book.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.coverUrl}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-luminosity transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(180deg, rgba(10,10,10,0.55) 0%, ${book.color || "#0B0B0B"}dd 62%, #0A0A0A 100%)`,
                  }}
                />
                <div className="absolute inset-y-0 left-3 w-px bg-white/20" />
                <div className="absolute inset-4 border border-white/25 pointer-events-none" />

                <div className="relative flex items-center justify-between pl-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/85">
                    {book.category}
                  </span>
                  <Download className="w-4 h-4 text-white/70" aria-hidden="true" />
                </div>

                <div className="relative pl-2 pr-1">
                  <div className="w-8 h-px bg-white/70 mb-4" />
                  <h3 className="font-display text-2xl font-semibold leading-tight text-white">
                    {book.title}
                  </h3>
                  <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-white/80">
                    {book.author} · {book.year}
                  </p>
                </div>
              </div>

              {/* Get a Copy — downloads the book PDF (uploaded file or generated sheet) */}
              <a
                href={`/api/publications/books/${book.id}`}
                download
                data-get-copy={book.id}
                className="get-copy-link mt-auto inline-flex items-center justify-center gap-2 px-4 py-3 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[11px] font-extrabold uppercase tracking-[0.18em] hover:bg-[var(--c-accent2-deep)] transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Get a Copy
              </a>
            </article>
          );
        })}
      </div>
    </div>
  );
}
