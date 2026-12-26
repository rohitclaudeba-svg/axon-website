import { BlogForm } from "@/components/BlogForm";

export default function NewBlogPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">Add New Blog</h1>
      <p className="mt-1 text-sm text-slate-500">Save a draft at any time — only published blogs appear on the website.</p>

      <div className="mt-6">
        <BlogForm mode="create" />
      </div>
    </div>
  );
}
