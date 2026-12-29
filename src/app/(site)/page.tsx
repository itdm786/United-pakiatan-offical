import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  FileText,
  Users,
} from "lucide-react";
import { getHomepageData, getSiteSettingsMap } from "@/lib/cms-data";
import { FadeIn } from "@/components/FadeIn";
import { VideoShowcase } from "@/components/VideoShowcase";
import { HeroMotion } from "@/components/HeroMotion";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { GenericSection } from "@/components/GenericSection";
import { BookSlider } from "@/components/BookSlider";
import { UnitedTimesSlider } from "@/components/UnitedTimesSlider";
import { resolvePillarColor } from "@/lib/pillar-colors";
import { JoinButton } from "@/components/JoinButton";
import { SocialIcon } from "@/components/SocialIcon";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettingsMap();
  const seo = (settings.seo_defaults || {}) as Record<string, string>;
  return {
    title: seo.defaultTitle || "United Pakistan — Power to the People",
    description:
      seo.defaultDescription ||
      "United Pakistan is a mass movement for justice, equality, and systemic reform.",
  };
}

function renderNewsContent(text: string) {
  const parts = text.split(/(#[A-Za-z0-9_]+)/g);
  return parts.map((part, i) =>
    part.startsWith("#") ? (
      <span key={i} className="text-[var(--c-brand)] font-semibold">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export default async function HomePage() {
  const [data, siteSettings] = await Promise.all([getHomepageData(), getSiteSettingsMap()]);
  const s = data.sections;
  const storedHeroSlides = (siteSettings.hero_slides as { slides?: Array<{ word?: string; image?: string }> } | undefined)?.slides;
  const defaultHeroSlides = [
    { word: "Workers.", image: "/images/hero-workers.jpg" },
    { word: "Nation.", image: "/images/hero-nation.jpg" },
    { word: "Youth.", image: "/images/hero-youth.jpg" },
    { word: "Farmers.", image: "/images/hero-farmers.jpg" },
  ];
  const editableHeroSlides = Array.isArray(storedHeroSlides) && storedHeroSlides.length
    ? storedHeroSlides
        .filter((slide) => slide && typeof slide.word === "string" && typeof slide.image === "string")
        .map((slide) => ({ word: slide.word!, image: slide.image! }))
    : defaultHeroSlides;

  const hero = s.hero;
  const about = s.about;
  const ideolSec = s.ideologies;
  const histSec = s.history;
  const roadSec = s.roadmap;
  const manSec = s.manifesto;
  const newsSec = s.news;
  const galSec = s.gallery;
  const bookSec = s.books;
  const colSec = s.columns;
  const utSec = s.united_times;
  const leadSec = s.leadership;
  const ctaSec = s.cta;
  const vidSec = s.videos;

  // Any extra homepage bands created from the CMS are rendered in order.
  const KNOWN_SECTIONS = new Set([
    "hero", "about", "ideologies", "history", "roadmap", "manifesto", "news",
    "gallery", "books", "columns", "united_times", "leadership", "videos", "cta",
  ]);
  const customSections = Object.values(s)
    .filter((section) => !KNOWN_SECTIONS.has(section.sectionKey))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      {/* 1. HERO SECTION — animated words, matching backgrounds and typing sound */}
      {hero && (
        <section
          className="relative min-h-[90vh] lg:min-h-[94vh] flex items-end lg:items-center overflow-hidden bg-[var(--c-ink-deep)] text-white"
          data-testid="hero-section"
        >
          <HeroMotion
              heading={hero.heading}
              eyebrow={hero.eyebrow}
              description={hero.description}
              words={[
                { word: hero.accent || "People.", image: hero.imageUrl || "/images/hero-rally.jpg" },
                ...editableHeroSlides,
              ]}
              button={
                <JoinButton className="group inline-flex items-center gap-3 px-8 py-4 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[var(--c-accent2-deep)] transition-all duration-300 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                  <span>{hero.buttonLabel || "Join Now"}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </JoinButton>
              }
          />
        </section>
      )}

      {/* 2. ABOUT THE MOVEMENT + STATISTICS */}
      {about && (
        <section className="py-20 sm:py-28 bg-[var(--c-paper)] border-b border-[var(--c-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              <FadeIn className="lg:col-span-6">
                <div className="eyebrow-rule mb-4">{about.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {about.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {about.accent}
                  </span>
                </h2>
                <p className="mt-6 text-base sm:text-lg text-[var(--c-muted)] leading-[1.78]">
                  {about.description}
                </p>
                <div className="mt-9">
                  <Link
                    href={about.buttonHref || "/about"}
                    className="group inline-flex items-center gap-3 px-7 py-3.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-brand)] transition-colors border border-[var(--c-text)] hover:text-[var(--c-on-brand)]"
                  >
                    <span>{about.buttonLabel || "Learn More"}</span>
                    <ArrowRight className="w-4 h-4 text-[var(--c-brand)] transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </FadeIn>

              <FadeIn delay={0.1} className="lg:col-span-6">
                <div className="relative">
                  <div className="hidden sm:block absolute -top-4 -right-4 w-full h-full border border-[var(--c-brand)]/55 pointer-events-none" />
                  <div className="relative aspect-[4/3] overflow-hidden bg-[var(--c-ink)] border border-[var(--c-hairline)]">
                    <img
                      src={about.imageUrl || "/images/about-movement.jpg"}
                      alt="United Pakistan movement members"
                      className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[var(--c-ink)]/35 via-transparent to-transparent" />
                  </div>
                </div>
              </FadeIn>
            </div>

            {/* 4-Column Statistics Ledger */}
            <FadeIn delay={0.15} className="mt-16 sm:mt-20">
              <div className="grid grid-cols-2 lg:grid-cols-4 bg-[var(--c-surface)] border border-[var(--c-hairline)] divide-y lg:divide-y-0 divide-x divide-[var(--c-hairline)] shadow-[0_8px_30px_rgba(11,11,11,0.04)]">
                {data.homeStats.map((stat, idx) => (
                  <div
                    key={stat.id}
                    className="p-7 sm:p-9 text-center relative group hover:bg-[var(--c-paper)]/60 transition-colors"
                  >
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2px] bg-[var(--c-brand)] opacity-70 group-hover:w-20 transition-all duration-300" />
                    <div
                      className={`font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-none tracking-tight ${
                        idx === 0 ? "text-[var(--c-brand)]" : "text-[var(--c-text)]"
                      }`}
                    >
                      {stat.value}
                    </div>
                    <div className="mt-3 text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-deep)]">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </FadeIn>
          </div>
        </section>
      )}

      {/* 3. IDEOLOGICAL FOUNDATION — FIVE PILLARS */}
      {ideolSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-surface)] border-b border-[var(--c-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <FadeIn>
                <div className="eyebrow-rule mb-4">{ideolSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {ideolSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {ideolSec.accent}
                  </span>
                </h2>
              </FadeIn>
              <FadeIn delay={0.1}>
                <Link
                  href={ideolSec.buttonHref || "/ideologies/socialism"}
                  className="group inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors pb-1.5 border-b border-[var(--c-brand)]"
                >
                  <span>{ideolSec.buttonLabel || "Explore All"}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {data.ideologies.map((pillar, idx) => (
                <FadeIn key={pillar.id} delay={idx * 0.05} className="h-full">
                  <Link
                    href={`/ideologies/${pillar.slug}`}
                    className="pillar-home-card group flex flex-col h-full p-7 bg-[var(--c-paper)] border border-[var(--c-hairline)] transition-all duration-300 relative overflow-hidden"
                    style={{ "--pillar-accent": resolvePillarColor(pillar.slug, pillar.color) } as CSSProperties}
                  >
                    <div className="absolute top-0 left-0 right-0 h-[3px] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" style={{ backgroundColor: resolvePillarColor(pillar.slug, pillar.color) }} />
                    <div className="flex items-center justify-between mb-8">
                      <span className="pillar-mark font-display text-3xl font-semibold leading-none">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <ArrowUpRight className="pillar-mark w-4 h-4 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[var(--c-text)] group-hover:text-white leading-snug transition-colors">
                      {pillar.title}
                    </h3>
                    <p className="mt-3.5 text-sm text-[var(--c-muted)] group-hover:text-white/80 leading-relaxed flex-1 transition-colors">
                      {pillar.shortDescription}
                    </p>
                  </Link>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. PARTY HISTORY */}
      {histSec && (
        <section className="relative py-24 sm:py-32 bg-[var(--c-ink)] text-white overflow-hidden">
          <img
            src={histSec.imageUrl || "/images/history-heritage.jpg"}
            alt="Historical architectural heritage of Pakistan"
            className="absolute inset-0 w-full h-full object-cover opacity-18 mix-blend-luminosity"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(120deg, rgba(0,0,0,0.95) 0%, rgba(11,11,11,0.88) 60%, color-mix(in srgb, var(--c-brand) 82%, transparent) 100%)",
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              <FadeIn className="lg:col-span-5">
                <div className="eyebrow-rule-light mb-4">{histSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.06]">
                  {histSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-light)] font-normal">
                    {histSec.accent}
                  </span>
                </h2>
                <p className="mt-6 text-base sm:text-lg text-white/80 leading-[1.78]">
                  {histSec.description}
                </p>
                <div className="mt-9">
                  <Link
                    href={histSec.buttonHref || "/history"}
                    className="group inline-flex items-center gap-3 px-7 py-3.5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-accent2-deep)] transition-colors"
                  >
                    <span>{histSec.buttonLabel || "Full Timeline"}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </FadeIn>

              <div className="lg:col-span-7">
                <div className="grid sm:grid-cols-3 gap-5">
                  {data.milestones.map((m, idx) => (
                    <FadeIn key={m.id} delay={idx * 0.08}>
                      <div className="h-full p-7 bg-white/[0.04] backdrop-blur-sm border border-white/15 hover:border-[var(--c-brand)] transition-colors relative">
                        <div className="w-2.5 h-2.5 bg-[var(--c-brand)] mb-6" />
                        <div className="font-display text-4xl sm:text-5xl font-semibold text-[var(--c-accent2-light)] leading-none">
                          {m.homeYear || m.year}
                        </div>
                        <div className="w-8 h-px bg-[var(--c-brand)]/50 my-4" />
                        <h3 className="font-display text-xl sm:text-2xl font-medium text-white leading-snug">
                          {m.homeTitle || m.title}
                        </h3>
                      </div>
                    </FadeIn>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. STRATEGIC ROADMAP */}
      {roadSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-paper)] border-b border-[var(--c-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <FadeIn>
                <div className="eyebrow-rule mb-4">{roadSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {roadSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {roadSec.accent}
                  </span>
                </h2>
              </FadeIn>
              <FadeIn delay={0.1}>
                <Link
                  href={roadSec.buttonHref || "/roadmap"}
                  className="group inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors pb-1.5 border-b border-[var(--c-brand)]"
                >
                  <span>{roadSec.buttonLabel || "Full Strategy"}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {data.roadmap.map((phase, idx) => {
                const isActive = phase.phaseStatus === "active";
                return (
                  <FadeIn key={phase.id} delay={idx * 0.06} className="h-full">
                    <div
                      className={`h-full flex flex-col p-7 border transition-all duration-300 relative ${
                        isActive
                          ? "bg-[var(--c-ink)] text-white border-[var(--c-text)] shadow-[0_18px_40px_rgba(11,11,11,0.16)]"
                          : "bg-[var(--c-surface)] text-[var(--c-text)] border-[var(--c-hairline)] hover:border-[var(--c-brand)]"
                      }`}
                    >
                      <div
                        className={`absolute top-0 left-0 right-0 h-[3px] ${
                          isActive ? "bg-[var(--c-brand)]" : "bg-[var(--c-hairline)]"
                        }`}
                      />
                      <div className="flex items-center justify-between gap-2 mb-6">
                        <span
                          className={`text-[11px] font-bold uppercase tracking-[0.2em] ${
                            isActive ? "text-[var(--c-accent2-light)]" : "text-[var(--c-accent2-deep)]"
                          }`}
                        >
                          {phase.phaseLabel}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--c-brand)]" />
                            Active
                          </span>
                        )}
                      </div>
                      <h3
                        className={`font-display text-2xl sm:text-[1.7rem] font-semibold leading-snug ${
                          isActive ? "text-white" : "text-[var(--c-text)]"
                        }`}
                      >
                        {phase.title}
                      </h3>
                      <div
                        className={`mt-2 text-xs font-semibold tracking-[0.14em] uppercase ${
                          isActive ? "text-white/70" : "text-[var(--c-muted)]"
                        }`}
                      >
                        {phase.period}
                      </div>
                      <p
                        className={`mt-5 text-sm leading-relaxed flex-1 ${
                          isActive ? "text-white/85" : "text-[var(--c-muted)]"
                        }`}
                      >
                        {phase.summary}
                      </p>
                    </div>
                  </FadeIn>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 6. THE MANIFESTO */}
      {manSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-surface)] border-b border-[var(--c-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              <FadeIn className="lg:col-span-4 lg:sticky lg:top-28">
                <div className="eyebrow-rule mb-4">{manSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {manSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {manSec.accent}
                  </span>
                </h2>
                <div className="w-16 h-px bg-[var(--c-brand)] my-7" />
                <Link
                  href={manSec.buttonHref || "/manifesto/education"}
                  className="group inline-flex items-center gap-3 px-7 py-3.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-brand)] transition-colors hover:text-[var(--c-on-brand)]"
                >
                  <span>{manSec.buttonLabel || "Read Full Manifesto"}</span>
                  <ArrowRight className="w-4 h-4 text-[var(--c-brand)] transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>

              <div className="lg:col-span-8 border-t border-[var(--c-hairline)] divide-y divide-[var(--c-hairline)]">
                {data.manifesto.map((topic, idx) => (
                  <FadeIn key={topic.id} delay={idx * 0.05}>
                    <Link
                      href={`/manifesto/${topic.slug}`}
                      className="group flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8 py-7 px-3 sm:px-5 -mx-3 sm:-mx-5 hover:bg-[var(--c-paper)] transition-colors"
                    >
                      <span className="font-display text-2xl sm:text-3xl font-semibold text-[var(--c-brand)] w-10 shrink-0">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--c-text)] group-hover:text-[var(--c-brand)] transition-colors">
                          {topic.title}
                        </h3>
                        <p className="mt-2 text-sm sm:text-[15px] text-[var(--c-muted)] leading-relaxed">
                          {topic.homepageExcerpt}
                        </p>
                      </div>
                      <div className="w-10 h-10 shrink-0 border border-[var(--c-hairline)] group-hover:border-[var(--c-text)] group-hover:bg-[var(--c-ink)] flex items-center justify-center text-[var(--c-text)] group-hover:text-[var(--c-brand)] transition-all">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </Link>
                  </FadeIn>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. LATEST NEWS */}
      {newsSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-paper)] border-b border-[var(--c-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <FadeIn>
                <div className="eyebrow-rule mb-4">{newsSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {newsSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {newsSec.accent}
                  </span>
                </h2>
              </FadeIn>
              <FadeIn delay={0.1}>
                <Link
                  href={newsSec.buttonHref || "/news"}
                  className="group inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors pb-1.5 border-b border-[var(--c-brand)]"
                >
                  <span>{newsSec.buttonLabel || "All Updates"}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {data.news.map((item, idx) => (
                <FadeIn key={item.id} delay={idx * 0.05} className="h-full">
                  <article className="h-full flex flex-col bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] p-7 sm:p-8 transition-all duration-300 shadow-[0_4px_20px_rgba(11,11,11,0.03)]">
                    <div className="flex items-start justify-between gap-4 mb-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 bg-[var(--c-ink)] text-[var(--c-accent2-light)] font-display font-bold text-sm flex items-center justify-center border border-[var(--c-brand)]/40 shrink-0">
                          UP
                        </div>
                        <div>
                          <div className="text-sm font-bold text-[var(--c-text)] leading-tight">
                            {item.authorName}
                          </div>
                          {item.handle && item.handle !== item.authorName && (
                            <div className="text-xs text-[var(--c-muted)] mt-0.5">
                              {item.handle}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 text-[var(--c-muted)] shrink-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--c-accent2-deep)]">
                          {item.relativeTime}
                        </span>
                        <SocialIcon
                          platform={item.platform}
                          className="w-4 h-4 text-[var(--c-text)]/70"
                        />
                      </div>
                    </div>
                    <p className="text-sm sm:text-[15px] text-[var(--c-text)]/90 leading-[1.75] flex-1">
                      {renderNewsContent(item.content)}
                    </p>
                  </article>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. EVENTS GALLERY */}
      {galSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-ink)] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <FadeIn>
                <div className="eyebrow-rule-light mb-4">{galSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.06]">
                  {galSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-light)] font-normal">
                    {galSec.accent}
                  </span>
                </h2>
              </FadeIn>
              <FadeIn delay={0.1}>
                <Link
                  href={galSec.buttonHref || "/gallery"}
                  className="group inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-light)] hover:text-white transition-colors pb-1.5 border-b border-[var(--c-brand)]"
                >
                  <span>{galSec.buttonLabel || "Full Gallery"}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {data.events.map((ev, idx) => (
                <FadeIn key={ev.id} delay={idx * 0.06}>
                  <Link
                    href="/gallery"
                    className="group block relative aspect-[4/5] overflow-hidden bg-[var(--c-ink-deep)] border border-white/15 hover:border-[var(--c-brand)] transition-colors"
                  >
                    <img
                      src={ev.imageUrl || "/images/event-lahore.jpg"}
                      alt={ev.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(to top, rgba(0,0,0,0.96) 0%, rgba(11,11,11,0.45) 45%, rgba(0,0,0,0.18) 100%)",
                      }}
                    />
                    <div className="absolute top-4 left-4">
                      <span className="inline-block px-3 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.18em]">
                        {ev.type}
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <h3 className="font-display text-2xl font-semibold text-white leading-snug group-hover:text-[var(--c-accent2-light)] transition-colors">
                        {ev.title}
                      </h3>
                      <div className="mt-4 pt-3.5 border-t border-white/20 flex items-center justify-between text-xs text-white/80">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                          {ev.eventDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--c-accent2-light)]">
                          <Users className="w-3.5 h-3.5" />
                          {ev.attendance}
                        </span>
                      </div>
                    </div>
                  </Link>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. FEATURED BOOKS */}
      {bookSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-paper)] border-b border-[var(--c-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <FadeIn>
                <div className="eyebrow-rule mb-4">{bookSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {bookSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {bookSec.accent}
                  </span>
                </h2>
              </FadeIn>
              <FadeIn delay={0.1}>
                <Link
                  href={bookSec.buttonHref || "/books"}
                  className="group inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors pb-1.5 border-b border-[var(--c-brand)]"
                >
                  <span>{bookSec.buttonLabel || "All Books"}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>
            </div>

            <BookSlider
              books={data.books.map((book) => ({
                id: book.id,
                title: book.title,
                author: book.author,
                year: book.year,
                category: book.category,
                description: book.description,
                color: book.color || "#0B0B0B",
                coverUrl: book.coverUrl,
              }))}
            />
          </div>
        </section>
      )}

      {/* 10. LATEST COLUMNS */}
      {colSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-surface)] border-b border-[var(--c-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <FadeIn>
                <div className="eyebrow-rule mb-4">{colSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {colSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {colSec.accent}
                  </span>
                </h2>
              </FadeIn>
              <FadeIn delay={0.1}>
                <Link
                  href={colSec.buttonHref || "/columns"}
                  className="group inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors pb-1.5 border-b border-[var(--c-brand)]"
                >
                  <span>{colSec.buttonLabel || "All Columns"}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>
            </div>

            <div className="grid md:grid-cols-3 gap-7">
              {data.columns.map((col, idx) => (
                <FadeIn key={col.id} delay={idx * 0.06} className="h-full">
                  <Link
                    href={`/columns?article=${encodeURIComponent(col.slug)}`}
                    className="group flex flex-col h-full bg-[var(--c-paper)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] transition-colors overflow-hidden"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[var(--c-ink)] relative">
                      <img
                        src={col.imageUrl || "/images/archive/up-1554224155-6-lg.jpg"}
                        alt={col.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <span className="absolute top-4 left-4 px-3 py-1 bg-[var(--c-ink)]/90 text-[var(--c-accent2-light)] text-[10px] font-bold uppercase tracking-[0.2em] border border-[var(--c-brand)]/40">
                        {col.category}
                      </span>
                    </div>
                    <div className="p-7 flex flex-col flex-1">
                      <h3 className="font-display text-2xl sm:text-[1.75rem] font-semibold text-[var(--c-text)] group-hover:text-[var(--c-brand)] leading-snug transition-colors">
                        {col.title}
                      </h3>
                      <p className="mt-3.5 text-sm text-[var(--c-muted)] leading-relaxed flex-1">
                        {col.excerpt}
                      </p>
                      <div className="mt-6 pt-4 border-t border-[var(--c-hairline)] flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--c-text)]">
                          {col.author}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[var(--c-accent2-deep)] font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {col.readingTime}
                        </span>
                      </div>
                    </div>
                  </Link>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. UNITED TIMES JOURNAL */}
      {utSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-ink)] text-white relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-25 pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 15% 15%, color-mix(in srgb, var(--c-brand) 40%, transparent), transparent 45%), radial-gradient(circle at 85% 85%, rgba(0,0,0,0.9), transparent 55%)",
            }}
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14">
              <FadeIn className="max-w-2xl">
                <div className="eyebrow-rule-light mb-4">{utSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.06]">
                  {utSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-light)] font-normal">
                    {utSec.accent}
                  </span>
                </h2>
                <p className="mt-5 text-base sm:text-lg text-white/80 leading-relaxed">
                  {utSec.description}
                </p>
              </FadeIn>
              <FadeIn delay={0.1}>
                <Link
                  href={utSec.buttonHref || "/united-times"}
                  className="group inline-flex items-center gap-3 px-7 py-3.5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-accent2-deep)] transition-colors shrink-0"
                >
                  <span>{utSec.buttonLabel || "All Issues"}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>
            </div>

                          <UnitedTimesSlider
                issues={data.issues.map((issue) => ({
                  id: issue.id,
                  issueNumber: issue.issueNumber,
                  title: issue.title,
                  author: issue.author,
                  publishDate: issue.publishDate,
                  topicsCount: issue.topicsCount,
                  pagesCount: issue.pagesCount,
                  summary: issue.summary,
                  coverUrl: issue.coverUrl || "/images/journal-cover.jpg",
                  pdfUrl: issue.pdfUrl,
                }))}
                ctaHref={utSec.buttonHref || "/united-times"}
              />
          </div>
        </section>
      )}

      {/* 12. WORKING BUREAU */}
      {leadSec && (
        <section className="py-20 sm:py-28 bg-[var(--c-paper)] border-b border-[var(--c-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <FadeIn>
                <div className="eyebrow-rule mb-4">{leadSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {leadSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {leadSec.accent}
                  </span>
                </h2>
              </FadeIn>
              <FadeIn delay={0.1}>
                <Link
                  href={leadSec.buttonHref || "/hierarchy"}
                  className="group inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors pb-1.5 border-b border-[var(--c-brand)]"
                >
                  <span>{leadSec.buttonLabel || "Full Hierarchy"}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </FadeIn>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {data.leaders.map((leader, idx) => (
                <FadeIn key={leader.id} delay={idx * 0.06}>
                  <Link
                    href="/hierarchy"
                    className="group block bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] p-4 transition-all duration-300 shadow-[0_4px_20px_rgba(11,11,11,0.03)]"
                  >
                    <div className="aspect-square overflow-hidden bg-[var(--c-paper-alt)] relative">
                      {leader.photoUrl ? (
                        <img
                          src={leader.photoUrl}
                          alt={leader.name}
                          className="w-full h-full object-cover object-top grayscale-[20%] group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[var(--c-ink)] text-[var(--c-accent2-light)] font-display text-5xl font-semibold">
                          {leader.name.slice(0, 1)}
                        </div>
                      )}
                      <div className="absolute inset-0 ring-1 ring-inset ring-black/5" />
                    </div>
                    <div className="pt-5 pb-2 px-1 text-center">
                      <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--c-accent2-deep)]">
                        {leader.role}
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[var(--c-text)] mt-1.5 group-hover:text-[var(--c-brand)] transition-colors">
                        {leader.name}
                        <VerifiedBadge size="sm" className="inline-flex ms-1.5 align-middle" label={`Verified · ${leader.name}`} />
                      </h3>
                      <div className="w-8 h-px bg-[var(--c-brand)] mx-auto mt-3.5 opacity-60 group-hover:w-16 transition-all" />
                    </div>
                  </Link>
                </FadeIn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 12b. PODCAST VIDEOS */}
      {vidSec && (
        <section
          id="podcast"
          className="py-20 sm:py-28 bg-[var(--c-surface)] border-b border-[var(--c-hairline)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <FadeIn>
                <div className="eyebrow-rule mb-4">{vidSec.eyebrow}</div>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[var(--c-text)] leading-[1.06]">
                  {vidSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-deep)] font-normal">
                    {vidSec.accent}
                  </span>
                </h2>
                {vidSec.description && (
                  <p className="mt-5 max-w-2xl text-base sm:text-lg text-[var(--c-muted)] leading-relaxed">
                    {vidSec.description}
                  </p>
                )}
              </FadeIn>
              <FadeIn delay={0.1}>
                <a
                  href={vidSec.buttonHref || "https://www.youtube.com/@unitedpakistanofficial"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)] hover:text-[var(--c-accent2-deep)] transition-colors pb-1.5 border-b border-[var(--c-brand)]"
                >
                  <span>{vidSec.buttonLabel || "Visit YouTube Channel"}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </FadeIn>
            </div>
            <VideoShowcase videos={data.videos} channelUrl={vidSec.buttonHref} />
          </div>
        </section>
      )}

      {/* Custom homepage bands added from the CMS */}
      {customSections.map((section, idx) => (
        <GenericSection key={section.sectionKey} section={section} index={idx} />
      ))}

      {/* 13. JOIN THE MOVEMENT CTA */}
      {ctaSec && (
        <section className="py-24 sm:py-32 bg-[var(--c-ink)] text-white relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--c-brand) 45%, transparent), transparent 60%)",
            }}
          />
          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <FadeIn>
              <div className="relative border border-[var(--c-brand)]/45 bg-[var(--c-ink-deep)]/55 backdrop-blur-sm px-6 py-16 sm:px-16 sm:py-20 text-center">
                {/* Architectural corner ticks */}

                <div className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-[var(--c-accent2-light)] mb-5">
                  <span className="w-6 h-px bg-[var(--c-brand)]" />
                  <span>{ctaSec.eyebrow}</span>
                  <span className="w-6 h-px bg-[var(--c-brand)]" />
                </div>

                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.06]">
                  {ctaSec.heading}{" "}
                  <span className="italic text-[var(--c-accent2-light)] font-normal">
                    {ctaSec.accent}
                  </span>
                </h2>
                <p className="mt-6 text-base sm:text-lg text-white/80 leading-relaxed max-w-2xl mx-auto">
                  {ctaSec.description}
                </p>
                <div className="mt-10">
                  <JoinButton className="group inline-flex items-center gap-3 px-10 py-4 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.24em] hover:bg-[var(--c-accent2-deep)] transition-all shadow-[0_12px_30px_rgba(0,0,0,0.3)]">
                    <span>{ctaSec.buttonLabel || "Join Now"}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </JoinButton>
                </div>
              </div>
            </FadeIn>
          </div>
        </section>
      )}
    </>
  );
}
