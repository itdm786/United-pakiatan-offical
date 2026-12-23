import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Target } from "lucide-react";
import { getPageBySlug, getPublishedManifesto } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { FadeIn } from "@/components/FadeIn";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [page, list] = await Promise.all([
    getPageBySlug("manifesto"),
    getPublishedManifesto(),
  ]);
  const active = list.find((m) => m.slug === slug);
  return {
    title: active
      ? `${active.title} — ${page?.seoTitle || "United Pakistan Manifesto"}`
      : page?.seoTitle || "United Pakistan Manifesto",
    description: active?.homepageExcerpt || page?.seoDescription || "",
  };
}

export default async function ManifestoDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [page, list] = await Promise.all([
    getPageBySlug("manifesto"),
    getPublishedManifesto(),
  ]);

  const activeIndex = list.findIndex((m) => m.slug === slug);
  if (activeIndex === -1) notFound();

  const active = list[activeIndex];
  const prev = activeIndex > 0 ? list[activeIndex - 1] : null;
  const next = activeIndex < list.length - 1 ? list[activeIndex + 1] : null;

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "The People's Platform"}
        title={page?.heroTitle || "Our"}
        accent={page?.heroAccent || "Manifesto"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      {/* Chapter Navigation Bar */}
      <div className="bg-[var(--c-surface)] border-b border-[var(--c-hairline)] sticky top-[74px] z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max py-1">
            {list.map((topic, idx) => {
              const isCurrent = topic.slug === active.slug;
              return (
                <Link
                  key={topic.id}
                  href={`/manifesto/${topic.slug}`}
                  className={`flex items-center gap-2.5 px-5 py-3.5 text-xs font-bold uppercase tracking-[0.16em] border-b-2 transition-colors whitespace-nowrap ${
                    isCurrent
                      ? "border-[var(--c-brand)] text-[var(--c-text)] bg-[var(--c-paper)]/70"
                      : "border-transparent text-[var(--c-muted)] hover:text-[var(--c-text)]"
                  }`}
                >
                  <span className="font-display text-base text-[var(--c-brand)]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  {topic.title}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chapter Content */}
      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] p-8 sm:p-12 lg:p-14 shadow-[0_8px_30px_rgba(11,11,11,0.04)]">
              <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-deep)] mb-3">
                Chapter {String(activeIndex + 1).padStart(2, "0")} of{" "}
                {String(list.length).padStart(2, "0")}
              </div>
              <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-tight">
                {active.title}
              </h2>

              {active.quote && (
                <blockquote className="mt-8 pl-6 border-l-2 border-[var(--c-brand)] font-display italic text-2xl sm:text-3xl text-[var(--c-text)]/90 leading-snug">
                  &ldquo;{active.quote}&rdquo;
                </blockquote>
              )}

              <p className="mt-8 text-base sm:text-[17px] text-[var(--c-muted)] leading-[1.85]">
                {active.overview}
              </p>

              {/* Policy Commitments */}
              <div className="mt-12 space-y-5">
                {(active.policies || []).map((pol, idx) => (
                  <div
                    key={pol.title}
                    className="p-6 sm:p-8 bg-[var(--c-paper)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] transition-colors flex flex-col sm:flex-row gap-4 sm:gap-7"
                  >
                    <span className="font-display text-3xl font-semibold text-[var(--c-brand)] leading-none shrink-0">
                      {activeIndex + 1}.{idx + 1}
                    </span>
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[var(--c-text)] leading-snug">
                        {pol.title}
                      </h3>
                      <p className="mt-2.5 text-sm sm:text-base text-[var(--c-muted)] leading-[1.78]">
                        {pol.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Target Benchmark */}
              {active.target && (
                <div className="mt-10 p-7 sm:p-8 bg-[var(--c-ink)] text-white border border-[var(--c-brand)]/45 flex flex-col sm:flex-row sm:items-center gap-5">
                  <div className="w-12 h-12 bg-[var(--c-brand)] text-[var(--c-on-brand)] flex items-center justify-center shrink-0">
                    <Target className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--c-accent2-light)]">
                      Target
                    </div>
                    <p className="mt-1 font-display text-2xl font-medium text-white leading-snug">
                      {active.target}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </FadeIn>

          {/* Prev / Next */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prev ? (
              <Link
                href={`/manifesto/${prev.slug}`}
                className="group p-6 bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] flex items-center gap-4 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-[var(--c-brand)] transition-transform group-hover:-translate-x-1" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)]">
                    Previous Chapter
                  </div>
                  <div className="font-display text-2xl font-semibold text-[var(--c-text)]">
                    {prev.title}
                  </div>
                </div>
              </Link>
            ) : (
              <div />
            )}
            {next && (
              <Link
                href={`/manifesto/${next.slug}`}
                className="group p-6 bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] flex items-center justify-end gap-4 text-right transition-colors"
              >
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)]">
                    Next Chapter
                  </div>
                  <div className="font-display text-2xl font-semibold text-[var(--c-text)]">
                    {next.title}
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-[var(--c-brand)] transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
