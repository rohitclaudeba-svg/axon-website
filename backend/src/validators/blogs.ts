import { z } from "zod";
import { BLOG_CATEGORIES } from "../lib/blogCategories";
import { hasBlogContent, sanitizeBlogContent } from "../lib/blogContent";
import { blogSorts } from "../repositories/blogs.repository";

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// A draft only needs a title, so unfinished work can always be saved.
// Publishing requires everything the public page shows.
export const saveBlogSchema = z
  .object({
    title: z.string().trim().min(1, "Please enter a blog title").max(255, "Blog title is too long"),
    slug: z.string().trim().max(191, "URL slug is too long").optional().default(""),
    category: z.enum(BLOG_CATEGORIES, "Please choose a category").or(z.literal("")).optional().default(""),
    shortDescription: z.string().trim().max(500, "Short description must be 500 characters or fewer").optional().default(""),
    imageUrl: z.string().trim().nullable().optional().default(null),
    mobileImageUrl: z.string().trim().nullable().optional().default(null),
    imageAlt: z.string().trim().max(255, "Image alt text is too long").optional().default(""),
    content: z.string().max(1_000_000, "Blog content is too long").optional().default("").transform(sanitizeBlogContent),
    authorName: z.string().trim().max(191, "Author name is too long").optional().default(""),
    publishDate: z
      .string()
      .trim()
      .refine((value) => value === "" || (/^\d{4}-\d{2}-\d{2}$/.test(value) && isRealDate(value)), "Please choose a valid publish date")
      .optional()
      .default(""),
    seoTitle: z.string().trim().max(255, "SEO meta title is too long").optional().default(""),
    seoDescription: z.string().trim().max(500, "SEO meta description is too long").optional().default(""),
    status: z.enum(["draft", "published"]),
  })
  .superRefine((data, ctx) => {
    if (data.status !== "published") return;

    const required: [keyof typeof data, boolean, string][] = [
      ["category", Boolean(data.category), "Please choose a category"],
      ["shortDescription", Boolean(data.shortDescription), "Please enter a short description"],
      ["imageUrl", Boolean(data.imageUrl), "Please upload a featured image"],
      ["imageAlt", Boolean(data.imageAlt), "Please enter the image alt text"],
      ["content", hasBlogContent(data.content), "Please write the blog content"],
      ["authorName", Boolean(data.authorName), "Please enter the author name"],
      ["publishDate", Boolean(data.publishDate), "Please choose a publish date"],
      ["seoTitle", Boolean(data.seoTitle), "Please enter the SEO meta title"],
      ["seoDescription", Boolean(data.seoDescription), "Please enter the SEO meta description"],
    ];
    for (const [field, filled, message] of required) {
      if (!filled) ctx.addIssue({ code: "custom", path: [field], message });
    }
  });

export type SaveBlogInput = z.infer<typeof saveBlogSchema>;

const pageSchema = z.coerce.number().int().min(1).max(100_000).optional().default(1);

export const listPublicBlogsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  sort: z.enum(blogSorts).optional(),
  page: pageSchema,
  limit: z.coerce.number().int().min(1).max(100).optional().default(9),
  // Leaves out the blog already shown in the featured section.
  exclude: z.coerce.number().int().optional(),
});

export const listBlogsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["draft", "published"]).optional(),
  page: pageSchema,
});
