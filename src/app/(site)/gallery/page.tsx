import type { Metadata } from "next";
import { getPageBySlug, getPublishedEvents, getPublishedStats } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { GalleryClient } from "@/components/GalleryClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("gallery");
  return {
    title: page?.seoTitle || "United Pakistan Events Gallery",
    description: page?.seoDescription || "",
  };
}

export default async function GalleryPage() {
  const [page, events, stats] = await Promise.all([
    getPageBySlug("gallery"),
    getPublishedEvents(),
    getPublishedStats("gallery"),
  ]);
  const c = (page?.content || {}) as { types?: string[] };

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "The Movement in Pictures"}
        title={page?.heroTitle || "Events"}
        accent={page?.heroAccent || "Gallery"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Stats Bar */}
          {stats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 bg-[var(--c-surface)] border border-[var(--c-hairline)] divide-y sm:divide-y-0 divide-x divide-[var(--c-hairline)] mb-12 shadow-[0_6px_24px_rgba(11,11,11,0.03)]">
              {stats.map((st, idx) => (
                <div key={st.id} className="p-6 text-center">
                  <div
                    className={`font-display text-3xl sm:text-4xl font-semibold ${
                      idx === 0 ? "text-[var(--c-brand)]" : "text-[var(--c-text)]"
                    }`}
                  >
                    {st.value}
                  </div>
                  <div className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)]">
                    {st.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          <GalleryClient events={events} types={c.types || []} />
        </div>
      </section>
    </>
  );
}
