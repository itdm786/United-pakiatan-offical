import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Landmark, Quote, Users } from "lucide-react";
import {
  getPageBySlug,
  getPublishedLeadership,
} from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { FadeIn } from "@/components/FadeIn";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { JoinButton } from "@/components/JoinButton";

export const dynamic = "force-dynamic";

const PRESIDENT_NAME = "Sardar Abdul Rouf";
const PRESIDENT_ROLE = "Central President, United Pakistan";
const PRESIDENT_PHOTO = "/images/president-sardar-abdul-rouf.jpg";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("central-president");
  return {
    title: page?.seoTitle || "Central President — United Pakistan",
    description:
      page?.seoDescription ||
      "Sardar Abdul Rouf is the Central President of United Pakistan. His messages and seminar addresses are published through the movement's official channels.",
  };
}

export default async function CentralPresidentPage() {
  const [page, leaders] = await Promise.all([
    getPageBySlug("central-president"),
    getPublishedLeadership(),
  ]);

  const content = (page?.content || {}) as {
    introduction?: string;
    office?: string;
    hierarchyLabel?: string;
    bureauTag?: string;
    bureauHeading?: string;
    bureauAccent?: string;
    bureauSubtitle?: string;
  };

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Party Leadership"}
        title={page?.heroTitle || "Central"}
        accent={page?.heroAccent || "President"}
        subtitle={
          page?.heroSubtitle ||
          "Sardar Abdul Rouf is the Central President of United Pakistan. His messages and seminar addresses are published through the movement's official channels."
        }
        image={page?.heroImage || undefined}
      />

      {/* Portrait, name and introduction */}
      <section className="bg-[var(--c-paper)] border-b border-[var(--c-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <FadeIn>
            <div className="bg-[var(--c-ink)] text-white overflow-hidden border border-[var(--c-hairline)]">
              <div className="grid lg:grid-cols-12">
                {/* His picture */}
                <div className="lg:col-span-5 relative min-h-[380px] lg:min-h-[520px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={PRESIDENT_PHOTO}
                    alt={`${PRESIDENT_NAME}, ${PRESIDENT_ROLE}`}
                    loading="eager"
                    className="absolute inset-0 w-full h-full object-cover object-top"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, color-mix(in srgb, var(--c-ink-deep) 75%, transparent) 0%, transparent 45%)",
                    }}
                  />
                  <div className="absolute bottom-5 left-5 right-5">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.2em]">
                      <span>Party Leadership</span>
                    </div>
                  </div>
                </div>

                {/* Name, role and introduction */}
                <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14">
                  <div className="eyebrow-rule-light mb-5">{PRESIDENT_ROLE}</div>
                  <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black uppercase leading-[1.05] text-white">
                    {PRESIDENT_NAME}
                    <VerifiedBadge
                      size="sm"
                      className="inline-flex ms-3 align-middle"
                      label={`Verified · ${PRESIDENT_NAME}`}
                    />
                  </h2>
                  <div className="mt-6 space-y-4 text-base sm:text-lg text-white/85 leading-[1.8]">
                    <p>
                      {content.introduction ||
                        "Sardar Abdul Rouf is the Central President of United Pakistan. He leads the movement&rsquo;s national leadership and speaks for it on its ideological direction."}
                    </p>
                    <p>
                      His addresses — from the Markazi Tarbiati Seminar to Paigham-e-Inqilab —
                      set out the movement&rsquo;s revolutionary message: that Pakistan&rsquo;s problems can
                      only be solved by the organised power of its own people.
                    </p>
                  </div>

                  <div className="mt-9 flex flex-wrap items-center gap-4">
                    <Link
                      href="/hierarchy"
                      className="group inline-flex items-center gap-3 px-8 py-4 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-accent2-deep)] transition-colors"
                    >
                      <span>{content.hierarchyLabel || "View Party Structure"}</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                    <JoinButton className="inline-flex items-center gap-2 px-8 py-4 border border-white/30 text-white text-xs font-bold uppercase tracking-[0.2em] hover:border-white hover:bg-white/10 transition-colors">
                      Join the Movement
                    </JoinButton>
                  </div>
                </div>
              </div>

              {/* Quick facts */}
              <div className="grid sm:grid-cols-2 border-t border-white/15">
                <div className="p-8 sm:p-10 flex items-start gap-4 border-b sm:border-b-0 sm:border-e border-white/15">
                  <Landmark className="w-6 h-6 text-[var(--c-brand-ink)] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-brand-ink)]">
                      Office
                    </div>
                    <div className="font-display text-2xl font-black uppercase text-white mt-1">
                      {content.office || PRESIDENT_ROLE}
                    </div>
                  </div>
                </div>
                <div className="p-8 sm:p-10 flex items-start gap-4">
                  <Users className="w-6 h-6 text-[var(--c-brand-ink)] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-brand-ink)]">
                      Leadership
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed mt-1">
                      Working alongside the Working Bureau and the national party hierarchy —
                      from local units to the Central General Council.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </FadeIn>

          {/* His message */}
          <FadeIn delay={0.1}>
            <div className="mt-8 grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8">
                <Quote className="w-9 h-9 text-[var(--c-brand)]" aria-hidden="true" />
                <p className="mt-4 font-display italic text-2xl sm:text-3xl text-[var(--c-text)] leading-[1.45]">
                  The change Pakistan needs will not be handed down from those who benefit from
                  the present order. It will be built by the people themselves.
                </p>
              </div>
              <div className="lg:col-span-4">
                <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-deep)]">
                  {PRESIDENT_ROLE}
                </div>
                <div className="font-display text-3xl font-black uppercase text-[var(--c-text)] mt-2">
                  {PRESIDENT_NAME}
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Working Bureau — his team, right below the President's page */}
      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="mb-10 max-w-2xl">
            <div className="eyebrow-rule mb-4">{content.bureauTag || "Leadership"}</div>
            <h2 className="font-display text-4xl sm:text-5xl font-black uppercase text-[var(--c-text)]">
              {content.bureauHeading || "Working Bureau"}{" "}
              <span className="text-[var(--c-brand-paper)]">
                {content.bureauAccent || "Members"}
              </span>
            </h2>
            {content.bureauSubtitle && (
              <p className="mt-4 text-base text-[var(--c-muted)] leading-relaxed">
                {content.bureauSubtitle}
              </p>
            )}
          </FadeIn>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {leaders.map((leader, idx) => (
              <FadeIn key={leader.id} delay={idx * 0.04}>
                <div className="group bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] p-4 transition-colors h-full">
                  <div className="aspect-square overflow-hidden bg-[var(--c-paper-alt)] relative">
                    {leader.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={leader.photoUrl}
                        alt={leader.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top grayscale-[15%] group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[var(--c-ink)] text-[var(--c-accent2-light)] font-display text-5xl">
                        {leader.name.slice(0, 1)}
                      </div>
                    )}
                  </div>
                  <div className="pt-5 pb-2 text-center">
                    <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-deep)]">
                      {leader.role}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[var(--c-text)] mt-1">
                      {leader.name}
                      <VerifiedBadge
                        size="sm"
                        className="inline-flex ms-1.5 align-middle"
                        label={`Verified · ${leader.name}`}
                      />
                    </h3>
                    {leader.bio && (
                      <p className="mt-2.5 text-xs text-[var(--c-muted)] leading-relaxed">
                        {leader.bio}
                      </p>
                    )}
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
