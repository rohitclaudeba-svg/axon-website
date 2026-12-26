"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiClient, ApiError } from "@/lib/apiClient";
import { useConfirm } from "@/components/ConfirmDialog";
import { Pagination } from "@/components/Pagination";
import { PencilIcon, TrashIcon } from "@/components/icons";
import { formatDate } from "@/lib/formatDate";
import type { BlogPage, BlogStatus } from "@/lib/types";

export default function BlogsPage() {
  const confirm = useConfirm();
  const [result, setResult] = useState<BlogPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  // `query` is what's applied; `search` is only what's typed so far.
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BlogStatus | "">("");
  const [page, setPage] = useState(1);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (query) params.set("q", query);
      if (statusFilter) params.set("status", statusFilter);
      const response = await apiClient.get<{ ok: true; data: BlogPage }>(`/api/blogs/all?${params.toString()}`);
      setResult(response.data);
      // Deleting the last blog on a page leaves it empty — step back.
      if (page > response.data.pageCount) setPage(response.data.pageCount);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load blogs.");
    } finally {
      setLoading(false);
    }
  }, [page, query, statusFilter]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(search.trim());
    setPage(1);
  };

  const onClear = () => {
    setSearch("");
    setQuery("");
    setStatusFilter("");
    setPage(1);
  };

  const onDelete = async (id: number, title: string) => {
    const ok = await confirm({ title: "Delete this blog?", description: `“${title}” can't be recovered.` });
    if (!ok) return;

    try {
      await apiClient.del(`/api/blogs/${id}`);
      await loadItems();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete blog.");
    }
  };

  const items = result?.items ?? [];
  const filtered = Boolean(query || statusFilter);

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Blogs</h1>
          <p className="mt-1 text-sm text-slate-500">Published blogs appear on the public site&apos;s Blogs page.</p>
        </div>
        <Link
          href="/dashboard/blogs/new"
          className="shrink-0 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
        >
          + Add New Blog
        </Link>
      </div>

      <form onSubmit={onSearchSubmit} className="mt-6 flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-auto">
          <label htmlFor="search" className="mb-1 block text-xs font-medium text-slate-500">
            Search
          </label>
          <input
            id="search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Title or category"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none sm:w-56"
          />
        </div>
        <div>
          <label htmlFor="status" className="mb-1 block text-xs font-medium text-slate-500">
            Status
          </label>
          <select
            id="status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as BlogStatus | "");
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
        >
          Search
        </button>
        {(search || filtered) && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            Clear
          </button>
        )}
      </form>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {loading && !result ? (
        <p className="mt-8 text-sm text-slate-500">Loading…</p>
      ) : items.length === 0 ? (
        !error && (
          <p className="mt-8 text-sm text-slate-500">
            {filtered ? "No blogs match your search." : "No blogs yet — click Add New Blog to write one."}
          </p>
        )
      ) : (
        <>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Image</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Published date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3">
                      <div className="relative h-12 w-20 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                        {item.imageUrl && (
                          <Image src={item.imageUrl} alt={item.imageAlt} fill className="object-cover" unoptimized />
                        )}
                      </div>
                    </td>
                    <td className="max-w-xs px-4 py-3 font-medium text-slate-800">
                      <span className="line-clamp-2">{item.title}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.category || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatDate(item.publishDate)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          item.status === "published" ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {item.status === "published" ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link
                          href={`/dashboard/blogs/${item.id}/edit`}
                          aria-label="Edit"
                          title="Edit"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id, item.title)}
                          aria-label="Delete"
                          title="Delete"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-red-600 transition-colors hover:bg-red-50 hover:text-red-800"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={page} pageCount={result?.pageCount ?? 1} onChange={setPage} />
        </>
      )}
    </div>
  );
}
