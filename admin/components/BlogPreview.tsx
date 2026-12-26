"use client";

import { useEffect } from "react";

export interface BlogPreviewData {
  title: string;
  category: string;
  imageUrl: string | null;
  mobileImageUrl: string | null;
  imageAlt: string;
  content: string;
}

// Mirrors the article styles in frontend/app/blogs/[slug]/page.tsx.
const contentClass =
  "mt-8 break-words text-lg leading-relaxed text-[#2C4875]/80 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-[#2C4875] [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-[#2C4875] [&_img]:my-6 [&_img]:max-w-full [&_img]:rounded-2xl [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6";

/** Full-screen look at the blog as currently typed — nothing is saved. */
export function BlogPreview({ blog, onClose }: { blog: BlogPreviewData; onClose: () => void }) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Blog preview" className="fixed inset-0 z-50 overflow-y-auto bg-[#F8FAFC]">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">
          Preview <span className="font-normal text-slate-500">— not saved yet</span>
        </p>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Close preview
        </button>
      </div>

      <article className="mx-auto max-w-3xl px-5 py-10">
        {blog.category && (
          <span className="rounded-full bg-[#E3F2FB] px-3 py-1 text-xs font-semibold text-[#2C4875]">{blog.category}</span>
        )}
        <h1 className="mt-4 break-words text-3xl font-bold text-[#2C4875] sm:text-4xl">{blog.title || "Untitled blog"}</h1>
        {blog.imageUrl && (
          <picture>
            {blog.mobileImageUrl && <source media="(max-width: 639px)" srcSet={blog.mobileImageUrl} />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={blog.imageUrl} alt={blog.imageAlt} className="mt-8 aspect-video w-full rounded-3xl object-cover" />
          </picture>
        )}
        {/* The admin's own unsaved content, shown back to them. */}
        <div className={contentClass} dangerouslySetInnerHTML={{ __html: blog.content }} />
      </article>
    </div>
  );
}
