import type { Metadata } from "next";
import { getPageBySlug } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { FadeIn } from "@/components/FadeIn";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("hierarchy");
  return {
    title: page?.seoTitle || "United Pakistan Hierarchy — Party Structure",
    description: page?.seoDescription || "",
  };
}

export default async function HierarchyPage() {
  const page = await getPageBySlug("hierarchy");
  const c = (page?.content || {}) as {
    tiers?: Array<{ level: number; title: string; items: string[] }>;
  };

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Party Structure"}
        title={page?.heroTitle || "Party"}
        accent={page?.heroAccent || "Hierarchy"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      {/* The organisation, and only the organisation */}
      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="mb-10">
            <div className="eyebrow-rule mb-4">Party Structure</div>
            <h2 className="font-display text-4xl sm:text-5xl font-black uppercase text-[var(--c-text)]">
              Organisational{" "}
              <span className="text-[var(--c-brand-paper)]">Hierarchy</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base text-[var(--c-muted)] leading-relaxed">
              United Pakistan is built bottom-up — from neighbourhood units to district chapters,
              provincial councils, and the central general council. Every member has a vote.
            </p>
          </FadeIn>

          <div className="space-y-4">
            {(c.tiers || []).map((tier, idx) => (
              <FadeIn key={tier.title} delay={idx * 0.05}>
                <div className="relative bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6 hover:border-[var(--c-brand)] transition-colors">
                  <div className="flex items-center gap-4 sm:w-64 shrink-0">
                    <div
                      className={`w-12 h-12 flex items-center justify-center font-display text-2xl font-semibold shrink-0 ${
                        idx === 0
                          ? "bg-[var(--c-ink)] text-white"
                          : "bg-[var(--c-paper)] text-[var(--c-text)] border border-[var(--c-hairline)]"
                      }`}
                    >
                      {String(tier.level).padStart(2, "0")}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[var(--c-text)] leading-tight">
                      {tier.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2.5 flex-1">
                    {tier.items.map((body) => (
                      <span
                        key={body}
                        className="px-4 py-2 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-xs font-semibold text-[var(--c-text)] tracking-wide"
                      >
                        {body}
                      </span>
                    ))}
                  </div>
                </div>
                {idx < (c.tiers || []).length - 1 && (
                  <div className="flex justify-center">
                    <div className="w-px h-5 bg-[var(--c-brand)]/70" />
                  </div>
                )}
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
