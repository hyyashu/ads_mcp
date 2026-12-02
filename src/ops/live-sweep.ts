import type { Envelope } from "../mcp/envelope";
import type { AnyTool } from "../mcp/tool";

/**
 * Live read sweep: calls every read tool against a workspace's real connected accounts and reports which fail. It only
 * runs read tools (never anything that changes an account or sends a message), with arguments built from real ids it
 * looks up first (campaigns, lists, pages, catalogs, sites). Run it with scripts/live-sweep.ts.
 */

export type Call = (tool: AnyTool, args: Record<string, unknown>) => Promise<Envelope>;
export type SweepAccount = { account_id: string; platform: string; name: string; external_id: string };

/** What the sweep knows about one account: its ids and the real objects found in it. */
export interface SweepContext {
  account: SweepAccount;
  campaignId?: string;
  pmaxCampaignId?: string;
  sharedSetId?: string;
  pageId?: string;
  pixelId?: string;
  catalogId?: string;
  /** A URL on the site (Search Console or Bing). */
  siteUrl?: string;
  /** Last 30 full days, as YYYY-MM-DD. */
  start: string;
  end: string;
  /** The 30 days before that. */
  prevStart: string;
  prevEnd: string;
}

export type Verdict = "ok" | "access" | "setup" | "check" | "bug" | "limitation" | "retry" | "skipped";
export interface SweepResult {
  tool: string;
  platform: string;
  verdict: Verdict;
  code?: string;
  message?: string;
  request_id?: string;
  ms?: number;
  args?: Record<string, unknown>;
}

/** This server's own rate limits (src/mcp/pipeline.ts), as opposed to a platform's quota. */
const OWN_LIMIT = /^(Too many requests for (this ad account|a linked account)|Rate limit reached for your workspace)/;

/** Never run by the sweep: tools that send something even though they change no ad account. */
const NEVER = new Set(["report_tool_problem"]);

type Override = (c: SweepContext) => Record<string, unknown> | string;
const need = (v: string | undefined, what: string, args: (v: string) => Record<string, unknown>): Record<string, unknown> | string => (v ? args(v) : `no ${what} found in this account`);
const range = (c: SweepContext) => ({ current: { start_date: c.start, end_date: c.end }, previous: { start_date: c.prevStart, end_date: c.prevEnd } });

