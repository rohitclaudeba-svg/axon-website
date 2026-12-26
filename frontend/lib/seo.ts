import type { Metadata } from "next";
import { nap } from "@/content/nap";

interface BuildMetadataInput {
  title: string;
  description: string;
  path: string;
  ogImage?: string;
  noIndex?: boolean;
  /** Marks the page as an article (blog posts) and adds its dates and author to the OG tags. */
  article?: { publishedTime?: string; modifiedTime?: string; author: string };
}

/**
 * Single source of truth for page-level SEO metadata (spec §1.1, §1.4).
 * Every page should call this from its `generateMetadata` export rather than
 * hand-rolling title/description/canonical/OG tags.
 */
export function buildMetadata({
  title,
  description,
  path,
  ogImage = "/brand/axon-logo.png",
  noIndex = false,
  article,
}: BuildMetadataInput): Metadata {
  const url = new URL(path, nap.siteUrl).toString();

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: nap.brandName,
      images: [{ url: ogImage }],
      locale: "en_IN",
      ...(article
        ? {
            type: "article",
            publishedTime: article.publishedTime,
            modifiedTime: article.modifiedTime,
            authors: [article.author],
          }
        : { type: "website" }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
  };
}
