"use client";

import { useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, MapPin, Users, X } from "lucide-react";

export interface EventRecord {
  id: number;
  type: string;
  title: string;
  eventDate: string;
  location: string;
  attendance: string;
  description: string;
  imageUrl: string;
}

export function GalleryClient({
  events,
  types,
}: {
  events: EventRecord[];
  types: string[];
}) {
  const [activeType, setActiveType] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const typeList = types.length ? types : ["All", "Rally", "Convention", "March", "Conference", "Summit"];
  const filtered = activeType === "All" ? events : events.filter((e) => e.type === activeType);
  const current = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <>
      {/* Type Filter */}
      <div className="flex flex-wrap gap-2 mb-10">
        {typeList.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setActiveType(t);
              setLightboxIndex(null);
            }}
            className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] border transition-colors ${
              activeType === t
                ? "bg-[var(--c-ink)] text-white border-[var(--c-text)]"
                : "bg-[var(--c-surface)] text-[var(--c-muted)] border-[var(--c-hairline)] hover:border-[var(--c-brand)] hover:text-[var(--c-text)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Photo Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((ev, idx) => (
          <button
            key={ev.id}
            type="button"
            onClick={() => setLightboxIndex(idx)}
            className="group text-left bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] overflow-hidden transition-all duration-300 shadow-[0_6px_24px_rgba(11,11,11,0.04)] flex flex-col"
          >
            <div className="relative aspect-[4/3] w-full bg-[var(--c-ink)] overflow-hidden">
              <img
                src={ev.imageUrl || "/images/event-lahore.jpg"}
                alt={ev.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--c-ink-deep)]/60 via-transparent to-transparent" />
              <span className="absolute top-4 left-4 px-3 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.18em]">
                {ev.type}
              </span>
            </div>
            <div className="p-6 flex flex-col flex-1 w-full">
              <h2 className="font-display text-2xl font-semibold text-[var(--c-text)] group-hover:text-[var(--c-brand)] leading-snug">
                {ev.title}
              </h2>
              <p className="mt-2 text-sm text-[var(--c-muted)] leading-relaxed flex-1">
                {ev.description}
              </p>
              <div className="mt-5 pt-4 border-t border-[var(--c-paper-alt)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--c-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                  {ev.eventDate}
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--c-brand)]">
                  <Users className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                  {ev.attendance}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {current && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[100] bg-[var(--c-ink-deep)]/92 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
        >
          <div className="relative w-full max-w-4xl bg-[var(--c-surface)] border border-[var(--c-brand)]/40 overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close"
              className="absolute top-4 right-4 z-20 w-10 h-10 bg-[var(--c-ink-deep)]/80 text-white hover:bg-[var(--c-ink)] flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative aspect-[16/10] bg-[var(--c-ink-deep)]">
              <img
                src={current.imageUrl || "/images/event-lahore.jpg"}
                alt={current.title}
                className="w-full h-full object-cover"
              />
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length)
                    }
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[var(--c-ink-deep)]/80 text-white hover:bg-[var(--c-brand)] flex items-center justify-center transition-colors hover:text-[var(--c-on-brand)]"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % filtered.length)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[var(--c-ink-deep)]/80 text-white hover:bg-[var(--c-brand)] flex items-center justify-center transition-colors hover:text-[var(--c-on-brand)]"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-7 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <span className="px-3 py-1 bg-[var(--c-ink)] text-[var(--c-accent2-light)] text-[10px] font-bold uppercase tracking-[0.2em]">
                  {current.type}
                </span>
                <span className="text-xs font-semibold text-[var(--c-accent2-deep)]">
                  {lightboxIndex + 1} / {filtered.length}
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--c-text)]">
                {current.title}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--c-muted)] leading-relaxed">
                {current.description}
              </p>
              <div className="mt-6 pt-4 border-t border-[var(--c-paper-alt)] flex flex-wrap gap-6 text-xs text-[var(--c-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[var(--c-brand)]" />
                  {current.eventDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[var(--c-brand)]" />
                  {current.location}
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--c-brand)]">
                  <Users className="w-4 h-4 text-[var(--c-brand)]" />
                  {current.attendance}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
