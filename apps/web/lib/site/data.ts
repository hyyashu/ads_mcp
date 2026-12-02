import catalog from "./tool-catalog.json";
import type { BrandName } from "@/components/brand/logos";

/**
 * Content for the public site: platforms, AI apps, use cases and comparisons. Tool counts and tool lists come from the real
 * tool catalog (tool-catalog.json, written by `npm run site:catalog` in the repo root), and every tool name used below is
 * checked against it when the site builds, so a page can never name a tool that does not exist.
 */

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://ads-mcp.anantron.com").replace(/\/$/, "");
export const MCP_URL = `${SITE_URL}/mcp`;

export type PlatformKey = "google_ads" | "meta_ads" | "google_search_console" | "google_analytics" | "google_tag_manager" | "bing_webmaster";

export interface CatalogTool {
  name: string;
  platform: PlatformKey;
  title: string;
  description: string;
  kind: "read" | "write";
  risk: "read" | "write" | "high_impact" | "destructive";
}
export const TOOLS = catalog.tools as CatalogTool[];
export const TOOL_COUNT = TOOLS.length;
export const toolsFor = (p: PlatformKey) => TOOLS.filter((t) => t.platform === p);
const TOOL_NAMES = new Set(TOOLS.map((t) => t.name));

export interface Platform {
  key: PlatformKey;
  name: string;
  short: string;
  logo: BrandName;
  /** The platform's page: /{slug}. Platform × AI app pages are /{base}-{client}. */
  slug: string;
  base: string;
  tagline: string;
  intro: string;
  /** What people use it for, each backed by real tools. */
  jobs: { title: string; text: string; tools: string[] }[];
  prompts: string[];
  connectNote: string;
}

