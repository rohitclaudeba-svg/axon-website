import type { Response } from "express";
import type { AuthedRequest } from "../middleware/requireAuth";
import {
  listPublishedBlogs,
  getPublishedBlog,
  listBlogs,
  getBlog,
  createBlog,
  editBlog,
  removeBlog,
  saveBlogImage,
  BlogImageError,
  BlogSlugTakenError,
} from "../services/blogs.service";
import { saveBlogSchema, listBlogsQuerySchema, listPublicBlogsQuerySchema } from "../validators/blogs";

export async function listPublicBlogsHandler(req: AuthedRequest, res: Response) {
  const parsedQuery = listPublicBlogsQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return res.status(422).json({ ok: false, errors: parsedQuery.error.flatten().fieldErrors });
  }

  res.json({ ok: true, data: await listPublishedBlogs(parsedQuery.data) });
}

export async function getPublicBlogHandler(req: AuthedRequest, res: Response) {
  const item = await getPublishedBlog(req.params.slug);
  if (!item) {
    return res.status(404).json({ ok: false, error: "Blog not found" });
  }
  res.json({ ok: true, data: item });
}

export async function listBlogsHandler(req: AuthedRequest, res: Response) {
  const parsedQuery = listBlogsQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return res.status(422).json({ ok: false, errors: parsedQuery.error.flatten().fieldErrors });
  }

  res.json({ ok: true, data: await listBlogs(parsedQuery.data) });
}

export async function getBlogHandler(req: AuthedRequest, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, error: "Invalid blog id" });
  }

  const item = await getBlog(id);
  if (!item) {
    return res.status(404).json({ ok: false, error: "Blog not found" });
  }
  res.json({ ok: true, data: item });
}

export async function createBlogHandler(req: AuthedRequest, res: Response) {
  const parsed = saveBlogSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, errors: parsed.error.flatten().fieldErrors });
  }

  try {
    const item = await createBlog(parsed.data);
    res.status(201).json({ ok: true, data: item });
  } catch (err) {
    if (err instanceof BlogSlugTakenError) {
      return res.status(409).json({ ok: false, error: err.message });
    }
    throw err;
  }
}

export async function updateBlogHandler(req: AuthedRequest, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, error: "Invalid blog id" });
  }

  const parsed = saveBlogSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, errors: parsed.error.flatten().fieldErrors });
  }

  try {
    const item = await editBlog(id, parsed.data);
    if (!item) {
      return res.status(404).json({ ok: false, error: "Blog not found" });
    }
    res.json({ ok: true, data: item });
  } catch (err) {
    if (err instanceof BlogSlugTakenError) {
      return res.status(409).json({ ok: false, error: err.message });
    }
    throw err;
  }
}

export async function deleteBlogHandler(req: AuthedRequest, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ ok: false, error: "Invalid blog id" });
  }

  const removed = await removeBlog(id);
  if (!removed) {
    return res.status(404).json({ ok: false, error: "Blog not found" });
  }
  res.json({ ok: true });
}

export async function uploadBlogImageHandler(req: AuthedRequest, res: Response) {
  if (!req.file) {
    return res.status(422).json({ ok: false, error: "Please attach an image." });
  }

  try {
    const url = await saveBlogImage(req.file.buffer);
    res.status(201).json({ ok: true, data: { url } });
  } catch (err) {
    if (err instanceof BlogImageError) {
      return res.status(422).json({ ok: false, error: err.message });
    }
    throw err;
  }
}
