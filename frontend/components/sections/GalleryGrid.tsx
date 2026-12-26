"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight, Expand, Images, LayoutGrid, Play, Video, type LucideIcon } from "lucide-react";
import { StaggerGroup, StaggerItem } from "@/components/ui/AnimatedReveal";
import { cn } from "@/lib/cn";

type GalleryItem =
  | { type: "image"; src: string; alt: string; caption: string }
  | { type: "video"; youtubeId: string; title: string };

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

// Photos and videos are both fully admin-managed now (see the Gallery module
// in /admin) — no hardcoded static list here anymore, so add/delete in the
// admin panel actually changes the live site. This is deliberately separate
// from the Video Testimonials module — those videos only appear on the
// Testimonials page, not here.
interface UploadedGalleryItem {
  id: number;
  type: "image" | "video";
  src: string | null;
  youtubeId: string | null;
  title: string | null;
  description: string;
}

type Filter = "all" | "image" | "video";

const filters: { label: string; value: Filter; icon: LucideIcon }[] = [
  { label: "All", value: "all", icon: LayoutGrid },
  { label: "Photos", value: "image", icon: Images },
  { label: "Videos", value: "video", icon: Video },
];

type Shape = "small" | "tall" | "big";

// Each block of shapes fills a complete rectangle, so the mosaic never leaves
// holes however many items the admin uploads.
const mobileBlocks: Shape[][] = [
  ["big", "small", "small"],
  ["tall", "small", "small"],
  ["small", "tall", "small"],
];
const desktopBlocks: Shape[][] = [
  ["big", "small", "small", "small", "small"],
  ["tall", "big", "tall"],
  ["small", "small", "big", "small", "small"],
];

function getMobileShapes(count: number): Shape[] {
  const shapes: Shape[] = [];
  for (let i = 0; count - shapes.length >= 3; i++) shapes.push(...mobileBlocks[i % mobileBlocks.length]);
  const rest = count - shapes.length;
  if (rest === 1) shapes.push("big");
  if (rest === 2) shapes.push("small", "small");
  return shapes;
}

function getDesktopShapes(count: number): Shape[] {
  const shapes: Shape[] = [];
  for (let i = 0; shapes.length < count; i++) {
    const rest = count - shapes.length;
    if (rest === 1) shapes.push("big");
    else if (rest === 2) shapes.push("big", "big");
    else if (rest === 4) shapes.push("small", "small", "small", "small");
    // A five-item block here would strand a single item on the last row.
    else if (rest === 3 || rest === 6) shapes.push(...desktopBlocks[1]);
    else shapes.push(...desktopBlocks[i % desktopBlocks.length]);
  }
  return shapes;
}

const mobileShapeClasses: Record<Shape, string> = {
  small: "aspect-square",
  tall: "row-span-2",
  big: "col-span-2 aspect-square",
};
const desktopShapeClasses: Record<Shape, string> = {
  small: "md:col-span-1 md:row-span-1 md:aspect-square",
  tall: "md:col-span-1 md:row-span-2 md:aspect-auto",
  big: "md:col-span-2 md:row-span-2 md:aspect-square",
};

