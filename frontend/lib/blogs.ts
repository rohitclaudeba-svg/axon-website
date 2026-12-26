import { cache } from "react";
import type { BlogSort } from "@/lib/blogList";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export interface BlogSummary {
  id: number;
  slug: string;
  title: string;
  category: string;
  shortDescription: string;
  imageUrl: string | null;
  /** Shown instead of imageUrl on phones, when the admin has uploaded one. */
  mobileImageUrl: string | null;
  imageAlt: string;
  authorName: string;
  publishDate: string | null;
  updatedAt: string;
}

export interface BlogDetail extends BlogSummary {
  content: string;
  seoTitle: string;
  seoDescription: string;
  readingMinutes: number;
  related: BlogSummary[];
}

export interface BlogPageData {
  items: BlogSummary[];
  page: number;
  pageCount: number;
  total: number;
  /** Categories that have at least one published blog. */
  categories: string[];
}

export interface BlogQuery {
  q?: string;
  category?: string;
  sort?: BlogSort;
  page?: number;
  limit?: number;
  exclude?: number;
}

/**
 * Published blogs, newest first unless `sort` says otherwise. Always fetched fresh, so publishing or
 * unpublishing in the admin takes effect on the next page load. Returns null
 * if the backend is unreachable.
 */
export async function getBlogs(query: BlogQuery = {}): Promise<BlogPageData | null> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, String(value));
  }
  try {
    const res = await fetch(`${API_BASE_URL}/api/blogs?${params.toString()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok: boolean; data: BlogPageData };
    return json.ok ? json.data : null;
  } catch {
    return null;
  }
}

/** Every published blog, for the sitemap. */
export async function getAllBlogs(): Promise<BlogSummary[]> {
  const blogs: BlogSummary[] = [];
  let pageCount = 1;
  for (let page = 1; page <= pageCount; page++) {
    const result = await getBlogs({ page, limit: 100 });
    if (!result) break;
    blogs.push(...result.items);
    pageCount = result.pageCount;
  }
  return blogs;
}

/** cache() lets generateMetadata and the page share one request. */
export const getBlog = cache(async (slug: string): Promise<BlogDetail | null> => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/blogs/public/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok: boolean; data: BlogDetail };
    return json.ok ? json.data : null;
  } catch {
    return null;
  }
});

/** "2026-12-26" -> "26 December 2026" */
export function formatBlogDate(date: string | null): string {
  if (!date) return "";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
