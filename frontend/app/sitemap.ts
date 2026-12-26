import type { MetadataRoute } from "next";
import { services } from "@/content/services";
import { programs } from "@/content/programs";
import { nap } from "@/content/nap";
import { getPageVisibility, hiddenPagePaths } from "@/lib/pageVisibility";
import { getAllBlogs } from "@/lib/blogs";

const staticRoutes = [
  "",
  "/about",
  "/about/approach",
  "/about/why-choose-axon",
  "/our-team",
  "/services",
  "/rehabilitation",
  "/conditions",
  "/gallery",
  "/testimonials",
  "/blogs",
  "/contact",
  "/book-appointment",
  "/careers",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const dynamicRoutes = [
    ...services.map((service) => `/services/${service.slug}`),
    ...programs.map((program) => `/rehabilitation/${program.slug}`),
  ];
  const [pageVisibility, blogs] = await Promise.all([getPageVisibility(), getAllBlogs()]);
  const hiddenPaths = hiddenPagePaths(pageVisibility);

  const pages: MetadataRoute.Sitemap = [...staticRoutes, ...dynamicRoutes].filter((path) => !hiddenPaths.includes(path)).map((path) => ({
    url: new URL(path, nap.siteUrl).toString(),
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));

  const blogPages: MetadataRoute.Sitemap = blogs.map((blog) => ({
    url: new URL(`/blogs/${blog.slug}`, nap.siteUrl).toString(),
    lastModified: new Date(blog.updatedAt),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...pages, ...blogPages];
}
