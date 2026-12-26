/**
 * Fills ten existing service/rehabilitation pages with the content in
 * data/servicePageContent.json. Pages are set to Draft for review, or published
 * straight away with --publish. Speech Therapy and Occupational Therapy are
 * maintained separately.
 *
 * Only updates pages that already exist (matched by slug and parent), so it
 * never creates duplicates. Images already on a page are kept. Safe to re-run:
 * a page that already holds this content is left alone, including its status,
 * and one edited in the admin since seeding is skipped unless --force is given.
 * The previous content is saved to ~/axon-backups before anything is changed.
 *
 * Run with: npx tsx scripts/seedServicePageContent.ts [--dry-run] [--publish] [--force]
 */
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { pool } from "../src/config/db";
import { SECTION_TYPES, type SectionType } from "../src/lib/subcategoryPageSections";
import { listAllSubcategoriesWithPages } from "../src/repositories/subcategoryPages.repository";
import { getPageByCategoryId, updateFullPage } from "../src/services/subcategoryPages.service";
import { updateSubcategoryPageSchema, validateSectionData } from "../src/validators/subcategoryPages";

interface TitledItem {
  title: string;
  description: string;
}

interface PageContent {
  name: string;
  slug: string;
  parentSlug: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  hero: { heading: string; subtitle: string; buttonText: string };
  about: { heading: string; paragraphs: string[]; imagePosition: "left" | "right" };
  howItHelps: { heading: string; intro: string; items: TitledItem[]; additionalContent: string };
  approach: { heading: string; subtitle: string; items: TitledItem[] };
  benefits: { heading: string; description: string; items: string[] };
  whyChooseUs: { heading: string; description: string; paragraphs: string[]; points: string[] };
  faqs: { question: string; answer: string }[];
}

// The site's existing appointment page (frontend/app/book-appointment).
const APPOINTMENT_URL = "/book-appointment";

const EXCLUDED_SLUGS = ["speech-therapy-thiruvallur", "occupational-therapy-thiruvallur"];

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const paragraphs = (items: string[]) => items.map((text) => `<p>${escapeHtml(text)}</p>`).join("");

/** Fixed ids, so re-running compares equal instead of generating new items. */
const itemId = (slug: string, section: string, index: number) => `${slug}-${section}-${index + 1}`;

type SectionData = Record<string, unknown>;

function buildSections(page: PageContent, current: Map<SectionType, SectionData>): Record<SectionType, SectionData> {
  const image = (type: SectionType, key = "imageUrl") => current.get(type)?.[key] ?? null;
  const { slug, hero, about, howItHelps, approach, benefits, whyChooseUs, faqs } = page;

  const helpItems = howItHelps.items
    .map((item) => `<li><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(item.description)}</li>`)
    .join("");

  return {
    hero: {
      ...hero,
      buttonUrl: APPOINTMENT_URL,
      imageUrl: image("hero"),
      mobileImageUrl: image("hero", "mobileImageUrl"),
    },
    about: {
      heading: about.heading,
      content: paragraphs(about.paragraphs),
      imageUrl: image("about"),
      imagePosition: about.imagePosition,
    },
    how_it_helps: {
      heading: howItHelps.heading,
      content: `${paragraphs([howItHelps.intro])}<ul>${helpItems}</ul>`,
      imageUrl: image("how_it_helps"),
      additionalContent: paragraphs([howItHelps.additionalContent]),
    },
    approach: {
      heading: approach.heading,
      subtitle: approach.subtitle,
      items: approach.items.map((item, i) => ({ id: itemId(slug, "approach", i), ...item })),
    },
    benefits: {
      heading: benefits.heading,
      description: benefits.description,
      items: benefits.items.map((text, i) => ({ id: itemId(slug, "benefits", i), text })),
      imageUrl: image("benefits"),
    },
    why_choose_us: {
      heading: whyChooseUs.heading,
      description: whyChooseUs.description,
      content: paragraphs(whyChooseUs.paragraphs),
      points: whyChooseUs.points.map((text, i) => ({ id: itemId(slug, "why", i), text })),
      imageUrl: image("why_choose_us"),
    },
    faqs: {
      items: faqs.map((faq, i) => ({ id: itemId(slug, "faq", i), ...faq, enabled: true })),
    },
  };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const force = process.argv.includes("--force");
  const status = process.argv.includes("--publish") ? "published" : "draft";
  const contentPath = path.resolve(__dirname, "data/servicePageContent.json");
  const pages = JSON.parse(fs.readFileSync(contentPath, "utf8")) as PageContent[];
  const categories = await listAllSubcategoriesWithPages();

  // Check every page exists before changing any of them.
  const targets = pages.map((page) => {
    if (EXCLUDED_SLUGS.includes(page.slug)) throw new Error(`${page.slug} must not be seeded by this script.`);
    const category = categories.find((c) => c.slug === page.slug && c.parent_slug === page.parentSlug);
    if (!category) throw new Error(`No existing category for /${page.parentSlug}/${page.slug} — nothing was changed.`);
    return { page, categoryId: category.id };
  });

  if (!dryRun) {
    const previous = await Promise.all(targets.map((t) => getPageByCategoryId(t.categoryId)));
    const backupDir = path.join(os.homedir(), "axon-backups");
    fs.mkdirSync(backupDir, { recursive: true });
    const backupPath = path.join(backupDir, `service-pages-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(previous, null, 2));
    console.log(`Backup     ${backupPath}`);
  }

  for (const { page, categoryId } of targets) {
    const existing = await getPageByCategoryId(categoryId);
    const current = new Map(existing.sections.map((s) => [s.type, s.data]));
    const built = buildSections(page, current);

    const isCurrent =
      existing.seoTitle === page.seoTitle &&
      existing.seoDescription === page.seoDescription &&
      existing.seoKeywords === page.seoKeywords &&
      SECTION_TYPES.every((type) => isDeepStrictEqual(current.get(type), validateSectionData(type, built[type])));

    if (isCurrent) {
      console.log(`Unchanged  ${page.slug} (${existing.status})`);
      continue;
    }
    if (existing.seoTitle === page.seoTitle && !force) {
      console.log(`Skipped    ${page.slug} — edited in the admin since it was seeded (use --force to overwrite)`);
      continue;
    }
    if (dryRun) {
      console.log(`Would seed ${page.slug} (${existing.status} -> ${status})`);
      continue;
    }

    const input = updateSubcategoryPageSchema.parse({
      seoTitle: page.seoTitle,
      seoDescription: page.seoDescription,
      seoKeywords: page.seoKeywords,
      featuredImageUrl: existing.featuredImageUrl,
      status,
      sections: SECTION_TYPES.map((type, position) => ({ type, enabled: true, position, data: built[type] })),
    });
    await updateFullPage(existing.pageId, input as Parameters<typeof updateFullPage>[1]);
    console.log(`Seeded     ${page.slug} (${status})`);
  }
}

main()
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
