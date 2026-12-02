/**
 * Products JackOfAds is compared with, and JackOfAds itself: the data behind /compare and /alternatives (their text is MDX
 * in content/compare and content/alternatives). Every fact was checked against the product's own site or repository on
 * CHECKED and lists its sources. Keep claims to what those pages say; re-check before changing them.
 */
export const CHECKED = "2026-12-02";

/** A feature value: yes, no, or a short note when the answer is "partly". */
export type Value = boolean | string;

export interface Product {
  key: string;
  name: string;
  /** Short name for table headers. */
  short: string;
  url: string;
  kind: string;
  platforms: string;
  changes: string;
  control: string;
  price: string;
  bestFor: string;
  /** Feature matrix, keyed by FEATURES[].key. */
  features: Record<FeatureKey, Value>;
  sources: string[];
}

export const FEATURES = [
  { key: "googleAds", label: "Google Ads: read and change" },
  { key: "metaAds", label: "Meta Ads: read and change" },
  { key: "otherAds", label: "TikTok, LinkedIn, Amazon and other ad networks" },
  { key: "gsc", label: "Google Search Console" },
  { key: "ga4", label: "Google Analytics 4" },
  { key: "gtm", label: "Google Tag Manager" },
  { key: "bing", label: "Bing Webmaster Tools" },
  { key: "aiApps", label: "Works inside Claude, ChatGPT and other AI apps (MCP)" },
  { key: "approval", label: "Every change held for a person, enforced by the server" },
  { key: "hosted", label: "Hosted: nothing to install or run" },
  { key: "free", label: "Free to start" },
] as const;
export type FeatureKey = (typeof FEATURES)[number]["key"];

