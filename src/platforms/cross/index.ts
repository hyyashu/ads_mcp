import type { AnyTool } from "../../mcp/tool";
import { analyzeMetaTrafficQuality, analyzePaidSearchOnSite, auditUtmTagging, compareConversionTracking, analyzeChannelMix } from "./analytics";
import { auditAdLandingPages } from "./landing";
import { analyzeBrandSearchTrend, analyzePaidOrganicOverlap, findConvertingTermsWithoutContent, findOrganicKeywordGaps } from "./search";
import { auditTrackingSetup } from "./tracking";

/**
 * Combined tools: each joins data from more than one product (ads with Search Console, GA4 or Tag Manager). They obtain the
 * second product's clients through ctx.linked(platform) or ctx.accountFor(platform, id), never by building clients
 * themselves. Rules, joins and caps: docs/superpowers/plans/2026-11-10-cross-plan.md.
 */
export const crossTools: AnyTool[] = [
  analyzePaidOrganicOverlap,
  findOrganicKeywordGaps,
  auditAdLandingPages,
  findConvertingTermsWithoutContent,
  analyzeMetaTrafficQuality,
  compareConversionTracking,
  analyzeChannelMix,
  auditUtmTagging,
  analyzePaidSearchOnSite,
  analyzeBrandSearchTrend,
  auditTrackingSetup,
] as AnyTool[];
