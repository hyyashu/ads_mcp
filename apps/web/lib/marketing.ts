import { defineCollections } from "fumadocs-mdx/macro";
import { pageSchema } from "fumadocs-core/source/schema";
import { z } from "zod";
import { CHECKED, PRODUCTS } from "@/lib/site/products";

/**
 * Comparison (/compare/<slug>) and alternatives (/alternatives/<slug>) pages: the argument is written in MDX
 * (content/compare, content/alternatives); the facts come from lib/site/products.ts through the MDX components in
 * components/site/product-blocks.tsx. A page that names an unknown product fails the build.
 */
const compare = defineCollections({
  type: "doc",
  dir: "content/compare",
  schema: pageSchema.extend({ competitor: z.string(), checked: z.string().default(CHECKED) }),
});
const alternatives = defineCollections({
  type: "doc",
  dir: "content/alternatives",
  schema: pageSchema.extend({ target: z.string(), list: z.array(z.string()).min(2), checked: z.string().default(CHECKED) }),
});

const withSlug = <T extends { info: { path: string } }>(e: T) => Object.assign(e, { slug: e.info.path.replace(/\.mdx$/, "") });

export const COMPARE_PAGES = compare.entries.map(withSlug).sort((a, b) => a.title.localeCompare(b.title));
export const ALTERNATIVE_PAGES = alternatives.entries.map(withSlug).sort((a, b) => a.title.localeCompare(b.title));

for (const p of COMPARE_PAGES) if (!PRODUCTS[p.competitor]) throw new Error(`content/compare/${p.info.path}: unknown competitor "${p.competitor}"`);
for (const p of ALTERNATIVE_PAGES) for (const k of [p.target, ...p.list]) if (!PRODUCTS[k]) throw new Error(`content/alternatives/${p.info.path}: unknown product "${k}"`);

export const comparePage = (slug: string) => COMPARE_PAGES.find((p) => p.slug === slug);
export const alternativesPage = (slug: string) => ALTERNATIVE_PAGES.find((p) => p.slug === slug);
/** The comparison page with a product, and the alternatives page for it, when they exist. */
export const compareFor = (key: string) => COMPARE_PAGES.find((p) => p.competitor === key);
export const alternativesFor = (key: string) => ALTERNATIVE_PAGES.find((p) => p.target === key);
