import { createElement } from "react";
import { BrandLogo, LOGOS, type BrandName } from "@/components/brand/logos";

/** Tool reference folders (content/docs/tools/<slug>) and the logo of their platform. */
export const PLATFORM_BY_SLUG: Record<string, BrandName> = {
  "google-ads": "google_ads",
  "meta-ads": "meta_ads",
  "search-console": "google_search_console",
  "google-analytics": "google_analytics",
  "tag-manager": "google_tag_manager",
  "bing-webmaster": "bing_webmaster",
};

export const isBrand = (name: string | undefined): name is BrandName => !!name && name in LOGOS;

/** Docs icons: an `icon` in a page's front matter or a folder's meta.json that names a brand shows its logo. */
export function docsIcon(name: string | undefined, size = 16) {
  return isBrand(name) ? createElement(BrandLogo, { name, size }) : undefined;
}