/** Arguments beyond account_id, for the read tools that need them. A string means "skip, because ...". */
export const OVERRIDES: Record<string, Override> = {
  // Google Ads
  get_negative_keyword_list: (c) => need(c.sharedSetId, "negative keyword list", (v) => ({ shared_set_id: v })),
  get_campaign_structure: (c) => need(c.campaignId, "campaign", (v) => ({ campaign_id: v })),
  get_campaign_targeting: (c) => need(c.campaignId, "campaign", (v) => ({ campaign_id: v })),
  // "Give campaign_id or ad_group_ids": a Search (or other enabled) campaign's ad groups.
  get_ad_group_audiences: (c) => need(c.campaignId, "campaign", (v) => ({ campaign_id: v })),
  get_ad_group_demographics: (c) => need(c.campaignId, "campaign", (v) => ({ campaign_id: v })),
  get_ad_group_device_bid_modifiers: (c) => need(c.campaignId, "campaign", (v) => ({ campaign_id: v })),
  // "Give campaign_id or asset_group_ids": a Performance Max campaign's asset groups.
  get_asset_group_listing_filters: (c) => need(c.pmaxCampaignId, "Performance Max campaign", (v) => ({ campaign_id: v })),
  get_pmax_asset_performance: (c) => need(c.pmaxCampaignId, "Performance Max campaign", (v) => ({ campaign_id: v })),
  get_pmax_audience_signals: (c) => need(c.pmaxCampaignId, "Performance Max campaign", (v) => ({ campaign_id: v })),
  get_pmax_search_themes: (c) => need(c.pmaxCampaignId, "Performance Max campaign", (v) => ({ campaign_id: v })),
  list_pmax_asset_group_assets: (c) => need(c.pmaxCampaignId, "Performance Max campaign", (v) => ({ campaign_id: v })),
  list_pmax_asset_group_images: (c) => need(c.pmaxCampaignId, "Performance Max campaign", (v) => ({ campaign_id: v })),
  get_product_groups: () => "needs a Shopping ad group (not looked up by the sweep)",
  resolve_google_locations: () => ({ names: ["London"] }),
  search_audiences: () => ({ query: "sports" }),
  analyze_pmax_search_terms: (c) => need(c.pmaxCampaignId, "Performance Max campaign", (v) => ({ campaign_id: v })),
  analyze_pmax_search_categories: (c) => need(c.pmaxCampaignId, "Performance Max campaign", (v) => ({ campaign_id: v })),
  research_keywords: () => ({ mode: "ideas", keywords: ["running shoes"], limit: 5 }),
  get_reach_frequency: () => "needs reach-planning products for the account's market (not chosen by the sweep)",
  explain_performance_anomaly: range,
  select_google_campaign_type: () => ({ goal: "leads" }),
  validate_video: () => ({ video_ids: ["M7lc1UVf-VE"] }),
  get_gaql_fields: () => ({ resource: "campaign" }),
  get_lead_form_submissions: (c) => ({ start_date: c.start, end_date: c.end }),
  validate_and_prepare_assets: () => ({ texts: [{ field_type: "HEADLINE", text: "Fast delivery" }] }),
  run_gaql: () => ({ query: "SELECT campaign.id, campaign.name FROM campaign LIMIT 5" }),
  get_entity_labels: () => "needs entity ids or a label id (not looked up by the sweep)",
  // Meta Ads
  get_meta_campaign_details: (c) => need(c.campaignId, "campaign", (v) => ({ campaign_id: v })),
  get_meta_pixel_stats: (c) => need(c.pixelId, "pixel", (v) => ({ pixel_id: v })),
  list_meta_lead_forms: (c) => need(c.pageId, "Facebook Page", (v) => ({ page_id: v })),
  get_meta_lead_form_submissions: () => "needs a lead form id (not looked up by the sweep)",
  search_meta_targeting: () => ({ q: "running" }),
  explain_meta_anomaly: range,
  validate_and_prepare_meta_assets: () => "needs creative assets to check",
  list_meta_product_sets: (c) => need(c.catalogId, "catalog", (v) => ({ catalog_id: v })),
  list_meta_products: (c) => need(c.catalogId, "catalog", (v) => ({ catalog_id: v })),
  get_meta_product_performance: (c) => need(c.catalogId, "catalog", (v) => ({ catalog_id: v })),
  analyze_meta_catalog_performance: (c) => need(c.catalogId, "catalog", (v) => ({ catalog_id: v })),
  compare_meta_catalog_product_sets: (c) => need(c.catalogId, "catalog", (v) => ({ catalog_id: v })),
  analyze_meta_catalog_waste: (c) => need(c.catalogId, "catalog", (v) => ({ catalog_id: v, min_spend: 1 })),
  validate_meta_catalog_readiness: (c) => need(c.catalogId, "catalog", (v) => ({ catalog_id: v })),
  // Search Console
  inspect_gsc_url: (c) => need(c.siteUrl, "site URL", (v) => ({ url: v })),
  analyze_brand_search_trend: () => ({ brand_terms: ["brand"] }),
  // GA4
  run_ga4_report: () => ({ metrics: ["activeUsers"], dimensions: ["date"] }),
  run_ga4_pivot_report: () => ({ metrics: ["sessions"], pivots: [{ dimensions: ["deviceCategory"], limit: 5 }] }),
  run_ga4_funnel_report: () => ({ steps: [{ name: "Visit", event_name: "session_start" }, { name: "View", event_name: "page_view" }] }),
  // Bing Webmaster
  get_bing_query_pages: () => ({ query: "home" }),
  get_bing_page_queries: (c) => need(c.siteUrl, "site URL", (v) => ({ page: v })),
  get_bing_query_page_detail: (c) => need(c.siteUrl, "site URL", (v) => ({ query: "home", page: v })),
  get_bing_query_trend: () => ({ query: "home" }),
  get_bing_keyword_volume: (c) => ({ query: "running shoes", country: "US", language: "en-US", start_date: c.start, end_date: c.end }),
  get_bing_keyword_history: () => ({ query: "running shoes", country: "US", language: "en-US" }),
  get_bing_related_keywords: (c) => ({ query: "running shoes", country: "US", language: "en-US", start_date: c.start, end_date: c.end }),
  inspect_bing_url: (c) => need(c.siteUrl, "site URL", (v) => ({ url: v })),
  get_bing_directory_index: (c) => need(c.siteUrl, "site URL", (v) => ({ directory_url: v })),
  get_bing_fetched_url: (c) => need(c.siteUrl, "site URL", (v) => ({ url: v })),
  get_bing_sitemap: (c) => need(c.siteUrl, "site URL", (v) => ({ sitemap_url: `${v.replace(/\/$/, "")}/sitemap.xml` })),
  get_bing_backlinks: (c) => need(c.siteUrl, "site URL", (v) => ({ url: v })),
};

