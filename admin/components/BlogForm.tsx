"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/apiClient";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { BlogPreview } from "@/components/BlogPreview";
import { ImageUploadField } from "@/components/ImageUploadField";
import { RichTextEditor } from "@/components/RichTextEditor";
import { BLOG_CATEGORIES } from "@/lib/types";
import type { BlogDto, BlogStatus } from "@/lib/types";

const UPLOAD_PATH = "/api/blogs/upload-image";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none";
const labelClass = "mb-1 block text-sm font-medium text-slate-700";
const hintClass = "mt-1 text-xs text-slate-400";
const primaryButtonClass = "bg-slate-900 text-white hover:bg-slate-700";
const secondaryButtonClass = "border border-slate-300 text-slate-700 hover:bg-slate-100";

function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150);
}

function today(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

async function uploadImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);
  const result = await apiClient.post<{ ok: true; data: { url: string } }>(UPLOAD_PATH, formData);
  return result.data.url;
}

export function BlogForm({ mode, initial }: { mode: "create" | "edit"; initial?: BlogDto }) {
  const router = useRouter();
  const confirm = useConfirm();
  const showToast = useToast();

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  // The slug follows the title until it's edited by hand; a saved blog's URL never changes by itself.
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [shortDescription, setShortDescription] = useState(initial?.shortDescription ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(initial?.imageUrl ?? null);
  const [mobileImageUrl, setMobileImageUrl] = useState<string | null>(initial?.mobileImageUrl ?? null);
  const [imageAlt, setImageAlt] = useState(initial?.imageAlt ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [authorName, setAuthorName] = useState(initial?.authorName ?? "");
  const [publishDate, setPublishDate] = useState(initial ? initial.publishDate ?? "" : today());
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "");
  const [status, setStatus] = useState<BlogStatus>(initial?.status ?? "draft");

  const [previewing, setPreviewing] = useState(false);
  const [submitting, setSubmitting] = useState<BlogStatus | null>(null);
  const [error, setError] = useState("");
  const [slugError, setSlugError] = useState("");
  const slugInputRef = useRef<HTMLInputElement>(null);

  const closePreview = useCallback(() => setPreviewing(false), []);

  const save = async (nextStatus: BlogStatus) => {
    if (submitting) return;
    setError("");
    setSlugError("");

    if (initial?.status === "published" && nextStatus === "draft") {
      const ok = await confirm({
        title: "Unpublish this blog?",
        description: "Saving it as a draft removes it from the public website until you publish it again.",
        confirmLabel: "Save as draft",
      });
      if (!ok) return;
    }

    const body = {
      title,
      slug,
      category,
      shortDescription,
      imageUrl,
      mobileImageUrl,
      imageAlt,
      content,
      authorName,
      publishDate,
      seoTitle,
      seoDescription,
      status: nextStatus,
    };

    setStatus(nextStatus);
    setSubmitting(nextStatus);
    try {
      if (mode === "create") {
        await apiClient.post("/api/blogs", body);
      } else {
        await apiClient.put(`/api/blogs/${initial!.id}`, body);
      }
      showToast(nextStatus === "published" ? "Blog published." : "Draft saved.");
      router.push("/dashboard/blogs");
      router.refresh();
    } catch (err) {
      // 409: another blog already has this slug — point at the field, not just the page bottom.
      if (err instanceof ApiError && err.status === 409) {
        setSlugError(err.message);
        slugInputRef.current?.focus();
      }
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setSubmitting(null);
    }
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div>
        <label htmlFor="title" className={labelClass}>
          Blog title
        </label>
        <input
          id="title"
          type="text"
          maxLength={255}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugEdited) {
              setSlug(slugify(e.target.value));
              setSlugError("");
            }
          }}
          className={inputClass}
        />
      </div>

      <div className="mt-4">
        <label htmlFor="slug" className={labelClass}>
          URL slug
        </label>
        <div
          className={`flex items-center rounded-lg border ${
            slugError ? "border-red-500" : "border-slate-300 focus-within:border-slate-500"
          }`}
        >
          <span className="shrink-0 pl-3 text-sm text-slate-400">/blogs/</span>
          <input
            id="slug"
            ref={slugInputRef}
            aria-invalid={Boolean(slugError)}
            aria-describedby="slug-note"
            type="text"
            maxLength={150}
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setSlugEdited(e.target.value !== "");
              setSlugError("");
            }}
            onBlur={() => setSlug(slugify(slug || title))}
            className="w-full min-w-0 rounded-lg py-2 pr-3 text-sm focus:outline-none"
          />
        </div>
        <p id="slug-note" className={slugError ? "mt-1 text-xs text-red-600" : hintClass}>
          {slugError ||
            (initial?.status === "published"
              ? "Changing this breaks links people have already shared."
              : "Created from the title. Each blog needs its own slug.")}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className={labelClass}>
            Category
          </label>
          <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
            <option value="">Choose a category</option>
            {BLOG_CATEGORIES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="authorName" className={labelClass}>
            Author name
          </label>
          <input
            id="authorName"
            type="text"
            maxLength={191}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="shortDescription" className={labelClass}>
          Short description
        </label>
        <textarea
          id="shortDescription"
          rows={3}
          maxLength={500}
          value={shortDescription}
          onChange={(e) => setShortDescription(e.target.value)}
          className={`${inputClass} resize-none`}
        />
        <p className={hintClass}>Shown on the blog cards. One or two sentences work best.</p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ImageUploadField
          label="Featured image (desktop)"
          value={imageUrl}
          onChange={setImageUrl}
          dimensionHint="1600 × 900px (landscape)"
          aspectRatio={16 / 9}
          uploadPath={UPLOAD_PATH}
        />
        <div>
          <ImageUploadField
            label="Featured image (mobile)"
            value={mobileImageUrl}
            onChange={setMobileImageUrl}
            dimensionHint="800 × 450px (landscape)"
            aspectRatio={16 / 9}
            uploadPath={UPLOAD_PATH}
          />
          <p className={hintClass}>Optional. If empty, phones show the desktop image.</p>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="imageAlt" className={labelClass}>
          Image alt text <span className="font-normal text-slate-400">(used for both images)</span>
        </label>
        <input
          id="imageAlt"
          type="text"
          maxLength={255}
          value={imageAlt}
          onChange={(e) => setImageAlt(e.target.value)}
          placeholder="e.g. Child practising speech sounds with a therapist"
          className={inputClass}
        />
      </div>

      <div className="mt-4">
        <p className={labelClass}>Blog content</p>
        <RichTextEditor value={content} onChange={setContent} uploadImage={uploadImage} />
      </div>

      <div className="mt-4">
        <label htmlFor="seoTitle" className={labelClass}>
          SEO meta title
        </label>
        <input
          id="seoTitle"
          type="text"
          maxLength={255}
          value={seoTitle}
          onChange={(e) => setSeoTitle(e.target.value)}
          className={inputClass}
        />
        <p className={hintClass}>{seoTitle.length} characters — aim for up to 60.</p>
      </div>

      <div className="mt-4">
        <label htmlFor="seoDescription" className={labelClass}>
          SEO meta description
        </label>
        <textarea
          id="seoDescription"
          rows={3}
          maxLength={500}
          value={seoDescription}
          onChange={(e) => setSeoDescription(e.target.value)}
          className={`${inputClass} resize-none`}
        />
        <p className={hintClass}>{seoDescription.length} characters — aim for up to 160.</p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="publishDate" className={labelClass}>
            Publish date
          </label>
          <input
            id="publishDate"
            type="date"
            value={publishDate}
            onChange={(e) => setPublishDate(e.target.value)}
            className={inputClass}
          />
          <p className={hintClass}>The date shown on the blog. It goes live as soon as you publish.</p>
        </div>
        <div>
          <label htmlFor="status" className={labelClass}>
            Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as BlogStatus)}
            className={inputClass}
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
          <p className={hintClass}>Applied when you save with the highlighted button below.</p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => save("draft")}
          disabled={submitting !== null}
          className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${
            status === "draft" ? primaryButtonClass : secondaryButtonClass
          }`}
        >
          {submitting === "draft" ? "Saving…" : "Save Draft"}
        </button>
        <button
          type="button"
          onClick={() => setPreviewing(true)}
          className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${secondaryButtonClass}`}
        >
          Preview
        </button>
        <button
          type="button"
          onClick={() => save("published")}
          disabled={submitting !== null}
          className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${
            status === "published" ? primaryButtonClass : secondaryButtonClass
          }`}
        >
          {submitting === "published" ? "Publishing…" : "Publish"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/dashboard/blogs")}
          className="rounded-lg px-5 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>

      {previewing && (
        <BlogPreview
          blog={{ title, category, imageUrl, mobileImageUrl, imageAlt, content }}
          onClose={closePreview}
        />
      )}
    </form>
  );
}
