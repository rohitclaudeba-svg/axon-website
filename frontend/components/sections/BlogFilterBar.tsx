"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { blogListHref, blogSorts, DEFAULT_BLOG_SORT, parseBlogSort, type BlogListParams, type BlogSort } from "@/lib/blogList";
import { cn } from "@/lib/cn";

const fieldClasses =
  "h-11 w-full rounded-full border border-navy/15 bg-off-white text-base text-navy transition-shadow placeholder:text-navy/55 focus:border-teal focus:outline-none focus:ring-4 focus:ring-teal/15 sm:text-sm";

export function BlogFilterBar({
  categories,
  q,
  category,
  sort,
}: {
  categories: string[];
  q: string;
  category: string;
  sort: BlogSort;
}) {
  const router = useRouter();
  const activeCount = Number(Boolean(category)) + Number(sort !== DEFAULT_BLOG_SORT);
  // Starts open when a filter is already applied, so the visitor can see which.
  const [isOpen, setIsOpen] = useState(activeCount > 0);

  const update = (changes: BlogListParams) =>
    router.push(blogListHref({ q, category, sort, ...changes }), { scroll: false });

  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-navy/10 bg-white p-4 shadow-sm shadow-navy/5">
      <form
        action="/blogs"
        method="get"
        role="search"
        className="relative min-w-0 flex-1 lg:max-w-sm"
        onSubmit={(event) => {
          event.preventDefault();
          update({ q: String(new FormData(event.currentTarget).get("q") ?? "").trim() });
        }}
      >
        <input
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          maxLength={100}
          placeholder="Search blogs"
          aria-label="Search blogs"
          className={cn(fieldClasses, "pl-5 pr-12")}
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute inset-y-0 right-1 flex w-10 items-center justify-center text-primary"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      {/* Left of the Filter button on large screens, on their own row below it on smaller ones. */}
      <div
        id="blog-filters"
        className={cn(
          "order-last w-full grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-[1fr_1fr_auto] lg:order-none lg:ml-auto lg:w-[32rem]",
          isOpen ? "grid" : "hidden"
        )}
      >
        <FilterSelect label="Category" value={category} onChange={(value) => update({ category: value })}>
          <option value="">All Categories</option>
          {/* A category from an old link may have no blogs any more. */}
          {(category && !categories.includes(category) ? [category, ...categories] : categories).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Sort by" value={sort} onChange={(value) => update({ sort: parseBlogSort(value) })}>
          {blogSorts.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </FilterSelect>
        <button
          type="button"
          disabled={activeCount === 0 && !q}
          onClick={() => router.push("/blogs", { scroll: false })}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-navy/15 px-4 font-heading text-sm font-semibold text-primary transition-colors duration-200 hover:border-teal/50 hover:bg-light-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50 min-[420px]:col-span-2 sm:col-span-1"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
      </div>

      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="blog-filters"
        onClick={() => setIsOpen((open) => !open)}
        className={cn(
          "inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-5 font-heading text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          !isOpen && "lg:ml-auto",
          isOpen || activeCount > 0
            ? "border-primary bg-primary text-white"
            : "border-navy/15 bg-off-white text-primary hover:border-teal/50 hover:bg-light-blue"
        )}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        Filter
        {activeCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs text-primary">
            {activeCount}
            <span className="sr-only"> applied</span>
          </span>
        )}
      </button>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-w-0">
      {/* Uncontrolled, so the choice shows at once while the new list loads. */}
      <select
        key={value}
        aria-label={label}
        defaultValue={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(fieldClasses, "cursor-pointer appearance-none truncate pl-5 pr-10")}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
        aria-hidden="true"
      />
    </div>
  );
}