export const PLATFORMS: Platform[] = [
  {
    key: "google_ads",
    name: "Google Ads",
    short: "Google Ads",
    logo: "google_ads",
    slug: "google-ads-mcp",
    base: "google-ads",
    tagline: "Run Google Ads from Claude, ChatGPT or Cursor, with every change approved by you.",
    intro:
      "JackOfAds connects your AI app to your Google Ads accounts through the official Google Ads API. Ask for reports, find wasted spend, build campaigns and change bids or budgets in plain language. Reads are live; every change waits in your approval queue.",
    jobs: [
      { title: "Find wasted spend", text: "Search terms and keywords that spend without converting, totalled across the account.", tools: ["analyze_wasted_spend", "analyze_search_terms"] },
      { title: "Block bad search terms", text: "Turn the waste into negative keywords on a campaign or a shared list, in one approved step.", tools: ["add_negative_keywords", "add_negative_keywords_to_list"] },
      { title: "Report on anything", text: "Campaign, keyword and Performance Max reports, or any custom Google Ads query.", tools: ["get_campaign_performance", "get_keyword_performance", "run_gaql"] },
      { title: "Build and change campaigns", text: "Search, Performance Max, Shopping and Demand Gen campaigns, ads, keywords, budgets and bids.", tools: ["create_search_campaign", "update_campaign", "update_keyword"] },
      { title: "Explain what changed", text: "Why spend or conversions moved, and where the budget would earn more.", tools: ["explain_performance_anomaly", "optimize_budget_allocation"] },
    ],
    prompts: [
      "Which search terms wasted money in the last 30 days? Block the worst ones as phrase-match negatives.",
      "Why did cost per conversion jump on the Brand campaign this week?",
      "Show Performance Max search terms for the Spring Sale campaign and flag irrelevant ones.",
      "Lower bids by 15% on keywords with a cost per conversion above $50 this month.",
    ],
    connectNote: "Sign in with the Google account that can open the ad account. Manager (MCC) accounts are supported.",
  },
  {
    key: "meta_ads",
    name: "Meta Ads",
    short: "Meta Ads",
    logo: "meta_ads",
    slug: "meta-ads-mcp",
    base: "meta-ads",
    tagline: "Manage Facebook and Instagram ads from your AI app, with approval before anything changes.",
    intro:
      "JackOfAds connects your AI app to Meta Ads through the Marketing API: campaigns, ad sets, ads, audiences, catalogs and insights. Your AI finds creative fatigue and wasted budget; you approve each change before Meta applies it.",
    jobs: [
      { title: "Spot creative fatigue", text: "Ads whose frequency is climbing while results fall.", tools: ["analyze_meta_creative_fatigue"] },
      { title: "Cut catalog waste", text: "Products in your catalog that spend without selling.", tools: ["analyze_meta_catalog_waste"] },
      { title: "Report on performance", text: "Campaign performance and breakdowns, live from Meta.", tools: ["get_meta_campaign_performance", "list_meta_campaigns"] },
      { title: "Change ad sets and budgets", text: "Pause, resume and re-budget ad sets after you approve.", tools: ["update_meta_ad_set"] },
    ],
    prompts: [
      "Which Meta ads show creative fatigue this month? Pause the worst ad set.",
      "Compare Meta spend and purchases for the last two weeks by campaign.",
      "Which catalog products spent the most without a purchase?",
    ],
    connectNote: "Sign in with Facebook and choose the ad accounts to share. Meta's access lasts about 60 days; the dashboard tells you when to reconnect.",
  },
  {
    key: "google_search_console",
    name: "Google Search Console",
    short: "Search Console",
    logo: "google_search_console",
    slug: "search-console-mcp",
    base: "search-console",
    tagline: "Ask your AI about your organic search: queries, pages, indexing and sitemaps.",
    intro:
      "JackOfAds reads Search Console live so your AI can explain organic traffic, check why a page is not indexed and manage sitemaps. Combined with Google Ads, it shows where you pay for clicks you already earn for free.",
    jobs: [
      { title: "Understand organic search", text: "Top queries and pages, clicks, impressions and positions.", tools: ["get_gsc_search_performance", "get_gsc_top_queries"] },
      { title: "Fix indexing", text: "Inspect a URL the way Google sees it.", tools: ["inspect_gsc_url"] },
      { title: "Stop paying for free clicks", text: "Ads keywords where you already rank well organically.", tools: ["analyze_paid_organic_overlap", "find_organic_keyword_gaps"] },
    ],
    prompts: ["Which queries brought the most clicks last month, and which lost the most?", "Why is /pricing not indexed?", "Where do my Google Ads keywords overlap with queries I already rank for?"],
    connectNote: "A separate Google permission from Google Ads: Google asks per product, so Search Console connects on its own.",
  },
  {
    key: "google_analytics",
    name: "Google Analytics 4",
    short: "GA4",
    logo: "google_analytics",
    slug: "google-analytics-mcp",
    base: "google-analytics",
    tagline: "Ask your AI about GA4 traffic, conversions and funnels, and fix tracking safely.",
    intro:
      "JackOfAds runs GA4 reports for your AI app (standard, pivot, funnel and realtime) and checks that conversions and UTM tags are set up right. Changes such as new key events wait for your approval.",
    jobs: [
      { title: "Report on traffic", text: "Channels, campaigns and landing pages, or any custom GA4 report.", tools: ["get_ga4_traffic_by_channel", "get_ga4_landing_page_performance", "run_ga4_report"] },
      { title: "Check conversion tracking", text: "Conversions and UTM tagging, compared with what Google Ads reports.", tools: ["get_ga4_conversion_events", "audit_utm_tagging", "compare_conversion_tracking"] },
      { title: "Funnels", text: "Where people drop out between steps.", tools: ["run_ga4_funnel_report"] },
    ],
    prompts: ["Which channels drove the most conversions last month?", "Are my Google Ads clicks tagged correctly in GA4?", "Build a funnel from product view to purchase for the last 30 days."],
    connectNote: "A separate Google permission from Google Ads: GA4 connects on its own.",
  },
  {
    key: "google_tag_manager",
    name: "Google Tag Manager",
    short: "Tag Manager",
    logo: "google_tag_manager",
    slug: "tag-manager-mcp",
    base: "tag-manager",
    tagline: "Audit and change Tag Manager with your AI, and publish only after you approve.",
    intro:
      "JackOfAds lets your AI read Tag Manager containers, audit tracking and draft tags and triggers. Publishing a new version always waits for your approval, with the full list of changes shown first.",
    jobs: [
      { title: "Audit tracking", text: "Containers and the tracking set-up behind your conversions.", tools: ["audit_gtm_container", "audit_tracking_setup"] },
      { title: "Draft tags and triggers", text: "New tags and triggers in a workspace, nothing live yet.", tools: ["create_gtm_tag", "create_gtm_trigger"] },
      { title: "Publish safely", text: "A new version goes live only after you approve its changes.", tools: ["publish_gtm_version"] },
    ],
    prompts: ["Audit my GTM container for missing conversion tags.", "Add a GA4 event tag for form submissions, then show me what will be published."],
    connectNote: "A separate Google permission from Google Ads: Tag Manager connects on its own.",
  },
  {
    key: "bing_webmaster",
    name: "Bing Webmaster Tools",
    short: "Bing Webmaster",
    logo: "bing_webmaster",
    slug: "bing-webmaster-mcp",
    base: "bing-webmaster",
    tagline: "Bing search traffic, indexing and keywords for your AI app.",
    intro:
      "JackOfAds connects Bing Webmaster Tools so your AI can read Bing search traffic, check crawl issues, research keywords and submit URLs for indexing, with approval before anything changes.",
    jobs: [
      { title: "Bing search traffic", text: "Queries, pages and trends from Bing.", tools: ["get_bing_search_performance", "get_bing_top_queries", "get_bing_query_pages"] },
      { title: "Crawl and indexing", text: "Crawl issues and URL inspection, and submit new URLs.", tools: ["get_bing_crawl_issues", "inspect_bing_url", "submit_bing_urls"] },
      { title: "Keyword research", text: "Bing search volume and related keywords.", tools: ["get_bing_keyword_volume", "get_bing_related_keywords"] },
    ],
    prompts: ["Which pages get the most clicks from Bing, and which have crawl errors?", "Submit the five new blog posts to Bing for indexing."],
    connectNote: "Sign in with the Microsoft account that has your sites in Bing Webmaster Tools.",
  },
];