type JsonSchema = { type?: string; enum?: unknown[]; properties?: Record<string, JsonSchema>; required?: string[]; minimum?: number };

/**
 * The arguments the sweep sends to one read tool: account_id, the tool's override, then a value for any other required
 * field it can choose safely (the first enum value, false, a number's minimum). A string means the tool is skipped.
 */
export function sweepArgs(tool: AnyTool, schema: JsonSchema, c: SweepContext | null): Record<string, unknown> | string {
  const args: Record<string, unknown> = {};
  if (tool.accountScope !== "none") {
    if (!c) return `no ${tool.platform} account is connected`;
    args.account_id = c.account.external_id || c.account.account_id;
  }
  const o = OVERRIDES[tool.name];
  if (o) {
    if (tool.accountScope !== "none" && !c) return `no ${tool.platform} account is connected`;
    const extra = o(c ?? ({} as SweepContext));
    if (typeof extra === "string") return extra;
    Object.assign(args, extra);
  }
  for (const f of schema.required ?? []) {
    if (f in args) continue;
    const p = schema.properties?.[f] ?? {};
    if (p.enum?.length) args[f] = p.enum[0];
    else if (p.type === "boolean") args[f] = false;
    else if ((p.type === "integer" || p.type === "number") && p.minimum !== undefined) args[f] = p.minimum;
    else return `needs ${f} (no safe value known to the sweep)`;
  }
  return args;
}

/** How serious a failure is, from its error code. */
/** Failures that only need something connected, linked or configured (the tools' own messages say so). */
const SETUP = /Link one on the Connections page|is not configured on this server|server operator must set [A-Z_]+/;

export function verdictOf(code: string | undefined, message?: string): Verdict {
  if (code && message && SETUP.test(message)) return "setup";
  switch (code) {
    case undefined:
      return "ok";
    case "platform_permission_denied":
    case "auth_expired":
    case "permission_denied":
      return "access";
    case "unsupported":
      return "limitation";
    case "quota_exceeded":
    case "transient":
    case "deadline_exceeded":
    case "cancelled":
      return "retry";
    case "invalid_argument":
    case "not_found":
    case "conflict":
      return "check";
    default:
      return "bug";
  }
}

/** First id in a list result: the first array's first item, by `<hint>_id`, `id`, then any `*_id`. */
export function firstId(data: unknown, hint?: string): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const list = Object.values(data as Record<string, unknown>).find((v) => Array.isArray(v) && v.length) as Record<string, unknown>[] | undefined;
  const row = list?.[0];
  if (!row || typeof row !== "object") return undefined;
  const key = (hint && `${hint}_id` in row ? `${hint}_id` : undefined) ?? ("id" in row ? "id" : Object.keys(row).find((k) => k.endsWith("_id")));
  const v = key ? row[key] : undefined;
  return typeof v === "string" || typeof v === "number" ? String(v) : undefined;
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);
export function sweepDates(now = new Date()) {
  const day = 86_400_000;
  const end = new Date(now.getTime() - day);
  return { end: ymd(end), start: ymd(new Date(end.getTime() - 29 * day)), prevEnd: ymd(new Date(end.getTime() - 30 * day)), prevStart: ymd(new Date(end.getTime() - 59 * day)) };
}

/** Looks up the real objects the sweep's arguments need, using the account's own list tools. Failures leave a field empty. */
export async function discover(account: SweepAccount, tools: Map<string, AnyTool>, call: Call, now = new Date()): Promise<SweepContext> {
  const c: SweepContext = { account, ...sweepDates(now) };
  const run = async (name: string, args: Record<string, unknown> = {}) => {
    const t = tools.get(name);
    if (!t) return undefined;
    const env = await call(t, { account_id: account.external_id || account.account_id, ...args });
    return env.ok ? env.data : undefined;
  };
  if (account.platform === "google_ads") {
    const data = (await run("list_campaigns", { limit: 200 })) as { campaigns?: { id: string; status: string | null; channel_type: string | null }[] } | undefined;
    const cs = data?.campaigns ?? [];
    c.campaignId = (cs.find((x) => x.status === "ENABLED" && x.channel_type === "SEARCH") ?? cs.find((x) => x.status === "ENABLED") ?? cs[0])?.id;
    c.pmaxCampaignId = cs.find((x) => x.channel_type === "PERFORMANCE_MAX")?.id;
    c.sharedSetId = firstId(await run("list_negative_keyword_lists"));
  } else if (account.platform === "meta_ads") {
    c.campaignId = firstId(await run("list_meta_campaigns"), "campaign");
    c.pageId = firstId(await run("list_meta_pages"), "page");
    c.pixelId = firstId(await run("list_meta_pixels"), "pixel");
    c.catalogId = firstId(await run("list_meta_catalogs"), "catalog");
  } else if (account.platform === "google_search_console") {
    const id = account.external_id;
    c.siteUrl = id.startsWith("sc-domain:") ? `https://${id.slice("sc-domain:".length)}/` : id;
  } else if (account.platform === "bing_webmaster") {
    c.siteUrl = account.external_id;
  }
  return c;
}

