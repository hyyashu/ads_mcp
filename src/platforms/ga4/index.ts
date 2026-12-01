import type { AnyTool } from "../../mcp/tool";
import { getGa4CampaignTraffic, getGa4ConversionEvents, getGoogleAdsTrafficInGa4, getGa4LandingPagePerformance, getGa4TrafficByChannel } from "./tools/fixed-reports";
import { getGa4AdsLinks, getGa4ChangeHistory } from "./tools/admin-reads";
import { getGa4AttributionSettings } from "./tools/attribution";
import { createGa4Audience } from "./tools/audiences";
import { createGa4CustomDimension } from "./tools/custom-dimensions";
import { runGa4FunnelReport } from "./tools/funnel";
import { createGa4KeyEvent, removeGa4KeyEvent } from "./tools/key-events";
import { getGa4Realtime, runGa4PivotReport } from "./tools/pivot-realtime";
import { getGa4Metadata, listGa4Properties } from "./tools/properties";
import { runGa4ReportTool } from "./tools/run-report";

/** GA4 tools. A tool is added here only when it has a real handler, schemas and tests. */
export const ga4Tools: AnyTool[] = [listGa4Properties, getGa4Metadata, runGa4ReportTool, getGa4TrafficByChannel, getGa4CampaignTraffic, getGa4LandingPagePerformance, getGoogleAdsTrafficInGa4, getGa4ConversionEvents, runGa4PivotReport, getGa4Realtime, runGa4FunnelReport, getGa4AdsLinks, getGa4AttributionSettings, getGa4ChangeHistory, createGa4KeyEvent, removeGa4KeyEvent, createGa4CustomDimension, createGa4Audience] as AnyTool[];
