import type { MetadataRoute } from "next";
import { CLIENTS, PLATFORM_CLIENT_PAGES, PLATFORMS, SITE_URL, USE_CASES } from "@/lib/site/data";
import { source } from "@/lib/source";
import { POSTS } from "@/lib/blog";
import { CALCULATORS } from "@/lib/site/calculators";
import { ALTERNATIVE_PAGES, COMPARE_PAGES } from "@/lib/marketing";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, changeFrequency: "weekly", priority });
  return [
    page("/", 1),
    ...PLATFORMS.map((p) => page(`/${p.slug}`, 0.9)),
    page("/pricing", 0.8),
    page("/setup", 0.8),
    ...CLIENTS.map((c) => page(`/setup/${c.slug}`, 0.7)),
    // Every docs page: guides first, the tool reference lower.
    ...source.getPages().map((p) => page(p.url, p.url === "/docs" || p.url === "/docs/quickstart" ? 0.8 : p.slugs[0] === "tools" ? (p.slugs.length > 2 ? 0.4 : 0.6) : 0.7)),
    page("/security", 0.7),
    page("/use-cases", 0.7),
    ...USE_CASES.map((u) => page(`/use-cases/${u.slug}`, 0.6)),
    page("/blog", 0.7),
    ...POSTS.map((p) => ({ ...page(`/blog/${p.slug}`, 0.6), lastModified: p.updated ?? p.date })),
    page("/tools", 0.6),
    ...CALCULATORS.map((c) => page(`/tools/${c.slug}`, 0.6)),
    page("/compare", 0.6),
    page("/alternatives", 0.6),
    ...ALTERNATIVE_PAGES.map((a) => page(`/alternatives/${a.slug}`, 0.6)),
    ...COMPARE_PAGES.map((c) => page(`/compare/${c.slug}`, 0.6)),
    ...PLATFORM_CLIENT_PAGES.map((p) => page(`/${p.slug}`, 0.5)),
    page("/about", 0.4),
    page("/contact", 0.4),
    page("/privacy", 0.2),
    page("/terms", 0.2),
    page("/data-deletion", 0.2),
  ];
}
