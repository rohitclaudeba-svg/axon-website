import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BlogImage } from "@/components/ui/BlogImage";
import { formatBlogDate, type BlogSummary } from "@/lib/blogs";
import { cn } from "@/lib/cn";

interface BlogCardProps {
  blog: BlogSummary;
  /** Lays the card out side by side on large screens. */
  featured?: boolean;
  /** Loads the image straight away — for a card visible when the page opens. */
  priority?: boolean;
}

export function BlogCard({ blog, featured = false, priority = false }: BlogCardProps) {
  return (
    <Link
      href={`/blogs/${blog.slug}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm shadow-navy/5 transition-all duration-300 hover:-translate-y-1 hover:border-teal/40 hover:shadow-xl hover:shadow-navy/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary",
        featured && "lg:grid lg:grid-cols-[5fr_6fr]"
      )}
    >
      {/* Beside the text on large screens, the featured image fills whatever height the text needs. */}
      <div
        className={cn(
          "relative aspect-video w-full overflow-hidden bg-light-blue",
          featured && "lg:aspect-auto lg:h-full lg:min-h-[330px]"
        )}
      >
        <BlogImage
          blog={blog}
          priority={priority}
          sizes={
            featured ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          }
          className="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      </div>

      <div className={cn("flex flex-1 flex-col", featured ? "p-6 sm:p-8 lg:justify-center lg:px-10" : "p-5 sm:p-6")}>
        <span className="self-start rounded-full bg-light-blue px-3 py-1 font-heading text-xs font-semibold text-primary">
          {blog.category}
        </span>
        <h3
          className={cn(
            "mt-3.5 break-words font-heading text-navy",
            featured
              ? "text-2xl font-bold !leading-snug lg:text-[1.75rem]"
              : "line-clamp-2 text-lg font-semibold !leading-snug"
          )}
        >
          {blog.title}
        </h3>
        <p
          className={cn(
            "mt-2.5 line-clamp-3 break-words leading-relaxed text-navy/75",
            featured ? "text-base" : "text-sm"
          )}
        >
          {blog.shortDescription}
        </p>
        <div className={cn(featured ? "mt-6" : "mt-auto pt-5")}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-navy/10 pt-4">
            {blog.publishDate && (
              <time dateTime={blog.publishDate} className="text-sm text-navy/70">
                {formatBlogDate(blog.publishDate)}
              </time>
            )}
            <span className="inline-flex items-center gap-1.5 font-heading text-sm font-semibold text-primary">
              Read More
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
