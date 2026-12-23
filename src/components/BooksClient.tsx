"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Download, Star, X } from "lucide-react";

export interface BookRecord {
  id: number;
  title: string;
  author: string;
  year: string;
  category: string;
  description: string;
  excerpt: string;
  color: string;
  coverUrl: string;
  isFeatured: boolean;
}

export function BooksClient({
  books,
  labels,
}: {
  books: BookRecord[];
  labels: { featured: string; readMore: string; buyNow: string };
}) {
  const [selected, setSelected] = useState<BookRecord | null>(null);
  const categories = ["All", ...Array.from(new Set(books.map((b) => b.category)))];
  const [activeCat, setActiveCat] = useState("All");

  const filtered =
    activeCat === "All" ? books : books.filter((b) => b.category === activeCat);

  return (
    <>
      {/* Category Filter */}
      <div className="flex flex-wrap gap-2 mb-10">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCat(cat)}
            className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] border transition-colors ${
              activeCat === cat
                ? "bg-[var(--c-ink)] text-white border-[var(--c-text)]"
                : "bg-[var(--c-surface)] text-[var(--c-muted)] border-[var(--c-hairline)] hover:border-[var(--c-brand)] hover:text-[var(--c-text)]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Books Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((book) => (
          <article
            key={book.id}
            className="group flex flex-col bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] transition-all duration-300 shadow-[0_6px_24px_rgba(11,11,11,0.04)] overflow-hidden"
          >
            {/* Cover — vertical book jacket (3:4) */}
            <div
              data-book-cover
              className="relative aspect-[3/4] p-6 sm:p-7 flex flex-col justify-between text-white overflow-hidden"
              style={{ backgroundColor: book.color || "#0B0B0B" }}
            >
              {book.coverUrl && (
                <img
                  src={book.coverUrl}
                  alt={book.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-luminosity transition-transform duration-700 group-hover:scale-105"
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, color-mix(in srgb, var(--c-ink-deep) 50%, transparent) 0%, ${book.color || "#0B0B0B"}dd 65%, #000000 100%)`,
                }}
              />
              <div className="absolute inset-3.5 border border-[var(--c-brand)]/35 pointer-events-none" />

              <div className="relative flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 bg-white/15 backdrop-blur-sm border border-white/25 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-light)]">
                  {book.category}
                </span>
                {book.isFeatured && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                    <Star className="w-3 h-3 fill-current" />
                    {labels.featured}
                  </span>
                )}
              </div>

              <div className="relative">
                <h2 className="font-display text-2xl sm:text-[1.7rem] font-semibold leading-[1.08] text-white">
                  {book.title}
                </h2>
                <p className="mt-1.5 text-[11px] uppercase tracking-[0.18em] text-white/85">
                  {book.author}
                </p>
              </div>
            </div>

            {/* Body */}
            <div className="p-7 flex flex-col flex-1">
              <p className="text-sm text-[var(--c-muted)] leading-relaxed flex-1">
                {book.description}
              </p>
              <div className="mt-6 pt-4 border-t border-[var(--c-paper-alt)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-accent2-deep)]">
                  {book.year}
                </span>
                <div className="flex items-center gap-4">
                  <a
                    href={`/api/publications/books/${book.id}`}
                    download
                    data-get-copy={book.id}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--c-brand-paper)] hover:text-[var(--c-text)] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Get a Copy
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelected(book)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors"
                  >
                    {labels.readMore}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Excerpt Modal */}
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
              <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)] mb-3">
                <BookOpen className="w-4 h-4 text-[var(--c-brand)]" />
                <span>{selected.category}</span>
                <span>·</span>
                <span>{selected.year}</span>
              </div>
              <h2 className="font-display text-4xl font-semibold text-[var(--c-text)] leading-tight">
                {selected.title}
              </h2>
              <p className="mt-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-muted)]">
                By {selected.author}
              </p>
              <div className="w-14 h-px bg-[var(--c-brand)] my-6" />
              <div className="space-y-4 text-base text-[var(--c-muted)] leading-[1.85]">
                {(selected.excerpt || selected.description)
                  .split("\n\n")
                  .map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
              </div>
              <div className="mt-8 pt-6 border-t border-[var(--c-paper-alt)] flex flex-wrap gap-3">
                <Link
                  href={`/contact?subject=${encodeURIComponent(`Book Request: ${selected.title}`)}`}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.18em] hover:bg-[var(--c-brand)] transition-colors hover:text-[var(--c-on-brand)]"
                >
                  {labels.buyNow}
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-6 py-3 border border-[var(--c-hairline)] text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-muted)] hover:text-[var(--c-text)] transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
