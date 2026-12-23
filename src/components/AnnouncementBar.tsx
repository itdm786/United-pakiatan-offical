import { Megaphone } from "lucide-react";

export interface AnnouncementItem {
  id: number;
  value: string;
  label: string;
}

/** A thin "patti" above the footer with a continuous announcements-style ticker. */
export function AnnouncementBar({ items }: { items: AnnouncementItem[] }) {
  if (items.length === 0) return null;
  // Duplicate the real CMS statistics so the marquee loops seamlessly.
  const loop = [...items, ...items];

  return (
    <div
      className="announcement-bar mx-4 sm:mx-7 mt-9 mb-3 rounded-[20px] overflow-hidden border border-[var(--c-brand)]/40 bg-[var(--c-ink-deep)] text-white"
      role="region"
      aria-label="Announcements"
      data-testid="announcement-bar"
    >
      <div className="flex items-stretch">
        <div className="shrink-0 flex items-center gap-2 px-4 sm:px-5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.18em]">
          <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Announcements</span>
        </div>
        <div className="announcement-window relative flex-1 overflow-hidden py-3">
          <div className="announcement-track" data-testid="announcement-track">
            {loop.map((item, index) => (
              <span
                key={`${item.id}-${index}`}
                className="inline-flex items-baseline gap-2 whitespace-nowrap text-xs sm:text-sm"
                data-testid="announcement-item"
              >
                <span className="font-display text-lg sm:text-xl font-black uppercase text-[var(--c-brand-ink)]">
                  {item.value}
                </span>
                <span className="font-bold uppercase tracking-[0.16em] text-white/85">
                  {item.label}
                </span>
                <span className="ms-6 text-[var(--c-brand-ink)]" aria-hidden="true">◆</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
