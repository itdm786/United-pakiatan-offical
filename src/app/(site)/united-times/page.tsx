import type { Metadata } from "next";
import { getPageBySlug, getPublishedIssues } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { UnitedTimesClient } from "@/components/UnitedTimesClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("united-times");
  return {
    title: page?.seoTitle || "United Times — United Pakistan Quarterly Journal",
    description: page?.seoDescription || "",
  };
}

export default async function UnitedTimesPage({
  searchParams,
}: {
  searchParams: Promise<{ issue?: string }>;
}) {
  const [page, issues, sp] = await Promise.all([
    getPageBySlug("united-times"),
    getPublishedIssues(),
    searchParams,
  ]);
  const c = (page?.content || {}) as Record<string, string>;
  const initialIssue = sp.issue ? Number(sp.issue) : undefined;

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "The Quarterly Journal"}
        title={page?.heroTitle || "United"}
        accent={page?.heroAccent || "Times"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      {/* Archive Summary Banner */}
      <section className="bg-[var(--c-surface)] border-b border-[var(--c-hairline)] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[var(--c-brand)] text-[var(--c-on-brand)] p-8 sm:p-10 border border-[var(--c-brand)]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                {c.bannerTitle || "Read Every Issue"}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-white/80 leading-relaxed">
                {c.bannerDesc}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-4 sm:gap-6 shrink-0">
              {[
                c.bannerStat1 || "18 Issues",
                c.bannerStat2 || "Since 2020",
                c.bannerStat3 || "Free Forever",
              ].map((stat) => (
                <div
                  key={stat}
                  className="px-4 py-3 bg-white/10 border border-[var(--c-brand)]/40 text-center"
                >
                  <div className="font-display text-lg sm:text-xl font-semibold text-white leading-tight">
                    {stat}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <UnitedTimesClient
            issues={issues}
            initialIssue={initialIssue}
            labels={{
              readOnline: c.readOnline || "Read Online",
              downloadPdf: c.downloadPdf || "Download PDF",
              latest: c.latest || "Latest Issue",
            }}
          />
        </div>
      </section>
    </>
  );
}
