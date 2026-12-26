import type { Metadata } from "next";
import { GalleryGrid } from "@/components/sections/GalleryGrid";
import { CTASection } from "@/components/sections/CTASection";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Section } from "@/components/ui/Section";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo";
import { webPageSchema } from "@/lib/schema";

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: "Gallery",
    description: "A look inside AXON Multi-Rehabilitation Centre.",
    path: "/gallery",
  });
}

export default function GalleryPage() {
  return (
    <>
      <JsonLd
        data={webPageSchema({
          name: "Gallery",
          description: "Photos from AXON Multi-Rehabilitation Centre.",
          path: "/gallery",
        })}
      />
      <Section className="!pt-8 sm:!pt-10">
        <Breadcrumbs items={[{ name: "Gallery", path: "/gallery" }]} />
        <GalleryGrid
          heading={
            <>
              <h1 className="text-3xl font-bold text-navy sm:text-4xl">A look inside AXON</h1>
              <p className="mt-2 text-base text-navy/70 sm:text-lg">
                A look at our centre, our team and our therapy spaces.
              </p>
            </>
          }
        />
      </Section>
      <CTASection />
    </>
  );
}