/** Runs the sweep: one account per platform, every read tool once, a few at a time. Results are in tool order. */
export async function runSweep(o: {
  tools: AnyTool[];
  schemaOf: (t: AnyTool) => JsonSchema;
  accounts: SweepAccount[];
  call: Call;
  /** Which of `tools` to sweep (default: all). Every tool stays available for looking up ids. */
  include?: (t: AnyTool) => boolean;
  concurrency?: number;
  /** Wait before retrying a call our own rate limit refused. */
  retryDelayMs?: number;
  onResult?: (r: SweepResult) => void;
  now?: Date;
}): Promise<SweepResult[]> {
  const byName = new Map(o.tools.map((t) => [t.name, t]));
  const contexts = new Map<string, SweepContext>();
  for (const a of o.accounts) if (!contexts.has(a.platform)) contexts.set(a.platform, await discover(a, byName, o.call, o.now));

  const reads = o.tools.filter((t) => t.kind === "read" && !NEVER.has(t.name) && t.hints?.readOnly !== false && (o.include?.(t) ?? true)).sort((a, b) => a.platform.localeCompare(b.platform) || a.name.localeCompare(b.name));
  const results: SweepResult[] = new Array(reads.length);
  let next = 0;
  const worker = async () => {
    while (next < reads.length) {
      const i = next++;
      const t = reads[i]!;
      const args = sweepArgs(t, o.schemaOf(t), contexts.get(t.platform) ?? null);
      let r: SweepResult;
      if (typeof args === "string") r = { tool: t.name, platform: t.platform, verdict: "skipped", message: args };
      else {
        const started = Date.now();
        let env = await o.call(t, args);
        // Our own per-account rate limit: wait once and try again rather than report it.
        for (let tries = 0; tries < 6 && !env.ok && env.error?.code === "quota_exceeded" && OWN_LIMIT.test(env.error.message); tries++) {
          await new Promise((res) => setTimeout(res, o.retryDelayMs ?? 3_000));
          env = await o.call(t, args);
        }
        r = { tool: t.name, platform: t.platform, verdict: verdictOf(env.ok ? undefined : env.error?.code, env.error?.message), ...(env.ok ? {} : { code: env.error?.code, message: env.error?.message }), request_id: env.meta?.request_id, ms: Date.now() - started, args };
      }
      results[i] = r;
      o.onResult?.(r);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, o.concurrency ?? 3) }, worker));
  return results;
}

/** A plain-text report: totals per verdict, then every result that is not ok. */
export function formatReport(results: SweepResult[]): string {
  const count = (v: Verdict) => results.filter((r) => r.verdict === v).length;
  const lines = [
    `Live read sweep: ${results.length} read tools`,
    `  ok ${count("ok")} | bug ${count("bug")} | check ${count("check")} | access ${count("access")} | setup ${count("setup")} | limitation ${count("limitation")} | retry ${count("retry")} | skipped ${count("skipped")}`,
    "",
    "bug: our server failed (internal error). check: refused as invalid or not found (our arguments or a real bug). access: the platform refused access (e.g. Explorer developer token). setup: needs an account linked or a server setting. retry: rate limit or outage.",
    "",
  ];
  const order: Verdict[] = ["bug", "check", "retry", "access", "setup", "limitation", "skipped"];
  for (const v of order) {
    const rs = results.filter((r) => r.verdict === v);
    if (!rs.length) continue;
    lines.push(`== ${v} (${rs.length})`);
    for (const r of rs) lines.push(`  ${r.platform.padEnd(22)} ${r.tool.padEnd(42)} ${r.code ? `${r.code}: ` : ""}${(r.message ?? "").replace(/\s+/g, " ").slice(0, 220)}${r.request_id ? `  [${r.request_id}]` : ""}`);
    lines.push("");
  }
  return lines.join("\n");
}
