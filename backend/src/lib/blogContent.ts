import sanitizeHtml from "sanitize-html";

const WORDS_PER_MINUTE = 200;

/**
 * Reduces editor HTML to the formatting the blog supports. Content pasted from
 * Word or other websites arrives full of inline styles, and possibly scripts —
 * neither should reach the public site.
 */
export function sanitizeBlogContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["h2", "h3", "h4", "p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "blockquote", "a", "img"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "loading"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https"] },
    transformTags: {
      // The blog title is the page's only <h1>.
      h1: "h2",
      div: "p",
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          href: attribs.href ?? "",
          ...(/^https?:/i.test(attribs.href ?? "") ? { target: "_blank", rel: "noopener noreferrer" } : {}),
        },
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: { src: attribs.src ?? "", alt: attribs.alt ?? "", loading: "lazy" },
      }),
    },
    exclusiveFilter: (frame) => frame.tag === "img" && !frame.attribs.src,
  }).trim();
}

function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|\u00a0/g, " ")
    .trim();
}

export function hasBlogContent(html: string): boolean {
  return plainText(html).length > 0;
}

export function readingTimeMinutes(html: string): number {
  const words = plainText(html).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
