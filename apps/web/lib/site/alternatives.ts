/**
 * "X alternatives" pages (/alternatives/<slug>): every product here was checked against its own site or repository on
 * CHECKED, and each fact names its source. Keep claims to what those pages say; re-check before changing them.
 */
export const CHECKED = "2026-12-02";

export interface Product {
  key: string;
  name: string;
  url: string;
  kind: string;
  platforms: string;
  /** What the AI (or the tool) can change. */
  changes: string;
  /** How changes are controlled, in the product's own terms. */
  control: string;
  price: string;
  bestFor: string;
  sources: string[];
  /** Our comparison page with this product, if there is one. */
  compare?: string;
}

export const PRODUCTS: Record<string, Product> = {
  jackofads: {
    key: "jackofads",
    name: "JackOfAds",
    url: "/",
    kind: "Hosted MCP server",
    platforms: "Google Ads, Meta Ads, Search Console, GA4, Tag Manager, Bing Webmaster Tools",
    changes: "Campaigns, ad groups, ads, keywords, budgets, bids, assets and more (383 tools)",
    control: "Every change waits in a server-side approval queue a person approves in the browser; Google checks Google Ads changes before they are queued",
    price: "Free during early access",
    bestFor: "Ads, organic search and tracking in one connector, with a strict approval step",
    sources: [],
  },
  adspirer: {
    key: "adspirer",
    name: "Adspirer",
    url: "https://www.adspirer.com",
    kind: "Hosted MCP server and ad agents",
    platforms: "Google Ads (incl. Shopping), Meta (incl. catalogs), LinkedIn, TikTok, Amazon, ChatGPT Ads",
    changes: "Creates and changes campaigns",
    control: "“Every high-impact change stays yours to approve”; new campaigns stay paused",
    price: "Free tier of 15 tasks a month; paid from $40 a month",
    bestFor: "Amazon, LinkedIn or TikTok alongside Google and Meta",
    sources: ["https://www.adspirer.com/", "https://www.adspirer.com/pricing"],
    compare: "jackofads-vs-adspirer",
  },
  notfair: {
    key: "notfair",
    name: "NotFair",
    url: "https://notfair.co",
    kind: "Hosted MCP server",
    platforms: "Google, Meta, X, LinkedIn, Reddit and TikTok ads, plus Search Console, GA4, WordPress, GoHighLevel",
    changes: "Reads and changes",
    control: "“Your AI proposes each change. You approve it before it runs”; out-of-range bid and budget changes are rejected server-side",
    price: "Free tier of 300 operations a month; Growth $950 a year",
    bestFor: "A wide mix of ad, website and CRM tools in one connector",
    sources: ["https://notfair.co/", "https://notfair.co/pricing"],
    compare: "jackofads-vs-notfair",
  },
  pipeboard: {
    key: "pipeboard",
    name: "Pipeboard",
    url: "https://pipeboard.co",
    kind: "Hosted MCP server",
    platforms: "Meta, Google Ads, TikTok, Microsoft Ads, LinkedIn, Snap, Reddit, Pinterest, Amazon and more, plus GA4, Search Console, Merchant Center",
    changes: "Reads and changes",
    control: "Explicit confirmation on every write; new campaigns start paused",
    price: "Free plan with 30 tool runs a week and 2 ad accounts; paid from US$29.90 a month",
    bestFor: "The widest range of ad networks",
    sources: ["https://pipeboard.co", "https://pipeboard.co/pricing/usd", "https://github.com/pipeboard-co/meta-ads-mcp"],
    compare: "jackofads-vs-pipeboard",
  },
  madgicx: {
    key: "madgicx",
    name: "Madgicx",
    url: "https://madgicx.com",
    kind: "AI ads manager for Meta, with an MCP server",
    platforms: "Meta (its Google Ads MCP server is read-only)",
    changes: "Meta changes; Google Ads read-only",
    control: "“Every Meta change waits for your yes”",
    price: "From US$45 a month under $1K monthly ad spend, rising with spend; 7-day free trial",
    bestFor: "Meta-heavy accounts that want creative and tracking tools",
    sources: ["https://madgicx.com/mcp", "https://madgicx.com/pricing"],
    compare: "jackofads-vs-madgicx",
  },
  birch: {
    key: "birch",
    name: "Birch (formerly Revealbot)",
    url: "https://bir.ch",
    kind: "Automation rules and bulk ad launching, with an MCP server",
    platforms: "Meta, Google, Snapchat, TikTok",
    changes: "Rules act on their own; its MCP reads and writes rules only",
    control: "Rules are checked every 15 minutes and run without a person; rules drafted by its AI can be checked before going live",
    price: "From US$49 a month, by ad spend; 14-day free trial",
    bestFor: "Hands-off rules running around the clock",
    sources: ["https://bir.ch", "https://bir.ch/pricing", "https://help.bir.ch/en/articles/16097668-setting-up-birch-mcp"],
    compare: "jackofads-vs-birch",
  },
  optmyzr: {
    key: "optmyzr",
    name: "Optmyzr",
    url: "https://www.optmyzr.com",
    kind: "PPC management suite, with an MCP server",
    platforms: "Google Ads, Microsoft Ads, Amazon, Meta, LinkedIn, TikTok",
    changes: "Its MCP writes positive and negative keywords; the rule engine can apply rule changes",
    control: "“Nothing reaches your account until you confirm it” (MCP); rule changes can be set to apply automatically",
    price: "From US$209 a month billed annually; 14-day free trial",
    bestFor: "Agencies that want a mature rule engine, alerts and many channels",
    sources: ["https://www.optmyzr.com/solutions/optmyzr-mcp/", "https://www.optmyzr.com/pricing/"],
    compare: "jackofads-vs-optmyzr",
  },
  googleAdsMcp: {
    key: "googleAdsMcp",
    name: "Google Ads MCP server (Google)",
    url: "https://github.com/googleads/google-ads-mcp",
    kind: "Official open-source MCP server you host yourself",
    platforms: "Google Ads",
    changes: "Reporting; writes limited to assets, video uploads and labels",
    control: "Two-step Propose & Confirm: validate first, then confirm with a checksum",
    price: "Free (Apache-2.0); you pay for your own hosting",
    bestFor: "Reporting on your own infrastructure, open source",
    sources: ["https://github.com/googleads/google-ads-mcp"],
    compare: "jackofads-vs-google-ads-mcp",
  },
  metaAdsMcp: {
    key: "metaAdsMcp",
    name: "Meta Ads MCP server (Meta)",
    url: "https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview",
    kind: "Official MCP server hosted by Meta",
    platforms: "Meta",
    changes: "Creates, edits and deletes campaigns, ad sets and ads",
    control: "Rules define the actions an AI agent can and cannot take on an ad account",
    price: "No price published; access is rolling out",
    bestFor: "Meta-only teams who want Meta's own server",
    sources: ["https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/"],
  },
  windsor: {
    key: "windsor",
    name: "Windsor.ai MCP",
    url: "https://windsor.ai/connect/google-ads-mcp/",
    kind: "Hosted MCP server from a data connector",
    platforms: "Google Ads, Meta and many other data sources",
    changes: "Reads and writes Google Ads",
    control: "New campaigns, ad groups and ads are created paused; no approval step described",
    price: "Free plan with 1 data source; paid from $19 a month billed annually",
    bestFor: "Teams already using Windsor.ai for data",
    sources: ["https://windsor.ai/connect/google-ads-mcp/"],
  },
};

