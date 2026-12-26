// These pages were renamed to end in "-thiruvallur". Search results and shared
// links still use the old URLs, so keep sending them to the new ones.
const renamedPages = {
  services: [
    "speech-therapy",
    "occupational-therapy",
    "physiotherapy",
    "special-education",
    "behavioral-therapy",
    "social-communication-groups",
    "school-readiness",
    "play-groups",
  ],
  rehabilitation: [
    "pediatric-rehabilitation",
    "neurological-rehabilitation",
    "orthopedic-musculoskeletal-rehabilitation",
    "geriatric-rehabilitation",
  ],
};

// Pages that were removed, sent to the closest remaining page.
const removedPages = {
  "/about/approach": "/about",
  "/about/why-choose-axon": "/about",
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    const renamed = Object.entries(renamedPages).flatMap(([section, slugs]) =>
      slugs.map((slug) => ({
        source: `/${section}/${slug}`,
        destination: `/${section}/${slug}-thiruvallur`,
        permanent: true,
      }))
    );
    const removed = Object.entries(removedPages).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
    return [...renamed, ...removed];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "4000",
      },
      {
        protocol: "https",
        hostname: "api.axonrehabilitation.com",
      },
    ],
    // Admin-uploaded banners/photos can be any image format, including SVG —
    // next/image blocks SVGs by default (they can carry embedded scripts).
    // These uploads only ever come from an authenticated admin, so it's safe
    // to allow them; the CSP still prevents any embedded script from running
    // and forces the browser to download rather than navigate to the file.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
