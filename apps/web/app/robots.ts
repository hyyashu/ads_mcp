import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site/data";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/", "/authorize", "/ui"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