/** `heading` sits beside the All / Photos / Videos switch. */
export function GalleryGrid({ heading }: { heading: ReactNode }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [uploadedItems, setUploadedItems] = useState<UploadedGalleryItem[]>([]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/gallery`)
      .then((res) => res.json())
      .then((json: { ok: boolean; data: UploadedGalleryItem[] }) => {
        if (json.ok) setUploadedItems(json.data);
      })
      .catch(() => {
        // Backend unreachable — the grid just stays empty.
      });
  }, []);

  const galleryItems = useMemo<GalleryItem[]>(() => {
    const allImages: GalleryItem[] = uploadedItems
      .filter((item) => item.type === "image" && item.src)
      .map((item) => ({
        type: "image",
        src: item.src as string,
        alt: item.description || "AXON Multi-Rehabilitation Centre — photo",
        caption: item.description,
      }));
    const allVideos: GalleryItem[] = uploadedItems
      .filter((item) => item.type === "video" && item.youtubeId)
      .map((item) => ({
        type: "video",
        youtubeId: item.youtubeId as string,
        title: item.title || "AXON video",
      }));

    // Videos are placed after the first half of the photos, so they sit in the middle of the grid.
    const midpoint = Math.ceil(allImages.length / 2);
    return [...allImages.slice(0, midpoint), ...allVideos, ...allImages.slice(midpoint)];
  }, [uploadedItems]);

  const visibleItems = filter === "all" ? galleryItems : galleryItems.filter((item) => item.type === filter);

  // The Videos tab uses even, small tiles; the mosaic would blow up a short list.
  const isVideosOnly = filter === "video";
  const smallShapes = visibleItems.map((): Shape => "small");
  const mobileShapes = isVideosOnly ? smallShapes : getMobileShapes(visibleItems.length);
  const desktopShapes = isVideosOnly ? smallShapes : getDesktopShapes(visibleItems.length);

  const showPrev = () =>
    setActiveIndex((prev) => (prev === null ? null : (prev - 1 + visibleItems.length) % visibleItems.length));
  const showNext = () =>
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % visibleItems.length));

  const active = activeIndex !== null ? visibleItems[activeIndex] : null;
  const activeCaption = active && (active.type === "image" ? active.caption : active.title);
  const isOpen = activeIndex !== null;
  const itemCount = visibleItems.length;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowLeft")
        setActiveIndex((prev) => (prev === null ? null : (prev - 1 + itemCount) % itemCount));
      if (event.key === "ArrowRight") setActiveIndex((prev) => (prev === null ? null : (prev + 1) % itemCount));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, itemCount]);

  return (
    <>
      <div className="mb-6 mt-5 flex flex-col gap-5 border-b border-navy/10 pb-6 md:mb-8 md:flex-row md:items-end md:justify-between md:gap-8">
        <div className="min-w-0">{heading}</div>

        <div
          role="group"
          aria-label="Show"
          className="flex w-full shrink-0 rounded-full border border-navy/10 bg-white p-1 shadow-sm shadow-navy/5 sm:w-auto sm:self-start md:self-auto"
        >
          {filters.map(({ label, value, icon: Icon }) => {
            const isActive = filter === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setFilter(value);
                  setActiveIndex(null);
                }}
                className={cn(
                  "flex h-10 flex-1 items-center justify-center gap-2 rounded-full px-3 font-heading text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-5",
                  isActive ? "bg-primary text-white" : "text-navy/75 hover:bg-light-blue hover:text-primary"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <StaggerGroup className="grid grid-flow-dense grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {visibleItems.map((item, index) => {
          const caption = item.type === "image" ? item.caption : item.title;
          const isSmall = desktopShapes[index] === "small";
          return (
            <StaggerItem
              key={item.type === "image" ? item.src : item.youtubeId}
              className={cn(
                "relative",
                mobileShapeClasses[mobileShapes[index]],
                desktopShapeClasses[desktopShapes[index]]
              )}
            >
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                className="group absolute inset-0 overflow-hidden rounded-2xl bg-light-blue shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-navy/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal md:rounded-3xl"
              >
                <Image
                  src={item.type === "image" ? item.src : `https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`}
                  alt={item.type === "image" ? item.alt : item.title}
                  fill
                  sizes={
                    desktopShapes[index] === "big"
                      ? "(min-width: 768px) 50vw, 100vw"
                      : "(min-width: 768px) 25vw, 100vw"
                  }
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-primary-dark/85 via-primary-dark/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" />

                {item.type === "video" ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-primary shadow-lg ring-8 ring-white/25 transition-transform duration-300 group-hover:scale-110">
                      <Play className="h-6 w-6 translate-x-0.5" fill="currentColor" aria-hidden="true" />
                    </span>
                  </span>
                ) : (
                  <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-primary opacity-0 shadow-md transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Expand className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}

                {caption && (
                  <span className="absolute inset-x-0 bottom-0 hidden translate-y-3 p-4 text-left opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 md:block">
                    <span
                      className={cn(
                        "line-clamp-3 font-heading font-semibold leading-snug text-white",
                        isSmall ? "text-sm" : "text-base lg:text-lg"
                      )}
                    >
                      {caption}
                    </span>
                  </span>
                )}
              </button>
            </StaggerItem>
          );
        })}
      </StaggerGroup>

      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/90 p-4"
          onClick={() => setActiveIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Gallery viewer"
        >
          <span className="absolute left-4 top-4 z-10 rounded-full bg-black/40 px-4 py-2 text-sm font-medium text-white">
            {(activeIndex ?? 0) + 1} / {itemCount}
          </span>
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
            aria-label="Close"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              showPrev();
            }}
            className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60 sm:left-4"
            aria-label="Previous item"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              showNext();
            }}
            className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60 sm:right-4"
            aria-label="Next item"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          {active.type === "image" ? (
            <div className="relative h-[80vh] w-full max-w-4xl" onClick={(event) => event.stopPropagation()}>
              <Image src={active.src} alt={active.alt} fill sizes="100vw" className="object-contain" />
            </div>
          ) : (
            <div
              className="relative aspect-[9/16] h-[80vh] max-h-[720px] max-w-full overflow-hidden rounded-2xl bg-black"
              onClick={(event) => event.stopPropagation()}
            >
              <iframe
                src={`https://www.youtube.com/embed/${active.youtubeId}?autoplay=1`}
                title={active.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
          )}

          {activeCaption && (
            <p className="absolute inset-x-4 bottom-4 z-10 mx-auto max-w-2xl text-center text-sm text-white sm:text-base">
              {activeCaption}
            </p>
          )}
        </div>
      )}
    </>
  );
}
