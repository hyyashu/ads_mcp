import type { MetadataRoute } from "next";
import { CLIENTS, COMPARISONS, PLATFORM_CLIENT_PAGES, PLATFORMS, SITE_URL, USE_CASES } from "@/lib/site/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, changeFrequency: "weekly", priority });
  return [
    page("/", 1),
    ...PLATFORMS.map((p) => page(`/${p.slug}`, 0.9)),
    page("/pricing", 0.8),
    page("/docs", 0.8),
    page("/docs/quickstart", 0.8),
    ...CLIENTS.map((c) => page(`/docs/${c.slug}`, 0.7)),
    page("/security", 0.7),
    page("/use-cases", 0.7),
    ...USE_CASES.map((u) => page(`/use-cases/${u.slug}`, 0.6)),
    page("/compare", 0.6),
    ...COMPARISONS.map((c) => page(`/compare/${c.slug}`, 0.6)),
    ...PLATFORM_CLIENT_PAGES.map((p) => page(`/${p.slug}`, 0.5)),
    page("/about", 0.4),
    page("/contact", 0.4),
    page("/privacy", 0.2),
    page("/terms", 0.2),
    page("/data-deletion", 0.2),
  ];
}