export interface Client {
  key: string;
  name: string;
  logo: BrandName;
  /** /setup/{slug} (and /docs/ai-apps/{slug}), and the suffix of platform × client pages. */
  slug: string;
  summary: string;
  steps: { title: string; text: string; code?: string }[];
  notes?: string;
}

export const CLIENTS: Client[] = [
  {
    key: "claude",
    name: "Claude",
    logo: "claude",
    slug: "claude",
    summary: "Add JackOfAds as a custom connector in Claude on the web, desktop or mobile.",
    steps: [
      { title: "Open connectors", text: "In Claude, open Settings → Connectors and choose Add custom connector." },
      { title: "Paste the address", text: "Name it JackOfAds and paste the MCP server address.", code: MCP_URL },
      { title: "Sign in and allow", text: "Claude opens JackOfAds: sign in and choose Allow. Owners and admins can pick read only or read and propose changes." },
      { title: "Ask", text: "Enable JackOfAds in a chat from the tools menu and ask in your own words." },
    ],
    notes: "On Team and Enterprise plans an owner may need to add the connector for the organisation first.",
  },
  {
    key: "chatgpt",
    name: "ChatGPT",
    logo: "chatgpt",
    slug: "chatgpt",
    summary: "Add JackOfAds to ChatGPT as a custom connector (app).",
    steps: [
      { title: "Open connectors", text: "In ChatGPT, open Settings → Apps & Connectors. Custom connectors that can make changes need Developer mode under Advanced settings." },
      { title: "Create the connector", text: "Choose Create, name it JackOfAds and paste the MCP server address, with OAuth as the authentication.", code: MCP_URL },
      { title: "Sign in and allow", text: "Sign in to JackOfAds and choose Allow." },
      { title: "Ask", text: "Select JackOfAds in a new chat and ask." },
    ],
    notes: "ChatGPT's menus change often; if a step looks different, look for custom connectors or apps in Settings.",
  },
  {
    key: "claude-code",
    name: "Claude Code",
    logo: "claude_code",
    slug: "claude-code",
    summary: "Add JackOfAds to Claude Code with one command.",
    steps: [
      { title: "Add the server", text: "In your terminal:", code: `claude mcp add --transport http jackofads ${MCP_URL}` },
      { title: "Sign in", text: "Start Claude Code, run /mcp, choose jackofads and sign in in the browser window that opens." },
      { title: "Ask", text: "Ask Claude Code about your accounts, or use it in scripts and reports in your repository." },
    ],
  },
  {
    key: "cursor",
    name: "Cursor",
    logo: "cursor",
    slug: "cursor",
    summary: "Add JackOfAds to Cursor as a remote MCP server.",
    steps: [
      { title: "Edit mcp.json", text: "Open Cursor Settings → MCP → Add new MCP server, or edit ~/.cursor/mcp.json:", code: `{\n  "mcpServers": {\n    "jackofads": { "url": "${MCP_URL}" }\n  }\n}` },
      { title: "Sign in", text: "Cursor shows a Sign in / Needs login button next to jackofads. Sign in and choose Allow." },
      { title: "Ask", text: "Ask in Agent mode." },
    ],
  },
  {
    key: "codex",
    name: "Codex",
    logo: "codex",
    slug: "codex",
    summary: "Add JackOfAds to OpenAI Codex as a remote MCP server.",
    steps: [
      { title: "Add the server", text: "In your terminal:", code: `codex mcp add jackofads --url ${MCP_URL}` },
      { title: "Sign in", text: "Run codex mcp login jackofads and sign in in the browser." },
      { title: "Ask", text: "Ask Codex about your accounts." },
    ],
    notes: "Command names can change between Codex releases; run codex mcp --help if a command is not found.",
  },
  {
    key: "gemini-cli",
    name: "Gemini CLI",
    logo: "gemini_cli",
    slug: "gemini-cli",
    summary: "Add JackOfAds to Google's Gemini CLI as a remote MCP server.",
    steps: [
      { title: "Add the server", text: "Add JackOfAds to ~/.gemini/settings.json (httpUrl is Gemini CLI's key for Streamable HTTP servers):", code: `{\n  "mcpServers": {\n    "jackofads": { "httpUrl": "${MCP_URL}" }\n  }\n}` },
      { title: "Sign in", text: "Start Gemini CLI and run /mcp auth jackofads. Sign in to JackOfAds in the browser window that opens and choose Allow." },
      { title: "Ask", text: "Run /mcp to check jackofads is connected, then ask about your accounts." },
    ],
    notes: "Sign-in opens a browser on the same machine, so it does not work in a headless or SSH session without one.",
  },
];

