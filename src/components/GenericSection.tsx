import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FadeIn } from "./FadeIn";

export interface CustomSection {
  sectionKey: string;
  eyebrow: string;
  heading: string;
  accent: string;
  description: string;
  buttonLabel: string;
  buttonHref: string;
  imageUrl: string;
  sortOrder: number;
}

/** Renders a homepage band added from the CMS, matching the site's editorial design. */
export function GenericSection({ section, index }: { section: CustomSection; index: number }) {
  const dark = index % 2 === 1;
  const bg = dark ? "bg-[var(--c-ink)] text-white" : "bg-[var(--c-surface)]";
  const eyebrow = dark ? "eyebrow-rule-light" : "eyebrow-rule";
  const body = dark ? "text-white/80" : "text-[var(--c-muted)]";
  const heading = dark ? "text-white" : "text-[var(--c-text)]";
  const accent = dark ? "text-[var(--c-brand-ink)]" : "text-[var(--c-accent2-deep)]";
  const href = section.buttonHref || "/";
  const external = /^https?:\/\//i.test(href);
  const button = (
    <span
      className={`group inline-flex items-center gap-3 px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] transition-colors ${
        dark
          ? "bg-[var(--c-brand)] text-[var(--c-on-brand)] hover:bg-[var(--c-accent2-deep)]"
          : "bg-[var(--c-ink)] text-[var(--c-on-ink)] hover:bg-[var(--c-brand)] hover:text-[var(--c-on-brand)]"
      }`}
    >
      {section.buttonLabel}
      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
    </span>
  );

  return (
    <section
      id={section.sectionKey}
      className={`py-20 sm:py-28 border-b border-[var(--c-hairline)] ${bg}`}
      data-testid={`custom-section-${section.sectionKey}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={section.imageUrl ? "grid lg:grid-cols-12 gap-12 lg:gap-16 items-center" : "max-w-3xl"}>
          <FadeIn className={section.imageUrl ? "lg:col-span-7" : ""}>
            <div className={`${eyebrow} mb-4`}>{section.eyebrow}</div>
            <h2 className={`font-display text-4xl sm:text-5xl lg:text-6xl font-semibold ${heading} leading-[1.06]`}>
              {section.heading}{" "}
              {section.accent && <span className={`italic ${accent} font-normal`}>{section.accent}</span>}
            </h2>
            {section.description && (
              <p className={`mt-6 text-base sm:text-lg ${body} leading-[1.78]`}>{section.description}</p>
            )}
            {section.buttonLabel && (
              <div className="mt-9">
                {external ? (
                  <a href={href} target="_blank" rel="noopener noreferrer">{button}</a>
                ) : href.startsWith("#") ? (
                  <a href={href}>{button}</a>
                ) : (
                  <Link href={href}>{button}</Link>
                )}
              </div>
            )}
          </FadeIn>

          {section.imageUrl && (
            <FadeIn delay={0.1} className="lg:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden bg-[var(--c-ink-deep)] border border-[var(--c-hairline)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={section.imageUrl}
                  alt={section.heading}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--c-ink-deep)]/35 to-transparent" />
              </div>
            </FadeIn>
          )}
        </div>
      </div>
    </section>
  );
}
