import Image, { getImageProps } from "next/image";
import type { BlogSummary } from "@/lib/blogs";
import { cn } from "@/lib/cn";

/** Fills its (relative, sized) parent with a blog's featured image, or its mobile image on phones. */
export function BlogImage({
  blog,
  sizes,
  priority = false,
  className,
}: {
  blog: Pick<BlogSummary, "imageUrl" | "mobileImageUrl" | "imageAlt">;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!blog.imageUrl) return null;

  const props = {
    alt: blog.imageAlt,
    fill: true,
    sizes,
    priority,
    className: cn("object-cover", className),
  };

  if (!blog.mobileImageUrl) return <Image {...props} alt={props.alt} src={blog.imageUrl} />;

  // <picture> makes the browser download only the image it's going to show.
  const { props: desktop } = getImageProps({ ...props, src: blog.imageUrl });
  const { props: mobile } = getImageProps({ ...props, src: blog.mobileImageUrl });
  return (
    <picture>
      <source media="(max-width: 639px)" srcSet={mobile.srcSet} sizes={mobile.sizes} />
      <img {...desktop} alt={props.alt} />
    </picture>
  );
}
