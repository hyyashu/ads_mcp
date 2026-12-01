import type { AnyTool } from "../../mcp/tool";
import { getGscSearchAppearance, getGscSearchPerformance, getGscTopPages, getGscTopQueries } from "./tools/analytics";
import { compareGscSearchPeriods } from "./tools/compare";
import { inspectGscUrl } from "./tools/inspection";
import { removeGscSitemap, listGscSitemaps, submitGscSitemap } from "./tools/sitemaps";
import { addGscSite, listGscSites, removeGscSite } from "./tools/sites";

/** Search Console tools. A tool is added here only when it has a real handler, schemas and tests. */
export const gscTools: AnyTool[] = [listGscSites, listGscSitemaps, inspectGscUrl, getGscSearchPerformance, getGscTopQueries, getGscTopPages, getGscSearchAppearance, compareGscSearchPeriods, submitGscSitemap, removeGscSitemap, addGscSite, removeGscSite] as AnyTool[];
