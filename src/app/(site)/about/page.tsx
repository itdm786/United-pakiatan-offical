import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Leaf, Scale, ShieldCheck, Landmark, Users, Globe } from "lucide-react";
import { getPageBySlug, getPublishedStats } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { FadeIn } from "@/components/FadeIn";
import { JoinButton } from "@/components/JoinButton";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("about");
  return {
    title: page?.seoTitle || "About United Pakistan",
    description: page?.seoDescription || "",
  };
}

const VALUE_ICONS = [Scale, Landmark, ShieldCheck, Globe, Leaf, Users];

export default async function AboutPage() {
  const [page, stats] = await Promise.all([
    getPageBySlug("about"),
    getPublishedStats("about"),
  ]);

  const c = (page?.content || {}) as {
    whyTag?: string;
    whyHeading?: string;
    whyAccent?: string;
    whyP1?: string;
    whyP2?: string;
    whyP3?: string;
    valuesTag?: string;
    valuesHeading?: string;
    valuesAccent?: string;
    values?: Array<{ title: string; desc: string }>;
    quote?: string;
    quoteSource?: string;
    ctaHeading?: string;
    ctaAccent?: string;
    ctaBody?: string;
    ctaJoin?: string;
    ctaIdeologies?: string;
  };

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Who We Are"}
        title={page?.heroTitle || "About"}
        accent={page?.heroAccent || "United Pakistan"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      {/* Why We Exist */}
      <section className="py-20 sm:py-24 bg-[var(--c-paper)] border-b border-[var(--c-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <FadeIn className="lg:col-span-7">
              <div className="eyebrow-rule mb-4">{c.whyTag || "Why We Exist"}</div>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--c-text)] leading-tight">
                {c.whyHeading || "Why We"}{" "}
                <span className="italic text-[var(--c-accent2-deep)] font-normal">
                  {c.whyAccent || "Exist"}
                </span>
              </h2>
              <div className="mt-7 space-y-5 text-base sm:text-[17px] text-[var(--c-muted)] leading-[1.82]">
                {c.whyP1 && <p>{c.whyP1}</p>}
                {c.whyP2 && <p>{c.whyP2}</p>}
                {c.whyP3 && <p>{c.whyP3}</p>}
              </div>
            </FadeIn>

            <FadeIn delay={0.1} className="lg:col-span-5 space-y-6">
              <div className="aspect-[4/3] overflow-hidden border border-[var(--c-hairline)] bg-[var(--c-ink)]">
                <img
                  src="/images/about-movement.jpg"
                  alt="About United Pakistan"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-4">
                {stats.map((st) => (
                  <div
                    key={st.id}
                    className="bg-[var(--c-surface)] border border-[var(--c-hairline)] border-l-4 border-l-[var(--c-brand)] p-6"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-display text-4xl font-semibold text-[var(--c-text)]">
                        {st.value}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)]">
                        {st.label}
                      </span>
                    </div>
                    {st.description && (
                      <p className="mt-2 text-sm text-[var(--c-muted)] leading-relaxed">
                        {st.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-20 sm:py-24 bg-[var(--c-surface)] border-b border-[var(--c-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="mb-14 max-w-2xl">
            <div className="eyebrow-rule mb-4">{c.valuesTag || "What We Stand For"}</div>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--c-text)]">
              {c.valuesHeading || "Our Core"}{" "}
              <span className="italic text-[var(--c-accent2-deep)] font-normal">
                {c.valuesAccent || "Values"}
              </span>
            </h2>
          </FadeIn>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(c.values || []).map((val, idx) => {
              const Icon = VALUE_ICONS[idx % VALUE_ICONS.length];
              return (
                <FadeIn key={val.title} delay={idx * 0.05} className="h-full">
                  <div className="h-full p-8 bg-[var(--c-paper)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] transition-colors">
                    <div className="w-11 h-11 bg-[var(--c-ink)] text-[var(--c-accent2-light)] flex items-center justify-center mb-6">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[var(--c-text)]">
                      {val.title}
                    </h3>
                    <p className="mt-3 text-sm text-[var(--c-muted)] leading-relaxed">
                      {val.desc}
                    </p>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* Founding Charter Quote */}
      {c.quote && (
        <section className="py-20 bg-[var(--c-ink)] text-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <FadeIn>
              <div className="w-12 h-px bg-[var(--c-brand)] mx-auto mb-8" />
              <blockquote className="font-display italic text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.3] text-white">
                {c.quote}
              </blockquote>
              {c.quoteSource && (
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-light)]">
                  {c.quoteSource}
                </p>
              )}
              <div className="w-12 h-px bg-[var(--c-brand)] mx-auto mt-8" />
            </FadeIn>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20 bg-[var(--c-paper)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <FadeIn>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--c-text)]">
              {c.ctaHeading || "Ready to"}{" "}
              <span className="italic text-[var(--c-accent2-deep)] font-normal">
                {c.ctaAccent || "Join?"}
              </span>
            </h2>
            <p className="mt-4 text-base text-[var(--c-muted)] leading-relaxed">
              {c.ctaBody}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <JoinButton className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-brand)] transition-colors hover:text-[var(--c-on-brand)]">
                {c.ctaJoin || "Join Now"}
                <ArrowRight className="w-4 h-4 text-[var(--c-brand)]" />
              </JoinButton>
              <Link
                href="/ideologies/socialism"
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 border border-[var(--c-text)] text-[var(--c-text)] text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-ink)] hover:text-white transition-colors"
              >
                {c.ctaIdeologies || "Our Ideologies"}
              </Link>
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}
