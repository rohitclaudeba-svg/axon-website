import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { BlogCard } from "@/components/sections/BlogCard";
import { BlogFilterBar } from "@/components/sections/BlogFilterBar";
import { CTASection } from "@/components/sections/CTASection";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Section } from "@/components/ui/Section";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/ui/AnimatedReveal";
import { JsonLd } from "@/components/seo/JsonLd";
import { blogListHref, DEFAULT_BLOG_SORT, parseBlogSort } from "@/lib/blogList";
import { getBlogs } from "@/lib/blogs";
import { buildMetadata } from "@/lib/seo";
import { webPageSchema } from "@/lib/schema";
import { cn } from "@/lib/cn";

type SearchParams = Record<string, string | string[] | undefined>;

const PAGE_SIZE = 9;
const description =
  "Practical guidance on therapy, rehabilitation and child development from the team at AXON Multi-Rehabilitation Centre.";

function parseParams(searchParams: SearchParams) {
  const text = (value: string | string[] | undefined) => (typeof value === "string" ? value.trim().slice(0, 100) : "");
  const page = Number(text(searchParams.page));
  return {
    q: text(searchParams.q),
    category: text(searchParams.category),
    sort: parseBlogSort(text(searchParams.sort)),
    page: Number.isInteger(page) && page > 0 && page <= 100_000 ? page : 1,
  };
}

export function generateMetadata({ searchParams }: { searchParams: SearchParams }): Metadata {
  const { q, category, sort, page } = parseParams(searchParams);
  return buildMetadata({
    title: page > 1 ? `Blogs — Page ${page}` : "Blogs",
    description,
    path: blogListHref({ page }),
    // Filtered views repeat the main list, so only the plain pages are indexed.
    noIndex: Boolean(q || category || sort !== DEFAULT_BLOG_SORT),
  });
}

function ListHeading({ eyebrow, title, note }: { eyebrow: string; title: string; note?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        <p className="font-heading text-sm font-semibold uppercase tracking-wide text-teal">{eyebrow}</p>
        <h2 className="mt-1.5 text-2xl font-bold text-navy sm:text-3xl">{title}</h2>
      </div>
      {note && <p className="min-w-0 break-words text-sm text-navy/70">{note}</p>}
    </div>
  );
}

export default async function BlogsPage({ searchParams }: { searchParams: SearchParams }) {
  const { q, category, sort, page } = parseParams(searchParams);
  const filtered = Boolean(q || category);

  // The newest blog is featured, and left out of the list below it, unless the
  // visitor has filtered or re-sorted the list.
  const isDefaultOrder = sort === DEFAULT_BLOG_SORT;
  const newest = filtered || !isDefaultOrder ? null : ((await getBlogs({ limit: 1 }))?.items[0] ?? null);
  const result = await getBlogs({ q, category, sort, page, limit: PAGE_SIZE, exclude: newest?.id });
  const featured = page === 1 ? newest : null;
  const items = result?.items ?? [];
  const categories = result?.categories ?? [];

  const chipClass = (active: boolean) =>
    cn(
      "inline-flex min-h-10 items-center rounded-full border px-4 py-2 font-heading text-sm font-semibold transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
      active
        ? "border-primary bg-primary text-white shadow-md shadow-primary/25"
        : "border-navy/10 bg-off-white text-navy/75 hover:border-teal/50 hover:bg-light-blue hover:text-primary"
    );

  return (
    <>
      <JsonLd data={webPageSchema({ name: "Blogs", description, path: "/blogs" })} />

      {/* Not shown on the page — kept for search engines and screen readers. */}
      <h1 className="sr-only">Blogs</h1>

      <Section className="!pt-8 sm:!pt-10">
        <Breadcrumbs items={[{ name: "Blogs", path: "/blogs" }]} />

        {categories.length > 0 && (
          <BlogFilterBar categories={categories} q={q} category={category} sort={sort} />
        )}

        {featured && (
          <div className="mt-10 sm:mt-12">
            <ListHeading eyebrow="Featured" title="Latest from AXON" />
            <Reveal>
              <BlogCard blog={featured} featured priority />
            </Reveal>
          </div>
        )}

        {items.length > 0 ? (
          <div className={featured ? "mt-14 sm:mt-16" : "mt-10 sm:mt-12"}>
            <ListHeading
              eyebrow={category || "Explore"}
              title={isDefaultOrder ? "Latest Articles" : "All Articles"}
              note={q ? `${result?.total} ${result?.total === 1 ? "result" : "results"} for “${q}”` : undefined}
            />
            <StaggerGroup
              key={blogListHref({ q, category, sort, page })}
              className="grid grid-cols-1 gap-6 lg:gap-8"
            >
              {items.map((blog, index) => (
                <StaggerItem key={blog.id} className="min-w-0">
                  <BlogCard blog={blog} featured priority={!featured && index === 0} />
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        ) : (
          !featured && (
            <div className="mt-10 rounded-2xl border border-navy/10 bg-white px-6 py-14 text-center shadow-sm shadow-navy/5">
              {filtered && result && (
                <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-light-blue text-primary">
                  <SearchX className="h-6 w-6" aria-hidden="true" />
                </span>
              )}
              <p className="font-heading text-lg font-semibold text-navy">
                {!result
                  ? "We couldn't load our blogs just now. Please try again in a moment."
                  : filtered
                    ? q
                      ? `No blogs match “${q}”${category ? ` in ${category}` : ""}.`
                      : `No blogs in ${category} yet.`
                    : "Our first articles are on their way. Please check back soon."}
              </p>
              {filtered && (
                <Link href="/blogs" className={cn(chipClass(false), "mt-5")}>
                  View all blogs
                </Link>
              )}
            </div>
          )
        )}

        {result && result.pageCount > 1 && (
          <nav aria-label="Blog pages" className="mt-12 sm:mt-14 flex items-center justify-center gap-3">
            {page > 1 && (
              <Link href={blogListHref({ q, category, sort, page: page - 1 })} rel="prev" className={chipClass(false)}>
                Previous
              </Link>
            )}
            <span className="text-sm text-navy/65">
              Page {page} of {result.pageCount}
            </span>
            {page < result.pageCount && (
              <Link href={blogListHref({ q, category, sort, page: page + 1 })} rel="next" className={chipClass(false)}>
                Next
              </Link>
            )}
          </nav>
        )}
      </Section>

      <CTASection />
    </>
  );
}
