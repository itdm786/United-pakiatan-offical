import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, MapPin, Users } from "lucide-react";
import { getPageBySlug, getPublishedEvents, getPublishedNews } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { NewsClient } from "@/components/NewsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("news");
  return {
    title: page?.seoTitle || "United Pakistan News",
    description: page?.seoDescription || "",
  };
}

export default async function NewsPage() {
  const [page, news, evs] = await Promise.all([
    getPageBySlug("news"),
    getPublishedNews(),
    getPublishedEvents(),
  ]);
  const c = (page?.content || {}) as {
    socialTag?: string;
    socialHeading?: string;
    socialAccent?: string;
    eventsTag?: string;
    eventsHeading?: string;
    eventsAccent?: string;
    categories?: string[];
  };

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Stay Updated"}
        title={page?.heroTitle || "Latest"}
        accent={page?.heroAccent || "News"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      {/* Social Media Live Feed */}
      <section className="py-16 sm:py-24 bg-[var(--c-paper)] border-b border-[var(--c-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <div className="eyebrow-rule mb-3">{c.socialTag || "Social Media"}</div>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--c-text)]">
              {c.socialHeading || "Live"}{" "}
              <span className="italic text-[var(--c-accent2-deep)] font-normal">
                {c.socialAccent || "Feed"}
              </span>
            </h2>
          </div>
          <NewsClient items={news} categories={c.categories || []} />
        </div>
      </section>

      {/* Recent Events */}
      <section className="py-16 sm:py-24 bg-[var(--c-surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <div className="eyebrow-rule mb-3">{c.eventsTag || "On the Ground"}</div>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--c-text)]">
                {c.eventsHeading || "Recent"}{" "}
                <span className="italic text-[var(--c-accent2-deep)] font-normal">
                  {c.eventsAccent || "Events"}
                </span>
              </h2>
            </div>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] pb-1 border-b border-[var(--c-brand)]"
            >
              Full Gallery
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {evs.slice(0, 6).map((ev) => (
              <article
                key={ev.id}
                className="bg-[var(--c-paper)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] overflow-hidden transition-colors"
              >
                <div className="aspect-[16/10] bg-[var(--c-ink)] overflow-hidden relative">
                  {ev.imageUrl && (
                    <img
                      src={ev.imageUrl}
                      alt={ev.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                    {ev.type}
                  </span>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-2xl font-semibold text-[var(--c-text)] leading-snug">
                    {ev.title}
                  </h3>
                  <div className="mt-3 space-y-1.5 text-xs text-[var(--c-muted)]">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                      <span>{ev.eventDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                      <span>{ev.location}</span>
                    </div>
                    <div className="flex items-center gap-2 font-semibold text-[var(--c-brand)]">
                      <Users className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                      <span>{ev.attendance}</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