export interface UseCase {
  slug: string;
  title: string;
  summary: string;
  platforms: PlatformKey[];
  problem: string;
  steps: string[];
  tools: string[];
  prompt: string;
}

export const USE_CASES: UseCase[] = [
  {
    slug: "google-ads-wasted-spend",
    title: "Find and stop wasted Google Ads spend",
    summary: "Find search terms and keywords that spend without converting, and block them in one approved step.",
    platforms: ["google_ads"],
    problem: "Waste hides in search terms nobody reads: broad and phrase match keep paying for queries that never convert.",
    steps: ["Your AI totals wasted spend across the account and lists the worst terms.", "It proposes negative keywords at the right match type.", "You approve; Google Ads gets the negatives. Nothing changes before that."],
    tools: ["analyze_wasted_spend", "analyze_search_terms", "add_negative_keywords"],
    prompt: "How much did I waste on non-converting search terms in the last 30 days? Block the top 10 as phrase negatives.",
  },
  {
    slug: "google-ads-search-terms",
    title: "Search term review and negative keywords",
    summary: "Review search terms in minutes instead of hours, and keep shared negative lists up to date.",
    platforms: ["google_ads"],
    problem: "Reviewing search terms by hand is slow, so it gets skipped, and the same bad queries keep spending.",
    steps: ["Your AI pulls search terms with cost and conversions.", "It groups irrelevant ones and suggests negatives for a campaign or a shared list.", "You approve the batch."],
    tools: ["analyze_search_terms", "add_negative_keywords_to_list", "analyze_pmax_search_terms"],
    prompt: "Review last week's search terms for all Search and Performance Max campaigns and add irrelevant ones to the shared negative list.",
  },
  {
    slug: "budget-shifts",
    title: "Move budget to what converts",
    summary: "See which campaigns are capped by budget and which waste it, then shift budget with approval.",
    platforms: ["google_ads"],
    problem: "Budgets set months ago rarely match where conversions come from today.",
    steps: ["Your AI finds campaigns limited by budget and campaigns with poor returns.", "It proposes new daily budgets.", "You approve, or let an automation rule apply small increases within your limits."],
    tools: ["optimize_budget_allocation", "update_campaign"],
    prompt: "Which campaigns are limited by budget but under target cost per conversion? Propose new budgets.",
  },
  {
    slug: "meta-creative-fatigue",
    title: "Catch Meta creative fatigue early",
    summary: "Find ads whose frequency climbs while results fall, and pause or refresh them.",
    platforms: ["meta_ads"],
    problem: "Meta ads wear out quietly: frequency rises, cost per result creeps up, and nobody notices for weeks.",
    steps: ["Your AI checks frequency and results over time for every ad.", "It lists fatigued ads and their ad sets.", "You approve pausing or re-budgeting them."],
    tools: ["analyze_meta_creative_fatigue", "update_meta_ad_set"],
    prompt: "Which Meta ads show creative fatigue over the last 14 days? Pause the worst ad set.",
  },
  {
    slug: "meta-catalog-waste",
    title: "Cut wasted spend in Meta catalog ads",
    summary: "Find catalog products that spend without selling.",
    platforms: ["meta_ads"],
    problem: "Advantage+ catalog ads spread spend across every product, including ones that never sell.",
    steps: ["Your AI ranks catalog products by spend and purchases.", "It flags products that only cost money.", "You decide what to exclude."],
    tools: ["analyze_meta_catalog_waste"],
    prompt: "Which catalog products spent the most last month without a purchase?",
  },
  {
    slug: "conversion-tracking-audit",
    title: "Audit conversion tracking across GA4, Tag Manager and Google Ads",
    summary: "Check that conversions are tagged, counted and matched across all three, in one conversation.",
    platforms: ["google_tag_manager", "google_analytics", "google_ads"],
    problem: "When tracking breaks, ads keep optimising on bad data. The cause is usually split across GTM, GA4 and Google Ads.",
    steps: ["Your AI audits the GTM container and the tracking set-up.", "It compares GA4 conversions and UTM tagging with Google Ads.", "It drafts fixes; publishing a GTM version waits for your approval."],
    tools: ["audit_tracking_setup", "audit_gtm_container", "compare_conversion_tracking", "audit_utm_tagging"],
    prompt: "Audit my conversion tracking end to end: GTM tags, GA4 key events and Google Ads conversions.",
  },
  {
    slug: "paid-organic-overlap",
    title: "Stop paying for clicks you already get free",
    summary: "Compare Google Ads keywords with Search Console queries you already rank for.",
    platforms: ["google_ads", "google_search_console"],
    problem: "Brand and top-ranking queries often get paid clicks you would have earned organically.",
    steps: ["Your AI matches ad keywords with Search Console queries and positions.", "It lists overlap where you rank in the top results.", "You decide where to lower bids or test pausing."],
    tools: ["analyze_paid_organic_overlap", "find_organic_keyword_gaps", "find_converting_terms_without_content"],
    prompt: "Where am I paying for clicks on queries I already rank top 3 for organically?",
  },
  {
    slug: "landing-page-audit",
    title: "Check every ad's landing page",
    summary: "Find ads that send people to broken, slow or redirected pages.",
    platforms: ["google_ads"],
    problem: "A broken landing page keeps spending until someone clicks the ad and notices.",
    steps: ["Your AI checks the final URL of every active ad.", "It reports errors and redirects.", "You fix or pause the ads, with approval."],
    tools: ["audit_ad_landing_pages"],
    prompt: "Check all landing pages in my active ads and list any that return errors.",
  },
  {
    slug: "weekly-report",
    title: "Weekly cross-platform report",
    summary: "One plain-language report across Google Ads, Meta and GA4.",
    platforms: ["google_ads", "meta_ads", "google_analytics"],
    problem: "Weekly reporting means exporting from three platforms and stitching spreadsheets.",
    steps: ["Your AI pulls spend and results from each platform.", "It adds GA4 conversions by channel.", "It writes the summary, with what changed and why."],
    tools: ["get_campaign_performance", "get_meta_campaign_performance", "get_ga4_traffic_by_channel", "explain_performance_anomaly"],
    prompt: "Write last week's report across Google Ads, Meta and GA4: spend, conversions, cost per conversion and what changed.",
  },
  {
    slug: "bing-indexing",
    title: "Get new pages indexed by Bing",
    summary: "Find crawl issues and submit new URLs to Bing.",
    platforms: ["bing_webmaster"],
    problem: "New pages can take weeks to appear in Bing, and crawl errors go unnoticed.",
    steps: ["Your AI lists crawl issues and checks your submission quota.", "It submits new URLs, after your approval."],
    tools: ["get_bing_crawl_issues", "get_bing_submission_quota", "submit_bing_urls"],
    prompt: "List Bing crawl errors on my site and submit the new blog posts for indexing.",
  },
];

