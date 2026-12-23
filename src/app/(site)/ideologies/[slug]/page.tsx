import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { getPageBySlug, getPublishedIdeologies } from "@/lib/cms-data";
import { resolvePillarColor } from "@/lib/pillar-colors";
import { readableOn } from "@/lib/theme";
import { PageHero } from "@/components/PageHero";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [page, list] = await Promise.all([
    getPageBySlug("ideologies"),
    getPublishedIdeologies(),
  ]);
  const active = list.find((item) => item.slug === slug);
  return {
    title: active
      ? `${active.title} — ${page?.seoTitle || "United Pakistan Ideologies"}`
      : page?.seoTitle || "United Pakistan Ideologies",
    description: active?.shortDescription || page?.seoDescription || "",
  };
}

export default async function IdeologyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [page, list] = await Promise.all([
    getPageBySlug("ideologies"),
    getPublishedIdeologies(),
  ]);

  const activeIndex = list.findIndex((item) => item.slug === slug);
  if (activeIndex === -1) notFound();

  const active = list[activeIndex];
  const previous = activeIndex > 0 ? list[activeIndex - 1] : null;
  const next = activeIndex < list.length - 1 ? list[activeIndex + 1] : null;
  const content = (page?.content || {}) as {
    corePrinciples?: string;
    previous?: string;
    next?: string;
  };
  const accent = resolvePillarColor(active.slug, active.color);

  return (
    <div
      className="pillar-page"
      data-pillar={active.slug}
      style={{ "--pillar-accent": accent, "--pillar-on": readableOn(accent) } as CSSProperties}
    >
      <PageHero
        eyebrow={page?.heroTag || "Ideological Foundation"}
        title={page?.heroTitle || "Five"}
        accent={page?.heroAccent || "Pillars"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
        variant="pillars"
      />

      <div className="pillar-tabs sticky top-[74px] z-30 border-b backdrop-blur-md">
        <nav
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
          aria-label="Ideology pillars"
        >
          <div className="flex items-center gap-2.5 overflow-x-auto py-5 sm:py-7 [scrollbar-width:thin]">
            {list.map((item) => (
              <Link
                key={item.id}
                href={`/ideologies/${item.slug}`}
                scroll={false}
                aria-current={item.slug === active.slug ? "page" : undefined}
                className="pillar-tab shrink-0"
                style={
                  { "--tab-accent": resolvePillarColor(item.slug, item.color) } as CSSProperties
                }
              >
                {item.title}
              </Link>
            ))}
          </div>
        </nav>
      </div>

      <section className="py-12 sm:py-16 lg:py-20" aria-labelledby="pillar-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] gap-12 lg:gap-16">
            <article className="min-w-0">
              <h2 id="pillar-heading" className="pillar-heading font-display font-black">
                {active.title}
              </h2>
              <p className="mt-5 text-lg sm:text-xl font-semibold text-[var(--c-on-ink)]/90 leading-relaxed">
                {active.shortDescription}
              </p>
              <div
                className="w-16 h-[3px] my-7 sm:my-8"
                style={{ backgroundColor: accent }}
              />
              <div className="space-y-5 text-base sm:text-[17px] text-[var(--c-on-ink)]/75 leading-[1.85]">
                {active.longDescription.split("\n\n").map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--c-on-ink)]/65">
                Pillar {activeIndex + 1} of {list.length}
              </p>
            </article>

            <aside className="min-w-0" aria-labelledby="principles-heading">
              <h3
                id="principles-heading"
                className="text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--c-on-ink)]/65 mb-6 lg:pt-1"
              >
                {content.corePrinciples || "Core Principles"}
              </h3>
              <ul className="space-y-3">
                {(active.pillars || []).map((principle) => (
                  <li key={principle} className="pillar-principle flex items-start gap-3.5 p-5 sm:p-6">
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-sm sm:text-[15px] font-semibold text-[var(--c-on-ink)]/95 leading-relaxed">
                      {principle}
                    </span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>

          <nav
            className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--c-on-ink)]/15 pt-8"
            aria-label="Previous and next ideology"
          >
            {previous ? (
              <Link
                href={`/ideologies/${previous.slug}`}
                scroll={false}
                className="pillar-next group p-6 flex items-center gap-4"
              >
                <ArrowLeft className="pillar-arrow flip-rtl w-5 h-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--c-on-ink)]/65">
                    {content.previous || "Previous"}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-black text-[var(--c-on-ink)] mt-2">
                    {previous.title}
                  </h3>
                </div>
              </Link>
            ) : (
              <div className="hidden sm:block" />
            )}
            {next && (
              <Link
                href={`/ideologies/${next.slug}`}
                scroll={false}
                className="pillar-next group p-6 flex items-center justify-end gap-4 text-end"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--c-on-ink)]/65">
                    {content.next || "Next"}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-black text-[var(--c-on-ink)] mt-2">
                    {next.title}
                  </h3>
                </div>
                <ArrowRight className="pillar-arrow flip-rtl w-5 h-5 shrink-0" aria-hidden="true" />
              </Link>
            )}
          </nav>
        </div>
      </section>
    </div>
  );
}
