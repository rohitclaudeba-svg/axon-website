import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  findBlogs,
  countBlogs,
  findPublishedBlogCategories,
  findRelatedBlogs,
  findBlogById,
  findBlogBySlug,
  isBlogImageUsed,
  insertBlog,
  updateBlog,
  deleteBlog,
  type BlogData,
  type BlogFilters,
  type BlogSort,
  type BlogRow,
  type BlogStatus,
} from "../repositories/blogs.repository";
import { env } from "../config/env";
import { readingTimeMinutes } from "../lib/blogContent";
import { blogsDir } from "../middleware/upload";
import type { SaveBlogInput } from "../validators/blogs";

const ADMIN_PAGE_SIZE = 10;
const RELATED_COUNT = 3;
const MAX_IMAGE_WIDTH = 1600;

const UPLOADS_PATH = "/uploads/blogs/";
const UPLOADS_URL = `${env.PUBLIC_API_URL}${UPLOADS_PATH}`;

export interface BlogSummaryDto {
  id: number;
  slug: string;
  title: string;
  category: string;
  shortDescription: string;
  imageUrl: string | null;
  /** Shown instead of imageUrl on phones; null means phones use imageUrl too. */
  mobileImageUrl: string | null;
  imageAlt: string;
  authorName: string;
  publishDate: string | null;
  status: BlogStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BlogDto extends BlogSummaryDto {
  content: string;
  seoTitle: string;
  seoDescription: string;
  readingMinutes: number;
}

export interface BlogPage {
  items: BlogSummaryDto[];
  page: number;
  pageCount: number;
  total: number;
}

function toSummaryDto(row: BlogRow): BlogSummaryDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    shortDescription: row.short_description,
    imageUrl: row.image_filename ? `${UPLOADS_URL}${row.image_filename}` : null,
    mobileImageUrl: row.mobile_image_filename ? `${UPLOADS_URL}${row.mobile_image_filename}` : null,
    imageAlt: row.image_alt,
    authorName: row.author_name,
    publishDate: row.publish_date,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toDto(row: BlogRow): BlogDto {
  return {
    ...toSummaryDto(row),
    // Stored without the API's domain, so content survives a domain change.
    content: row.content.replaceAll(`src="${UPLOADS_PATH}`, `src="${UPLOADS_URL}`),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    readingMinutes: readingTimeMinutes(row.content),
  };
}

async function loadPage(
  filters: BlogFilters,
  page: number,
  pageSize: number,
  sort?: BlogSort
): Promise<BlogPage> {
  const [rows, total] = await Promise.all([
    findBlogs(filters, pageSize, (page - 1) * pageSize, sort),
    countBlogs(filters),
  ]);
  return { items: rows.map(toSummaryDto), page, pageCount: Math.max(1, Math.ceil(total / pageSize)), total };
}

export async function listPublishedBlogs(query: {
  q?: string;
  category?: string;
  sort?: BlogSort;
  page: number;
  limit: number;
  exclude?: number;
}): Promise<BlogPage & { categories: string[] }> {
  const [result, categories] = await Promise.all([
    loadPage(
      { status: "published", q: query.q, category: query.category, excludeId: query.exclude },
      query.page,
      query.limit,
      query.sort
    ),
    findPublishedBlogCategories(),
  ]);
  return { ...result, categories };
}

export async function getPublishedBlog(slug: string): Promise<(BlogDto & { related: BlogSummaryDto[] }) | null> {
  const row = await findBlogBySlug(slug);
  if (!row || row.status !== "published") return null;
  const related = await findRelatedBlogs(row, RELATED_COUNT);
  return { ...toDto(row), related: related.map(toSummaryDto) };
}

export async function listBlogs(query: { q?: string; status?: BlogStatus; page: number }): Promise<BlogPage> {
  return loadPage({ q: query.q, status: query.status }, query.page, ADMIN_PAGE_SIZE);
}

export async function getBlog(id: number): Promise<BlogDto | null> {
  const row = await findBlogById(id);
  return row ? toDto(row) : null;
}

function slugify(text: string): string {
  return (
    text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 150)
      .replace(/-+$/, "") || "blog"
  );
}

