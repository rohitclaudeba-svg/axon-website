export const blogSorts = [
  { value: "newest", label: "Latest Articles" },
  { value: "oldest", label: "Oldest Articles" },
  { value: "title", label: "Title (A to Z)" },
] as const;

export type BlogSort = (typeof blogSorts)[number]["value"];

export const DEFAULT_BLOG_SORT: BlogSort = "newest";

export function parseBlogSort(value: string): BlogSort {
  return blogSorts.find((sort) => sort.value === value)?.value ?? DEFAULT_BLOG_SORT;
}

export interface BlogListParams {
  q?: string;
  category?: string;
  sort?: BlogSort;
  page?: number;
}

export function blogListHref({ q, category, sort = DEFAULT_BLOG_SORT, page = 1 }: BlogListParams): string {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  if (sort !== DEFAULT_BLOG_SORT) params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/blogs${query ? `?${query}` : ""}`;
}
