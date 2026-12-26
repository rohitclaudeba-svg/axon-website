import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogCard } from "@/components/sections/BlogCard";
import { CTASection } from "@/components/sections/CTASection";
import { BlogImage } from "@/components/ui/BlogImage";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { Section, SectionHeading } from "@/components/ui/Section";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/ui/AnimatedReveal";
import { JsonLd } from "@/components/seo/JsonLd";
import { getBlog } from "@/lib/blogs";
import { buildMetadata } from "@/lib/seo";
import { articleSchema } from "@/lib/schema";
import { trimBlankHtml } from "@/lib/trimBlankHtml";

// Blogs are admin-managed: a new one works at /blogs/<slug> without a rebuild.
export const dynamic = "force-dynamic";

// Mirrored by the admin's preview (admin/components/BlogPreview.tsx).
const contentClass =
  "break-words text-lg leading-relaxed text-navy/75 [&_a]:text-primary [&_a]:underline [&_blockquote]:my-6 [&_blockquote]:border-l-4 [&_blockquote]:border-teal [&_blockquote]:pl-5 [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-navy [&_h3]:mb-2 [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-navy [&_h4]:mb-2 [&_h4]:mt-6 [&_h4]:font-semibold [&_h4]:text-navy [&_img]:my-6 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-2xl [&_li]:pl-1 [&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-6 [&_p]:mb-5 [&_strong]:font-semibold [&_strong]:text-navy [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const blog = await getBlog(params.slug);
  if (!blog) return {};

  return buildMetadata({
    title: blog.seoTitle || blog.title,
    description: blog.seoDescription || blog.shortDescription,
    path: `/blogs/${blog.slug}`,
    ogImage: blog.imageUrl ?? undefined,
    article: {
      publishedTime: blog.publishDate ?? undefined,
      modifiedTime: blog.updatedAt,
      author: blog.authorName,
    },
  });
}

export default async function BlogDetailPage({ params }: { params: { slug: string } }) {
  const blog = await getBlog(params.slug);
  if (!blog) notFound();

  const path = `/blogs/${blog.slug}`;

  return (
    <>
      <JsonLd data={articleSchema(blog, path)} />

      <article className="bg-off-white pb-14 pt-8 sm:pb-20 sm:pt-12">
        <Container>
          <div className="mx-auto max-w-4xl">
            <Reveal>
              <Breadcrumbs
                items={[
                  { name: "Blogs", path: "/blogs" },
                  { name: blog.title, path },
                ]}
              />
              <span className="mt-8 inline-block rounded-full bg-light-blue px-4 py-1.5 font-heading text-sm font-semibold text-primary">
                {blog.category}
              </span>
              <h1 className="mt-4 break-words text-3xl font-bold leading-tight text-navy sm:text-4xl lg:text-5xl">
                {blog.title}
              </h1>
            </Reveal>

            {blog.imageUrl && (
              <Reveal delay={0.1} className="mt-8">
                <div className="relative aspect-video w-full overflow-hidden rounded-3xl bg-light-blue shadow-xl shadow-navy/15">
                  <BlogImage blog={blog} priority sizes="(min-width: 960px) 896px, 100vw" />
                </div>
              </Reveal>
            )}

            <div className="mx-auto mt-10 max-w-3xl">
              {/* The backend reduces this HTML to a small set of safe tags when the blog is saved. */}
              <div className={contentClass} dangerouslySetInnerHTML={{ __html: trimBlankHtml(blog.content) }} />
            </div>
          </div>
        </Container>
      </article>

      {blog.related.length > 0 && (
        <Section tone="tint">
          <SectionHeading eyebrow="Keep reading" title="Related blogs" />
          <StaggerGroup className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {blog.related.map((item) => (
              <StaggerItem key={item.id} className="min-w-0">
                <BlogCard blog={item} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        </Section>
      )}

      <CTASection />
    </>
  );
}