export class BlogSlugTakenError extends Error {
  constructor(slug: string) {
    super(`The URL slug "${slug}" is already used by another blog. Please enter a different one.`);
  }
}

/** Two blogs can't share a URL — drafts count too, since they may be published later. */
async function requireFreeSlug(text: string, ownId?: number): Promise<string> {
  const slug = slugify(text);
  const existing = await findBlogBySlug(slug);
  if (existing && existing.id !== ownId) throw new BlogSlugTakenError(slug);
  return slug;
}

/** Covers two saves racing each other: the check above passes for both, but the database only accepts one. */
function rethrowSlugConflict(err: unknown, slug: string): never {
  if ((err as { code?: string }).code === "ER_DUP_ENTRY") throw new BlogSlugTakenError(slug);
  throw err;
}

async function toBlogData(input: SaveBlogInput, ownId?: number): Promise<BlogData> {
  return {
    slug: await requireFreeSlug(input.slug || input.title, ownId),
    title: input.title,
    category: input.category,
    shortDescription: input.shortDescription,
    imageFilename: input.imageUrl ? path.posix.basename(input.imageUrl) : null,
    mobileImageFilename: input.mobileImageUrl ? path.posix.basename(input.mobileImageUrl) : null,
    imageAlt: input.imageAlt,
    content: input.content.replaceAll(`src="${UPLOADS_URL}`, `src="${UPLOADS_PATH}`),
    authorName: input.authorName,
    publishDate: input.publishDate || null,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    status: input.status,
  };
}

function imageFilenames(row: BlogRow): string[] {
  const inContent = [...row.content.matchAll(/src="\/uploads\/blogs\/([\w-]+\.webp)"/g)].map((match) => match[1]);
  const uploads = [row.image_filename, row.mobile_image_filename].filter((name): name is string => Boolean(name));
  return [...new Set([...uploads, ...inContent])];
}

/** Deletes image files from an earlier version of a blog that no blog uses any more. */
async function deleteUnusedImages(filenames: string[]): Promise<void> {
  for (const filename of filenames) {
    if (await isBlogImageUsed(filename)) continue;
    await fs.promises.unlink(path.join(blogsDir, path.basename(filename))).catch(() => {
      // Already gone / never existed — nothing more to do.
    });
  }
}

export async function createBlog(input: SaveBlogInput): Promise<BlogDto> {
  const data = await toBlogData(input);
  const id = await insertBlog(data).catch((err) => rethrowSlugConflict(err, data.slug));
  const row = await findBlogById(id);
  if (!row) throw new Error("Failed to load newly created blog");
  return toDto(row);
}

export async function editBlog(id: number, input: SaveBlogInput): Promise<BlogDto | null> {
  const existing = await findBlogById(id);
  if (!existing) return null;

  const data = await toBlogData(input, id);
  await updateBlog(id, data).catch((err) => rethrowSlugConflict(err, data.slug));
  await deleteUnusedImages(imageFilenames(existing));

  const row = await findBlogById(id);
  return row ? toDto(row) : null;
}

export async function removeBlog(id: number): Promise<boolean> {
  const row = await findBlogById(id);
  if (!row) return false;

  await deleteBlog(id);
  await deleteUnusedImages(imageFilenames(row));
  return true;
}

export class BlogImageError extends Error {
  constructor() {
    super("This image couldn't be read. Please upload a JPG, PNG or WebP file.");
  }
}

/** Resizes and converts an uploaded image to WebP, saves it, and returns its public URL. */
export async function saveBlogImage(buffer: Buffer): Promise<string> {
  let optimised: Buffer;
  try {
    optimised = await sharp(buffer)
      .rotate() // applies the phone camera's orientation before metadata is dropped
      .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new BlogImageError();
  }

  const filename = `${crypto.randomUUID()}.webp`;
  await fs.promises.writeFile(path.join(blogsDir, filename), optimised);
  return `${UPLOADS_URL}${filename}`;
}
