import type { Metadata } from "next";
import { getPageBySlug, getPublishedBooks } from "@/lib/cms-data";
import { PageHero } from "@/components/PageHero";
import { BooksClient } from "@/components/BooksClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug("books");
  return {
    title: page?.seoTitle || "United Pakistan Books",
    description: page?.seoDescription || "",
  };
}

export default async function BooksPage() {
  const [page, books] = await Promise.all([
    getPageBySlug("books"),
    getPublishedBooks(),
  ]);

  const c = (page?.content || {}) as {
    featured?: string;
    readMore?: string;
    buyNow?: string;
  };

  return (
    <>
      <PageHero
        eyebrow={page?.heroTag || "The Library"}
        title={page?.heroTitle || "Movement"}
        accent={page?.heroAccent || "Books"}
        subtitle={page?.heroSubtitle}
        image={page?.heroImage || undefined}
      />
      <section className="py-16 sm:py-24 bg-[var(--c-paper)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <BooksClient
            books={books}
            labels={{
              featured: c.featured || "Featured",
              readMore: c.readMore || "Read Excerpt",
              buyNow: c.buyNow || "Get a Copy",
            }}
          />
        </div>
      </section>
    </>
  );
}
