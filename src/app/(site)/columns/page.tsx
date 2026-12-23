import type { Metadata } from "next";
import { getPageBySlug, getPublishedColumns } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { ColumnsClient } from "@/components/ColumnsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ article?: string }>;
}): Promise<Metadata> {
  const [page, cols, sp] = await Promise.all([
    getPageBySlug("columns"),
    getPublishedColumns(),
    searchParams,
  ]);
  const article = sp.article ? cols.find((c) => c.slug === sp.article) : undefined;
  if (!article) {
    return {
      title: page?.seoTitle || "United Pakistan Columns",
      description: page?.seoDescription || "",
    };
  }
  const title = article.seoTitle || `${article.title} — United Pakistan`;
  const description = article.seoDescription || article.excerpt;
  const robots = article.robots || "index,follow";
  const canonical = article.canonicalUrl || `/columns?article=${article.slug}`;
  return {
    title,
    description,
    keywords: article.focusKeyword || undefined,
    robots: { index: robots.includes("index") && !robots.startsWith("noindex"), follow: robots.includes("follow") && !robots.includes("nofollow") },
    alternates: { canonical },
    openGraph: {
      title,
      description,
      images: article.ogImage ? [{ url: article.ogImage }] : article.imageUrl ? [{ url: article.imageUrl }] : undefined,
      type: "article",
    },
  };
}

export default async function ColumnsPage({
  searchParams,
}: {
  searchParams: Promise<{ article?: string }>;
}) {
  const [page, cols, sp] = await Promise.all([
    getPageBySlug("columns"),
    getPublishedColumns(),
    searchParams,
  ]);
  const c = (page?.content || {}) as { readArticle?: string };

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "Voices of the Movement"}
        title={page?.heroTitle || "Opinion"}
        accent={page?.heroAccent || "Columns"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />
      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ColumnsClient
            columns={cols}
            initialSlug={sp.article}
            readArticleLabel={c.readArticle || "Read Article"}
          />
        </div>
      </section>
    </>
  );
}
