import { TypedWord } from "./TypedWord";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  accent?: string;
  subtitle?: string;
  image?: string;
  variant?: "default" | "pillars";
}

export function PageHero({
  eyebrow,
  title,
  accent,
  subtitle,
  image,
  variant = "default",
}: PageHeroProps) {
  const isPillars = variant === "pillars";

  return (
    <section
      className={`page-hero relative w-full text-white pt-32 pb-20 sm:pt-40 sm:pb-24 overflow-hidden border-b ${
        isPillars
          ? "bg-[var(--c-ink)] border-[var(--c-on-ink)]/15"
          : "bg-[var(--c-ink)] border-[var(--c-brand)]/30"
      }`}
    >
      {image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt=""
            aria-hidden="true"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(100deg, color-mix(in srgb, var(--c-ink-deep) 92%, transparent) 0%, color-mix(in srgb, var(--c-ink) 76%, transparent) 55%, color-mix(in srgb, var(--c-brand) 24%, transparent) 100%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, color-mix(in srgb, var(--c-ink-deep) 80%, transparent) 0%, color-mix(in srgb, var(--c-ink-deep) 10%, transparent) 45%, color-mix(in srgb, var(--c-ink-deep) 45%, transparent) 100%)",
            }}
          />
        </>
      )}

      {!isPillars && (
        <>
          <div
            className="hero-glow absolute -inset-1/3 opacity-40 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="hero-scan absolute inset-y-0 -left-1/3 w-1/3 opacity-30 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 82% 20%, color-mix(in srgb, var(--c-brand) 35%, transparent), transparent 52%), radial-gradient(circle at 12% 90%, color-mix(in srgb, var(--c-brand) 80%, transparent), transparent 50%)",
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage:
                "linear-gradient(to right, #FFFFFF 1px, transparent 1px), linear-gradient(to bottom, #FFFFFF 1px, transparent 1px)",
              backgroundSize: "64px 64px",
            }}
          />
        </>
      )}

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 hero-animate-in">
        <div className="max-w-4xl">
          <div className="eyebrow-rule-light mb-5">{eyebrow}</div>
          <h1 className="font-display text-[3rem] sm:text-[4.5rem] lg:text-[5rem] font-black leading-[1.06] tracking-normal text-white">
            {title}
            {accent ? (
              <>
                {" "}
                <span className="heading-accent text-[var(--c-brand)]">
                    <TypedWord text={accent} />
                  </span>
              </>
            ) : null}
          </h1>
          {subtitle && (
            <p className="mt-6 text-base sm:text-lg text-white/80 leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="hero-line absolute bottom-0 left-0 w-36 h-[2px] bg-[var(--c-brand)]" />
    </section>
  );
}
