import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getPageBySlug, getPublishedVideos, getVisibleSocialLinks } from "@/lib/cms-data";
import { VideoShowcase } from "@/components/VideoShowcase";
import { PageHero } from "@/components/PageHero";
import { SocialIcon } from "@/components/SocialIcon";
import { FadeIn } from "@/components/FadeIn";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("social");
  return {
    title: page?.seoTitle || "United Pakistan on Social Media",
    description: page?.seoDescription || "",
  };
}

export default async function SocialPage() {
  const [page, socials, videos] = await Promise.all([
    getPageBySlug("social"),
    getVisibleSocialLinks(),
    getPublishedVideos(),
  ]);
  const channelUrl = socials.find((item) => item.platform === "youtube")?.url;

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Stay Connected"}
        title={page?.heroTitle || "Social"}
        accent={page?.heroAccent || "Media"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />

      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          {socials.map((item, idx) => (
            <FadeIn key={item.id} delay={idx * 0.05}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${item.label} in a new tab`}
                className="group flex items-center justify-between gap-5 p-6 sm:p-8 bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] hover:bg-[var(--c-ink)] transition-all duration-300 shadow-[0_4px_20px_rgba(11,11,11,0.03)]"
              >
                <div className="flex items-center gap-5 min-w-0">
                  <div className="w-14 h-14 bg-[var(--c-ink)] text-white group-hover:bg-[var(--c-brand)] flex items-center justify-center shrink-0 transition-colors group-hover:text-[var(--c-on-brand)]">
                    <SocialIcon platform={item.platform} className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-3xl font-semibold text-[var(--c-text)] group-hover:text-white transition-colors">
                      {item.label}
                    </h2>
                    <p className="text-xs font-semibold tracking-wider text-[var(--c-accent2-deep)] group-hover:text-[var(--c-accent2-light)] mt-1 truncate">
                      {item.handle || item.url}
                    </p>
                  </div>
                </div>
                <div className="w-11 h-11 border border-[var(--c-hairline)] group-hover:border-[var(--c-brand)] flex items-center justify-center text-[var(--c-text)] group-hover:text-[var(--c-brand)] shrink-0 transition-colors">
                  <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </a>
            </FadeIn>
          ))}
        </div>
      </section>
      {videos.length > 0 && (
        <section className="pb-20 sm:pb-24 bg-[var(--c-paper)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="eyebrow-rule mb-4">Watch &amp; Listen</div>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--c-text)] leading-[1.06] mb-10">
              Podcast{" "}
              <span className="italic text-[var(--c-accent2-deep)] font-normal">Videos</span>
            </h2>
            <VideoShowcase videos={videos} channelUrl={channelUrl} showEmpty={false} />
          </div>
        </section>
      )}
    </>
  );
}