export interface Comparison {
  slug: string;
  name: string;
  title: string;
  summary: string;
  checked: string;
  sources: string[];
  rows: { label: string; us: string; them: string }[];
  choose: { us: string[]; them: string[] };
}

export const COMPARISONS: Comparison[] = [
  {
    slug: "jackofads-vs-notfair",
    name: "NotFair",
    title: "JackOfAds vs NotFair",
    summary: "Both connect AI apps to ad platforms through MCP. The difference is where approval happens and which platforms are covered.",
    checked: "2026-12-01",
    sources: ["https://notfair.co/"],
    rows: [
      { label: "How changes are approved", us: "Held by the server in an approval queue until a person approves in the browser; the AI cannot approve itself", them: "The AI asks you in the chat before it runs a change (per its tool instructions)" },
      { label: "Platforms", us: "Google Ads, Meta Ads, Search Console, GA4, Tag Manager, Bing Webmaster", them: "Google Ads, Meta, X, LinkedIn, Reddit, TikTok, Search Console, GA4, Business Profile, GoHighLevel, WordPress" },
      { label: "Tool design", us: `${TOOL_COUNT} named tools`, them: "4 entry tools (search and run) over about 159 capabilities" },
      { label: "Automation", us: "Owner-set rules auto-approve small pauses and budget changes within limits", them: "Guardrails cap bid and budget changes per operation" },
      { label: "Pricing", us: "Free during early access", them: "Free tier of 300 operations a month; paid plans from about $79 a month (annual)" },
    ],
    choose: { us: ["You want every change to wait for a person, enforced by the server", "You need Tag Manager or Bing Webmaster"], them: ["You need X, LinkedIn, Reddit or TikTok ads", "You want WordPress or GoHighLevel in the same connector"] },
  },
  {
    slug: "jackofads-vs-adspirer",
    name: "Adspirer",
    title: "JackOfAds vs Adspirer",
    summary: "Both are MCP servers for paid media with approvals. Adspirer covers more ad networks; JackOfAds puts every change behind a server-side approval queue.",
    checked: "2026-12-01",
    sources: ["https://www.adspirer.com/", "https://www.adspirer.com/pricing"],
    rows: [
      { label: "How changes are approved", us: "Every change waits in a server-enforced queue; the AI cannot approve itself", them: "High-impact changes wait for approval; new campaigns start paused (per its site)" },
      { label: "Ad platforms", us: "Google Ads, Meta Ads", them: "Google Ads, Meta, Amazon, ChatGPT Ads, LinkedIn, TikTok" },
      { label: "Search and analytics", us: "Search Console, GA4, Tag Manager, Bing Webmaster", them: "GA4 and Klaviyo on paid plans (per its pricing page)" },
      { label: "Monitoring", us: "Activity log and approvals; scheduled monitors are on the roadmap", them: "Monitors, alerts and scheduled email briefs" },
      { label: "Pricing", us: "Free during early access", them: "Free tier of 15 tasks a month; paid plans from $40 a month" },
    ],
    choose: { us: ["You want organic search and tracking (Search Console, GTM, Bing) next to your ads", "You want a strict approval queue for every change"], them: ["You run Amazon, LinkedIn, TikTok or ChatGPT ads", "You want scheduled monitors and email briefs today"] },
  },
  {
    slug: "jackofads-vs-google-ads-mcp",
    name: "Google's open-source Google Ads MCP server",
    title: "JackOfAds vs Google's Google Ads MCP server",
    summary: "Google publishes an open-source MCP server for the Google Ads API that you run yourself. JackOfAds is hosted, makes the full range of changes behind approvals, and adds five more platforms.",
    checked: "2026-12-01",
    sources: ["https://github.com/googleads/google-ads-mcp"],
    rows: [
      { label: "Hosting", us: "Hosted: add one address to your AI app and sign in", them: "You run it yourself and set up Google Cloud credentials" },
      { label: "Changes", us: "Campaigns, ad groups, ads, keywords, budgets, bids, assets and more, each held for approval", them: "Reporting (GAQL), plus a few guarded changes: assets, video uploads and labels, with a propose-and-confirm step (per its README)" },
      { label: "Platforms", us: "Google Ads plus Meta, Search Console, GA4, Tag Manager and Bing", them: "Google Ads" },
      { label: "Price", us: "Free during early access", them: "Free and open source; you pay for your own hosting" },
    ],
    choose: { us: ["You want to change campaigns, budgets and keywords, with approvals", "You do not want to host anything"], them: ["You mainly need Google Ads reporting", "You prefer to run open-source software yourself"] },
  },  {
    slug: "jackofads-vs-pipeboard",
    name: "Pipeboard",
    title: "JackOfAds vs Pipeboard",
    summary: "Both are hosted MCP servers that let Claude, ChatGPT and Cursor work on your ad accounts. Pipeboard covers many more ad networks; JackOfAds holds every change in a server-side approval queue and adds Tag Manager and Bing Webmaster Tools.",
    checked: "2026-12-02",
    sources: ["https://pipeboard.co", "https://pipeboard.co/google-mcp", "https://pipeboard.co/pricing/usd", "https://github.com/pipeboard-co/meta-ads-mcp"],
    rows: [
      { label: "How changes are approved", us: "Held by the server in an approval queue; a person approves in the browser; the AI cannot approve itself", them: "Your AI asks before acting, with explicit confirmation on every write; new campaigns start paused (per its site and repo)" },
      { label: "Ad platforms", us: "Google Ads, Meta Ads", them: "Meta, Google Ads, TikTok, Microsoft Ads, LinkedIn, Snap, Reddit, Pinterest, Amazon Ads and more" },
      { label: "Search and analytics", us: "Search Console, GA4, Tag Manager, Bing Webmaster Tools", them: "GA4, Search Console and Merchant Center; Tag Manager not listed" },
      { label: "Pricing", us: "Free during early access", them: "Free plan with 30 tool runs a week and 2 ad accounts; paid from US$29.90 a month, priced by number of ad accounts" },
    ],
    choose: { us: ["You want every change to wait in a queue a person approves outside the chat", "You need Tag Manager or Bing Webmaster Tools"], them: ["You run TikTok, LinkedIn, Microsoft, Amazon or other networks", "You need Merchant Center or Search Ads 360"] },
  },
  {
    slug: "jackofads-vs-madgicx",
    name: "Madgicx",
    title: "JackOfAds vs Madgicx",
    summary: "Madgicx is an AI ads manager built around Meta, with deep creative and tracking tools. JackOfAds lets your own AI app work on Google Ads with full read and write, plus Meta, Search Console, GA4, Tag Manager and Bing.",
    checked: "2026-12-02",
    sources: ["https://madgicx.com", "https://madgicx.com/mcp", "https://madgicx.com/pricing", "https://academy.madgicx.com/lessons/what-is-madgicx"],
    rows: [
      { label: "What it is", us: "An MCP server: your AI app (Claude, ChatGPT, Cursor) does the work", them: "An AI ads manager for Meta, with its own app and an MCP server" },
      { label: "Google Ads", us: "Read and write, every change held for approval", them: "Its Google Ads MCP server is read-only (per its MCP page)" },
      { label: "How changes are approved", us: "Server-side approval queue for every change", them: "Every Meta change waits for your yes (per its MCP page)" },
      { label: "Search and analytics", us: "Search Console, GA4, Tag Manager, Bing Webmaster Tools", them: "GA4 in its reports; Search Console, Tag Manager and Bing not offered" },
      { label: "Pricing", us: "Free during early access", them: "From US$45 a month (under $1K monthly ad spend), rising with ad spend; 7-day free trial" },
    ],
    choose: { us: ["You want your AI to change Google Ads, not only read it", "You want search and tracking data next to your ads"], them: ["Your spend is mostly Meta and you want its creative and attribution tools", "You want a full ads app rather than working in an AI chat"] },
  },
  {
    slug: "jackofads-vs-birch",
    name: "Birch (formerly Revealbot)",
    title: "JackOfAds vs Birch (Revealbot)",
    summary: "Birch, formerly Revealbot, runs automation rules and bulk ad launches for paid social. JackOfAds lets your AI app change campaigns, ads and budgets directly, each held until a person approves it.",
    checked: "2026-12-02",
    sources: ["https://bir.ch", "https://bir.ch/mcp", "https://bir.ch/pricing", "https://help.bir.ch/en/articles/16097668-setting-up-birch-mcp"],
    rows: [
      { label: "What it is", us: "An MCP server for your AI app, with approvals", them: "Automation rules and bulk ad launching, with an MCP server" },
      { label: "What the AI can change", us: "Campaigns, ad groups and ad sets, ads, keywords, budgets, bids and more", them: "Automation rules only; its MCP cannot create, edit, pause or delete campaigns, ad sets or ads (per its help center)" },
      { label: "How changes run", us: "Each change waits for a person, or an owner-set rule within limits", them: "Rules run on their own, checked every 15 minutes" },
      { label: "Platforms", us: "Google Ads, Meta Ads, Search Console, GA4, Tag Manager, Bing Webmaster Tools", them: "Meta, Google, Snapchat, TikTok" },
      { label: "Pricing", us: "Free during early access", them: "From US$49 a month, by monthly ad spend; 14-day free trial" },
    ],
    choose: { us: ["You want the AI to make the changes, with a person approving each", "You need search, analytics and tracking alongside ads"], them: ["You want rules that run every 15 minutes without anyone in the loop", "You launch ads in bulk across many accounts, or run Snapchat and TikTok"] },
  },
  {
    slug: "jackofads-vs-optmyzr",
    name: "Optmyzr",
    title: "JackOfAds vs Optmyzr",
    summary: "Optmyzr is established PPC management software with a rule engine, alerts and an MCP server. JackOfAds is an MCP server first: your AI app can make many more kinds of change, each held for approval, across ads, search and tracking.",
    checked: "2026-12-02",
    sources: ["https://www.optmyzr.com", "https://www.optmyzr.com/solutions/optmyzr-mcp/", "https://www.optmyzr.com/solutions/rule-engine/", "https://www.optmyzr.com/pricing/"],
    rows: [
      { label: "What the AI can change", us: "Campaigns, ad groups, ads, keywords, budgets, bids, assets and more", them: "Its MCP writes positive and negative keywords; Rule Engine strategies are drafted for review (per its MCP page)" },
      { label: "How changes are approved", us: "Server-side approval queue for every change", them: "Nothing reaches your account until you confirm it, with a mandatory preview step (per its MCP page)" },
      { label: "Platforms", us: "Google Ads, Meta Ads, Search Console, GA4, Tag Manager, Bing Webmaster Tools", them: "Google Ads, Microsoft Ads, Amazon, Meta, LinkedIn, TikTok; GA4 in its MCP" },
      { label: "Pricing", us: "Free during early access", them: "From US$209 a month billed annually (up to $25K monthly ad spend); 14-day free trial" },
    ],
    choose: { us: ["You want your AI to make a wide range of changes, each approved", "You need Search Console, Tag Manager or Bing Webmaster Tools"], them: ["You want a mature PPC toolset: rule engine, alerts, benchmarks", "You manage Amazon or Microsoft Ads, or many agency accounts"] },
  },
];

/** Platform × AI app pages: /google-ads-claude, /meta-ads-chatgpt, ... */
export const PLATFORM_CLIENT_PAGES = PLATFORMS.flatMap((p) => CLIENTS.map((c) => ({ slug: `${p.base}-${c.slug}`, platform: p, client: c })));

export const platformBySlug = (slug: string) => PLATFORMS.find((p) => p.slug === slug);
export const platformByKey = (key: PlatformKey) => PLATFORMS.find((p) => p.key === key)!;

// Build-time check: every tool named on the site must be a real tool.
const named = [...PLATFORMS.flatMap((p) => p.jobs.flatMap((j) => j.tools)), ...USE_CASES.flatMap((u) => u.tools)];
const missing = named.filter((n) => !TOOL_NAMES.has(n));
if (missing.length) throw new Error(`Site content names tools that do not exist: ${[...new Set(missing)].join(", ")}`);
