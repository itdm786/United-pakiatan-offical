import type { Metadata } from "next";
import { CheckCircle2, Calendar, TrendingUp } from "lucide-react";
import { getPageBySlug, getPublishedRoadmap } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { FadeIn } from "@/components/FadeIn";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("roadmap");
  return {
    title: page?.seoTitle || "United Pakistan Strategic Roadmap",
    description: page?.seoDescription || "",
  };
}

function computePercent(current: string, target: string): number {
  const cNum = parseFloat(current.replace(/[^0-9.]/g, ""));
  const tNum = parseFloat(target.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(cNum) || !Number.isFinite(tNum) || tNum <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((cNum / tNum) * 100)));
}

export default async function RoadmapPage() {
  const [page, phases] = await Promise.all([
    getPageBySlug("roadmap"),
    getPublishedRoadmap(),
  ]);

  const c = (page?.content || {}) as {
    activeNow?: string;
    keyGoals?: string;
    progress?: string;
    target?: string;
    timeline?: string;
  };

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Strategic Vision"}
        title={page?.heroTitle || "Our"}
        accent={page?.heroAccent || "Roadmap"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      {/* Quick Timeline Overview Strip */}
      <section className="bg-[var(--c-surface)] border-b border-[var(--c-hairline)] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="eyebrow-rule mb-6">{c.timeline || "Full Timeline"}</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {phases.map((p) => {
              const active = p.phaseStatus === "active";
              return (
                <a
                  key={p.id}
                  href={`#phase-${p.phaseNumber}`}
                  className={`p-5 border transition-colors block ${
                    active
                      ? "bg-[var(--c-ink)] text-white border-[var(--c-text)]"
                      : "bg-[var(--c-paper)] text-[var(--c-text)] border-[var(--c-hairline)] hover:border-[var(--c-brand)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.2em]">
                    <span className={active ? "text-[var(--c-accent2-light)]" : "text-[var(--c-accent2-deep)]"}>
                      {p.phaseLabel}
                    </span>
                    <span className={active ? "text-white/75" : "text-[var(--c-muted)]"}>
                      {p.period}
                    </span>
                  </div>
                  <div className="font-display text-xl font-semibold mt-1.5">
                    {p.title}
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Detailed Phases */}
      <section className="py-20 bg-[var(--c-paper)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {phases.map((phase, idx) => {
            const isActive = phase.phaseStatus === "active";
            return (
              <FadeIn key={phase.id} delay={idx * 0.05}>
                <article
                  id={`phase-${phase.phaseNumber}`}
                  className={`scroll-mt-28 bg-[var(--c-surface)] border ${
                    isActive
                      ? "border-[var(--c-text)] shadow-[0_14px_40px_rgba(11,11,11,0.1)]"
                      : "border-[var(--c-hairline)]"
                  } overflow-hidden`}
                >
                  {/* Header Strip */}
                  <div
                    className={`p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-5 ${
                      isActive
                        ? "bg-[var(--c-ink)] text-white"
                        : "bg-[var(--c-paper)]/80 border-b border-[var(--c-hairline)] text-[var(--c-text)]"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-3 mb-2">
                        <span
                          className={`text-xs font-bold uppercase tracking-[0.22em] ${
                            isActive ? "text-[var(--c-accent2-light)]" : "text-[var(--c-accent2-deep)]"
                          }`}
                        >
                          {phase.phaseLabel}
                        </span>
                        {isActive && (
                          <span className="px-3 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.18em]">
                            {c.activeNow || "● Active Now"}
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                        {phase.title}
                      </h2>
                      <p
                        className={`mt-2 text-sm sm:text-base max-w-2xl ${
                          isActive ? "text-white/80" : "text-[var(--c-muted)]"
                        }`}
                      >
                        {phase.summary}
                      </p>
                    </div>
                    <div
                      className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] shrink-0 self-start md:self-center border ${
                        isActive
                          ? "border-[var(--c-brand)]/50 text-[var(--c-accent2-light)] bg-white/5"
                          : "border-[var(--c-hairline)] bg-[var(--c-surface)] text-[var(--c-text)]"
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 text-[var(--c-brand)]" />
                      {phase.period}
                    </div>
                  </div>

                  {/* Body: Goals + KPIs */}
                  <div className="p-7 sm:p-10 grid lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-7">
                      <h3 className="eyebrow-rule mb-5">{c.keyGoals || "Key Goals"}</h3>
                      <ul className="space-y-3.5">
                        {(phase.goals || []).map((goal) => (
                          <li key={goal} className="flex items-start gap-3">
                            <CheckCircle2
                              className={`w-5 h-5 shrink-0 mt-0.5 ${
                                isActive ? "text-[var(--c-brand)]" : "text-[var(--c-brand)]"
                              }`}
                            />
                            <span className="text-sm sm:text-[15px] text-[var(--c-muted)] leading-relaxed">
                              {goal}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="lg:col-span-5">
                      <h3 className="eyebrow-rule mb-5">
                        <TrendingUp className="w-3.5 h-3.5 text-[var(--c-brand)] -ml-1" />
                        {c.progress || "Progress Indicators"}
                      </h3>
                      <div className="space-y-5">
                        {(phase.kpis || []).map((kpi) => {
                          const pct = computePercent(kpi.current, kpi.target);
                          return (
                            <div
                              key={kpi.label}
                              className="p-4 bg-[var(--c-paper)] border border-[var(--c-hairline)]"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--c-text)] mb-2">
                                <span>{kpi.label}</span>
                                <span className="text-[var(--c-accent2-deep)] font-bold">
                                  {kpi.current} / {kpi.target}
                                </span>
                              </div>
                              <div className="h-2 w-full bg-[var(--c-hairline)] overflow-hidden">
                                <div
                                  className="h-full bg-[var(--c-ink)] transition-all duration-700"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </article>
              </FadeIn>
            );
          })}
        </div>
      </section>
    </>
  );
}
