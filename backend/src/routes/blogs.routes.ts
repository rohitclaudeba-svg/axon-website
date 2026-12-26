import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { uploadBlogImage } from "../middleware/upload";
import {
  listPublicBlogsHandler,
  getPublicBlogHandler,
  listBlogsHandler,
  getBlogHandler,
  createBlogHandler,
  updateBlogHandler,
  deleteBlogHandler,
  uploadBlogImageHandler,
} from "../controllers/blogs.controller";
import { asyncHandler } from "../utils/asyncHandler";

export const blogsRouter = Router();

// Public — only ever return published blogs.
blogsRouter.get("/blogs", asyncHandler(listPublicBlogsHandler));
blogsRouter.get("/blogs/public/:slug", asyncHandler(getPublicBlogHandler));

// Admin-only — includes drafts.
blogsRouter.get("/blogs/all", requireAuth, asyncHandler(listBlogsHandler));
blogsRouter.post("/blogs/upload-image", requireAuth, uploadBlogImage, asyncHandler(uploadBlogImageHandler));
blogsRouter.get("/blogs/:id", requireAuth, asyncHandler(getBlogHandler));
blogsRouter.post("/blogs", requireAuth, asyncHandler(createBlogHandler));
blogsRouter.put("/blogs/:id", requireAuth, asyncHandler(updateBlogHandler));
blogsRouter.delete("/blogs/:id", requireAuth, asyncHandler(deleteBlogHandler));