export const PRODUCTS: Record<string, Product> = {
  jackofads: {
    key: "jackofads",
    name: "JackOfAds",
    short: "JackOfAds",
    url: "/",
    kind: "Hosted MCP server for ads, search and analytics",
    platforms: "Google Ads, Meta Ads, Search Console, GA4, Tag Manager, Bing Webmaster Tools",
    changes: "Campaigns, ad groups, ads, keywords, budgets, bids, assets and more (383 tools)",
    control: "Every change waits in a server-side approval queue a person approves in the browser; Google checks Google Ads changes before they are queued",
    price: "Free during early access",
    bestFor: "Ads, organic search and tracking in one connector, with a strict approval step",
    features: { googleAds: true, metaAds: "Rolling out", otherAds: false, gsc: true, ga4: true, gtm: true, bing: true, aiApps: true, approval: true, hosted: true, free: true },
    sources: [],
  },
  adspirer: {
    key: "adspirer",
    name: "Adspirer",
    short: "Adspirer",
    url: "https://www.adspirer.com",
    kind: "Hosted MCP server and ad agents",
    platforms: "Google Ads (incl. Shopping), Meta (incl. catalogs), LinkedIn, TikTok, Amazon, ChatGPT Ads",
    changes: "Creates and changes campaigns",
    control: "“Every high-impact change stays yours to approve”; new campaigns stay paused",
    price: "Free tier of 15 tasks a month; paid from $40 a month",
    bestFor: "Amazon, LinkedIn or TikTok alongside Google and Meta",
    features: { googleAds: true, metaAds: true, otherAds: true, gsc: false, ga4: "Paid plans", gtm: false, bing: false, aiApps: true, approval: "High-impact changes", hosted: true, free: "15 tasks a month" },
    sources: ["https://www.adspirer.com/", "https://www.adspirer.com/pricing"],
  },
  notfair: {
    key: "notfair",
    name: "NotFair",
    short: "NotFair",
    url: "https://notfair.co",
    kind: "Hosted MCP server for ads, sites and CRM",
    platforms: "Google, Meta, X, LinkedIn, Reddit and TikTok ads, plus Search Console, GA4, WordPress, GoHighLevel",
    changes: "Reads and changes",
    control: "“Your AI proposes each change. You approve it before it runs”; out-of-range bid and budget changes are rejected server-side",
    price: "Free tier of 300 operations a month; Growth $950 a year",
    bestFor: "A wide mix of ad, website and CRM tools in one connector",
    features: { googleAds: true, metaAds: true, otherAds: "X, LinkedIn, Reddit, TikTok", gsc: true, ga4: true, gtm: false, bing: false, aiApps: true, approval: "Approve in the chat", hosted: true, free: "300 operations a month" },
    sources: ["https://notfair.co/", "https://notfair.co/pricing"],
  },
  pipeboard: {
    key: "pipeboard",
    name: "Pipeboard",
    short: "Pipeboard",
    url: "https://pipeboard.co",
    kind: "Hosted MCP server for many ad networks",
    platforms: "Meta, Google Ads, TikTok, Microsoft Ads, LinkedIn, Snap, Reddit, Pinterest, Amazon and more, plus GA4, Search Console, Merchant Center",
    changes: "Reads and changes",
    control: "Explicit confirmation on every write; new campaigns start paused",
    price: "Free plan with 30 tool runs a week and 2 ad accounts; paid from US$29.90 a month",
    bestFor: "The widest range of ad networks",
    features: { googleAds: true, metaAds: true, otherAds: true, gsc: "Read-only by default", ga4: true, gtm: false, bing: false, aiApps: true, approval: "Confirm in the chat", hosted: true, free: "30 runs a week" },
    sources: ["https://pipeboard.co", "https://pipeboard.co/google-mcp", "https://pipeboard.co/pricing/usd", "https://github.com/pipeboard-co/meta-ads-mcp"],
  },
  madgicx: {
    key: "madgicx",
    name: "Madgicx",
    short: "Madgicx",
    url: "https://madgicx.com",
    kind: "AI ads manager for Meta, with an MCP server",
    platforms: "Meta (its Google Ads MCP server is read-only)",
    changes: "Meta changes; Google Ads read-only",
    control: "“Every Meta change waits for your yes”",
    price: "From US$45 a month under $1K monthly ad spend, rising with spend; 7-day free trial",
    bestFor: "Meta-heavy accounts that want creative and tracking tools",
    features: { googleAds: "Read-only", metaAds: true, otherAds: "Reports only", gsc: false, ga4: "Reports only", gtm: false, bing: false, aiApps: true, approval: "Asks before Meta changes", hosted: true, free: "7-day trial" },
    sources: ["https://madgicx.com", "https://madgicx.com/mcp", "https://madgicx.com/pricing", "https://academy.madgicx.com/lessons/what-is-madgicx"],
  },
  birch: {
    key: "birch",
    name: "Birch (formerly Revealbot)",
    short: "Birch",
    url: "https://bir.ch",
    kind: "Automation rules and bulk ad launching, with an MCP server",
    platforms: "Meta, Google, Snapchat, TikTok",
    changes: "Rules act on their own; its MCP reads and writes rules only",
    control: "Rules are checked every 15 minutes and run without a person; rules drafted by its AI can be checked before going live",
    price: "From US$49 a month, by ad spend; 14-day free trial",
    bestFor: "Hands-off rules running around the clock",
    features: { googleAds: "Through rules", metaAds: "Through rules", otherAds: "Snapchat, TikTok", gsc: false, ga4: false, gtm: false, bing: false, aiApps: "Edits rules only", approval: false, hosted: true, free: "14-day trial" },
    sources: ["https://bir.ch", "https://bir.ch/mcp", "https://bir.ch/pricing", "https://help.bir.ch/en/articles/16097668-setting-up-birch-mcp"],
  },
  optmyzr: {
    key: "optmyzr",
    name: "Optmyzr",
    short: "Optmyzr",
    url: "https://www.optmyzr.com",
    kind: "PPC management suite, with an MCP server",
    platforms: "Google Ads, Microsoft Ads, Amazon, Meta, LinkedIn, TikTok",
    changes: "Its MCP writes positive and negative keywords; the rule engine can apply rule changes",
    control: "“Nothing reaches your account until you confirm it” (MCP); rule changes can be set to apply automatically",
    price: "From US$209 a month billed annually; 14-day free trial",
    bestFor: "Agencies that want a mature rule engine, alerts and many channels",
    features: { googleAds: "Keywords via MCP; full suite in its app", metaAds: "In its app", otherAds: true, gsc: false, ga4: "In its MCP", gtm: false, bing: false, aiApps: true, approval: "Preview and confirm", hosted: true, free: "14-day trial" },
    sources: ["https://www.optmyzr.com", "https://www.optmyzr.com/solutions/optmyzr-mcp/", "https://www.optmyzr.com/solutions/rule-engine/", "https://www.optmyzr.com/pricing/"],
  },
  googleAdsMcp: {
    key: "googleAdsMcp",
    name: "Google Ads MCP server (Google)",
    short: "Google's server",
    url: "https://github.com/googleads/google-ads-mcp",
    kind: "Official open-source MCP server you host yourself",
    platforms: "Google Ads",
    changes: "Reporting; writes limited to assets, video uploads and labels",
    control: "Two-step Propose & Confirm: validate first, then confirm with a checksum",
    price: "Free (Apache-2.0); you pay for your own hosting",
    bestFor: "Reporting on your own infrastructure, open source",
    features: { googleAds: "Reports; assets and labels only", metaAds: false, otherAds: false, gsc: false, ga4: false, gtm: false, bing: false, aiApps: true, approval: "Propose and confirm", hosted: false, free: "Open source" },
    sources: ["https://github.com/googleads/google-ads-mcp"],
  },
  metaAdsMcp: {
    key: "metaAdsMcp",
    name: "Meta Ads MCP server (Meta)",
    short: "Meta's server",
    url: "https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview",
    kind: "Official MCP server hosted by Meta",
    platforms: "Meta",
    changes: "Creates, edits and deletes campaigns, ad sets and ads",
    control: "Rules define the actions an AI agent can and cannot take on an ad account",
    price: "No price published; access is rolling out",
    bestFor: "Meta-only teams who want Meta's own server",
    features: { googleAds: false, metaAds: true, otherAds: false, gsc: false, ga4: false, gtm: false, bing: false, aiApps: true, approval: "Rules you set", hosted: true, free: "No price published" },
    sources: ["https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/", "https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview"],
  },
  windsor: {
    key: "windsor",
    name: "Windsor.ai MCP",
    short: "Windsor.ai",
    url: "https://windsor.ai/connect/google-ads-mcp/",
    kind: "Hosted MCP server from a data connector",
    platforms: "Google Ads, Meta and many other data sources",
    changes: "Reads and writes Google Ads",
    control: "New campaigns, ad groups and ads are created paused; no approval step described",
    price: "Free plan with 1 data source; paid from $19 a month billed annually",
    bestFor: "Teams already using Windsor.ai for data",
    features: { googleAds: true, metaAds: "Data", otherAds: "Data", gsc: "Not stated", ga4: "Not stated", gtm: "Not stated", bing: "Not stated", aiApps: true, approval: false, hosted: true, free: "1 data source" },
    sources: ["https://windsor.ai/connect/google-ads-mcp/"],
  },
};

export const product = (key: string): Product => {
  const p = PRODUCTS[key];
  if (!p) throw new Error(`Unknown product "${key}" (lib/site/products.ts)`);
  return p;
};

/** Why JackOfAds is our pick, in facts the reader can check on this page. */
export const WHY_JACKOFADS = [
  "Every change waits in an approval queue enforced by the server; the AI app cannot approve its own changes",
  "Google checks each Google Ads change before it is queued, so impossible changes are refused straight away",
  "Ads, Search Console, GA4, Tag Manager and Bing Webmaster Tools in one connector, 383 tools",
  "Hosted, works in Claude, ChatGPT, Cursor, Claude Code, Codex and Gemini CLI",
  "Free during early access",
];

export const fmtDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
