import type { Metadata } from "next";
import { getPageBySlug, getPublishedHistory } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { FadeIn } from "@/components/FadeIn";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("history");
  return {
    title: page?.seoTitle || "United Pakistan Party History",
    description: page?.seoDescription || "",
  };
}

export default async function HistoryPage() {
  const [page, milestones] = await Promise.all([
    getPageBySlug("history"),
    getPublishedHistory(),
  ]);

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Our Story"}
        title={page?.heroTitle || "Party"}
        accent={page?.heroAccent || "History"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      <section className="py-20 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative">
            {/* Vertical gold timeline spine on desktop */}
            <div className="hidden md:block absolute left-40 top-2 bottom-2 w-px bg-[var(--c-brand)]/50" />

            <div className="space-y-10 sm:space-y-12">
              {milestones.map((item, idx) => (
                <FadeIn key={item.id} delay={idx * 0.05}>
                  <div className="grid md:grid-cols-[10rem_1fr] gap-5 md:gap-12 relative">
                    {/* Year Column */}
                    <div className="md:text-right md:pr-8 pt-1 relative">
                      <span className="hidden md:block absolute -right-[5px] top-3 w-2.5 h-2.5 bg-[var(--c-brand)] ring-4 ring-[var(--c-paper)]" />
                      <div className="font-display text-3xl sm:text-4xl font-semibold text-[var(--c-text)] leading-none">
                        {item.year}
                      </div>
                      {item.period && (
                        <div className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)]">
                          {item.period}
                        </div>
                      )}
                    </div>

                    {/* Narrative Card */}
                    <article className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-7 sm:p-9 shadow-[0_4px_20px_rgba(11,11,11,0.03)]">
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--c-text)] leading-snug">
                        {item.title}
                      </h2>
                      <p className="mt-4 text-sm sm:text-base text-[var(--c-muted)] leading-[1.82]">
                        {item.detail}
                      </p>

                      {item.figureName && (
                        <div className="mt-6 pt-6 border-t border-[var(--c-paper-alt)] bg-[var(--c-paper)]/80 -mx-7 sm:-mx-9 -mb-7 sm:-mb-9 px-7 sm:px-9 py-6">
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--c-text)]">
                              {item.figureName}
                            </span>
                            {item.figureRole && (
                              <span className="text-xs italic font-display text-base text-[var(--c-accent2-deep)]">
                                — {item.figureRole}
                              </span>
                            )}
                          </div>
                          {item.figureDetail && (
                            <p className="mt-2 text-sm text-[var(--c-muted)] leading-relaxed">
                              {item.figureDetail}
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  </div>
                </FadeIn>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
