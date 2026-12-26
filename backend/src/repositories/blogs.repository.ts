import { pool } from "../config/db";
import type { RowDataPacket, ResultSetHeader } from "mysql2";

export type BlogStatus = "draft" | "published";

export interface BlogRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  category: string;
  short_description: string;
  image_filename: string | null;
  mobile_image_filename: string | null;
  image_alt: string;
  content: string;
  author_name: string;
  publish_date: string | null;
  seo_title: string;
  seo_description: string;
  status: BlogStatus;
  created_at: string;
  updated_at: string;
}

export interface BlogFilters {
  status?: BlogStatus;
  category?: string;
  q?: string;
  excludeId?: number;
}

const MAX_SEARCH_WORDS = 10;

// Everything a visitor can read on the blog. HTML tags are stripped from the
// article, so searching "strong" or "image" doesn't match its markup.
const searchableText =
  "CONCAT_WS(' ', title, category, short_description, author_name, REGEXP_REPLACE(content, '<[^>]*>|&nbsp;', ' '))";

function buildWhere(filters: BlogFilters): { where: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters.status) {
    clauses.push("status = ?");
    params.push(filters.status);
  }
  if (filters.category) {
    clauses.push("category = ?");
    params.push(filters.category);
  }
  if (filters.q) {
    // Every word has to appear somewhere in the blog, in any order.
    for (const word of filters.q.split(/\s+/).filter(Boolean).slice(0, MAX_SEARCH_WORDS)) {
      clauses.push(`${searchableText} LIKE ?`);
      params.push(`%${word.replace(/[\\%_]/g, "\\$&")}%`);
    }
  }
  if (filters.excludeId) {
    clauses.push("id <> ?");
    params.push(filters.excludeId);
  }

  return { where: clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

export const blogSorts = ["newest", "oldest", "title"] as const;
export type BlogSort = (typeof blogSorts)[number];

// Drafts may have no publish date yet — sort those by when they were created.
const sortDate = "COALESCE(publish_date, DATE(created_at))";
const orderBy: Record<BlogSort, string> = {
  newest: `${sortDate} DESC, id DESC`,
  oldest: `${sortDate} ASC, id ASC`,
  title: "title ASC, id ASC",
};

export async function findBlogs(
  filters: BlogFilters,
  limit: number,
  offset: number,
  sort: BlogSort = "newest"
): Promise<BlogRow[]> {
  const { where, params } = buildWhere(filters);
  const [rows] = await pool.query<BlogRow[]>(
    `SELECT * FROM blogs ${where} ORDER BY ${orderBy[sort]} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return rows;
}

export async function countBlogs(filters: BlogFilters): Promise<number> {
  const { where, params } = buildWhere(filters);
  const [rows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS count FROM blogs ${where}`, params);
  return rows[0].count as number;
}

export async function findPublishedBlogCategories(): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT DISTINCT category FROM blogs WHERE status = 'published' ORDER BY category ASC"
  );
  return rows.map((row) => row.category as string);
}

/** Same-category blogs first, then the newest from other categories. */
export async function findRelatedBlogs(blog: BlogRow, limit: number): Promise<BlogRow[]> {
  const [rows] = await pool.query<BlogRow[]>(
    `SELECT * FROM blogs WHERE status = 'published' AND id <> ?
     ORDER BY (category = ?) DESC, publish_date DESC, id DESC LIMIT ?`,
    [blog.id, blog.category, limit]
  );
  return rows;
}

export async function findBlogById(id: number): Promise<BlogRow | null> {
  const [rows] = await pool.query<BlogRow[]>("SELECT * FROM blogs WHERE id = ? LIMIT 1", [id]);
  return rows[0] ?? null;
}

export async function findBlogBySlug(slug: string): Promise<BlogRow | null> {
  const [rows] = await pool.query<BlogRow[]>("SELECT * FROM blogs WHERE slug = ? LIMIT 1", [slug]);
  return rows[0] ?? null;
}

/** True if any blog uses this image, as its featured or mobile image or inside its content. */
export async function isBlogImageUsed(filename: string): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id FROM blogs WHERE image_filename = ? OR mobile_image_filename = ? OR INSTR(content, ?) > 0 LIMIT 1",
    [filename, filename, filename]
  );
  return rows.length > 0;
}

export interface BlogData {
  slug: string;
  title: string;
  category: string;
  shortDescription: string;
  imageFilename: string | null;
  mobileImageFilename: string | null;
  imageAlt: string;
  content: string;
  authorName: string;
  publishDate: string | null;
  seoTitle: string;
  seoDescription: string;
  status: BlogStatus;
}

function toValues(data: BlogData): unknown[] {
  return [
    data.slug,
    data.title,
    data.category,
    data.shortDescription,
    data.imageFilename,
    data.mobileImageFilename,
    data.imageAlt,
    data.content,
    data.authorName,
    data.publishDate,
    data.seoTitle,
    data.seoDescription,
    data.status,
  ];
}

export async function insertBlog(data: BlogData): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO blogs
      (slug, title, category, short_description, image_filename, mobile_image_filename, image_alt, content, author_name,
       publish_date, seo_title, seo_description, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    toValues(data)
  );
  return result.insertId;
}

export async function updateBlog(id: number, data: BlogData): Promise<void> {
  await pool.query(
    `UPDATE blogs SET
      slug = ?, title = ?, category = ?, short_description = ?, image_filename = ?, mobile_image_filename = ?, image_alt = ?, content = ?,
      author_name = ?, publish_date = ?, seo_title = ?, seo_description = ?, status = ?
     WHERE id = ?`,
    [...toValues(data), id]
  );
}

export async function deleteBlog(id: number): Promise<void> {
  await pool.query("DELETE FROM blogs WHERE id = ?", [id]);
}