export interface Alternatives {
  slug: string;
  target: string;
  /** Honest reasons someone might look elsewhere, each from the product's own pages. */
  reasons: string[];
  /** Products to list after JackOfAds, in order. */
  list: string[];
}

export const ALTERNATIVES: Alternatives[] = [
  {
    slug: "adspirer-alternatives",
    target: "adspirer",
    reasons: ["Its free tier is 15 tasks a month", "No Search Console, Tag Manager or Bing Webmaster Tools; GA4 is on paid plans (per its pricing page)", "You want every change, not only high-impact ones, held for approval"],
    list: ["pipeboard", "notfair", "googleAdsMcp", "metaAdsMcp", "optmyzr", "windsor"],
  },
  {
    slug: "notfair-alternatives",
    target: "notfair",
    reasons: ["After the free 300 operations a month, the paid plan is $950 a year", "No Tag Manager or Bing Webmaster Tools", "You prefer a separate approval queue to approving inside the chat"],
    list: ["adspirer", "pipeboard", "googleAdsMcp", "metaAdsMcp", "windsor"],
  },
  {
    slug: "pipeboard-alternatives",
    target: "pipeboard",
    reasons: ["Changes are confirmed in the conversation rather than in a separate approval queue", "Tag Manager is not listed", "The free plan is limited to 30 tool runs a week and 2 ad accounts"],
    list: ["adspirer", "notfair", "metaAdsMcp", "googleAdsMcp", "windsor"],
  },
  {
    slug: "madgicx-alternatives",
    target: "madgicx",
    reasons: ["Its Google Ads MCP server is read-only", "Priced by ad spend, from US$45 a month", "No Search Console, Tag Manager or Bing Webmaster Tools"],
    list: ["pipeboard", "metaAdsMcp", "adspirer", "birch", "optmyzr"],
  },
  {
    slug: "revealbot-alternatives",
    target: "birch",
    reasons: ["Its MCP server edits automation rules only, not campaigns, ad sets or ads", "Rules run on their own, without a person approving each change", "No GA4, Search Console or Tag Manager"],
    list: ["madgicx", "optmyzr", "pipeboard", "adspirer", "metaAdsMcp"],
  },
  {
    slug: "optmyzr-alternatives",
    target: "optmyzr",
    reasons: ["Plans start at US$209 a month billed annually", "Its MCP server writes keywords only", "No Search Console, Tag Manager or Bing Webmaster Tools"],
    list: ["adspirer", "pipeboard", "notfair", "googleAdsMcp", "birch"],
  },
  {
    slug: "google-ads-mcp-alternatives",
    target: "googleAdsMcp",
    reasons: ["You host it yourself and set up Google Cloud credentials", "It cannot change campaigns, budgets or keywords", "It covers Google Ads only"],
    list: ["pipeboard", "adspirer", "notfair", "windsor", "optmyzr"],
  },
];

export const alternativesBySlug = (slug: string) => ALTERNATIVES.find((a) => a.slug === slug);
