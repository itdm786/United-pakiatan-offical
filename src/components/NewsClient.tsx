"use client";

import { useState } from "react";
import { Heart, MessageCircle, Repeat2 } from "lucide-react";
import { SocialIcon } from "./SocialIcon";

export interface NewsRecord {
  id: number;
  platform: string;
  authorName: string;
  handle: string;
  relativeTime: string;
  category: string;
  content: string;
  likes: string;
  shares: string;
  comments: string;
  imageUrl: string;
}

function renderContent(text: string) {
  return text.split(/(#[A-Za-z0-9_]+)/g).map((part, i) =>
    part.startsWith("#") ? (
      <span key={i} className="text-[var(--c-brand)] font-semibold">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function NewsClient({
  items,
  categories,
}: {
  items: NewsRecord[];
  categories: string[];
}) {
  const [active, setActive] = useState("All");
  const catList = categories.length ? categories : ["All", ...Array.from(new Set(items.map((i) => i.category)))];
  const filtered = active === "All" ? items : items.filter((i) => i.category === active);

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-10">
        {catList.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActive(cat)}
            className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] border transition-colors ${
              active === cat
                ? "bg-[var(--c-ink)] text-white border-[var(--c-text)]"
                : "bg-[var(--c-surface)] text-[var(--c-muted)] border-[var(--c-hairline)] hover:border-[var(--c-brand)] hover:text-[var(--c-text)]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 bg-[var(--c-surface)] border border-[var(--c-hairline)] text-center text-sm text-[var(--c-muted)]">
          No updates available in this category.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] p-7 sm:p-8 transition-colors shadow-[0_4px_20px_rgba(11,11,11,0.03)]"
            >
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-[var(--c-ink)] text-[var(--c-accent2-light)] font-display font-bold text-sm flex items-center justify-center border border-[var(--c-brand)]/40 shrink-0">
                    UP
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[var(--c-text)] leading-tight">
                      {item.authorName}
                    </div>
                    {item.handle && item.handle !== item.authorName && (
                      <div className="text-xs text-[var(--c-muted)] mt-0.5">{item.handle}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="px-2.5 py-0.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--c-accent2-deep)]">
                    {item.category}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--c-muted)]">
                    {item.relativeTime}
                  </span>
                  <SocialIcon platform={item.platform} className="w-4 h-4 text-[var(--c-text)]/70" />
                </div>
              </div>

              {item.imageUrl && (
                <div className="mb-5 aspect-[16/9] overflow-hidden border border-[var(--c-hairline)]">
                  <img
                    src={item.imageUrl}
                    alt={item.category}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <p className="text-sm sm:text-[15px] text-[var(--c-text)]/90 leading-[1.78] flex-1">
                {renderContent(item.content)}
              </p>

              <div className="mt-6 pt-4 border-t border-[var(--c-paper-alt)] flex items-center gap-6 text-xs text-[var(--c-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                  {item.likes}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Repeat2 className="w-3.5 h-3.5 text-[var(--c-text)]" />
                  {item.shares}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-[var(--c-muted)]" />
                  {item.comments}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
