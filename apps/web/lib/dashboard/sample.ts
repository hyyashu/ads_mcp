import type { Approval, ApiToken, AuditEvent, AutomationRules, Connection, Me, Member, UsageDay } from "./types";

/**
 * Example data for the dashboard until the server's /api endpoints exist. Every page shows a small "Example data" note
 * while these are in use (see api.ts `isSample`).
 */

const now = Date.now();
const ago = (min: number) => new Date(now - min * 60_000).toISOString();
const ahead = (min: number) => new Date(now + min * 60_000).toISOString();

const gAds = { id: "acc_1", platform: "google_ads" as const, name: "Acme · Main", externalId: "488-059-4061" };
const meta = { id: "acc_2", platform: "meta_ads" as const, name: "Acme Store", externalId: "act_1607934029" };

export const me: Me = { email: "alex@acme.com", role: "owner", workspace: "Acme Inc." };

export const approvals: Approval[] = [
  {
    id: "apr_101",
    tool: "add_negative_keywords",
    risk: "write",
    summary: "Add 3 negative keywords to Spring Sale · Search",
    status: "pending",
    account: gAds,
    changeSet: {
      currency_code: "USD",
      time_zone: "America/New_York",
      operations: 3,
      risk_reason: "Adds negative keywords; can only narrow where ads show.",
      changes: [
        { resource: "campaign_criterion", id: "new", name: "free ad templates", field: "negative_keyword", before: null, after: "free ad templates (phrase)", unit: "text", effect: "create" },
        { resource: "campaign_criterion", id: "new", name: "google ads jobs", field: "negative_keyword", before: null, after: "google ads jobs (phrase)", unit: "text", effect: "create" },
        { resource: "campaign_criterion", id: "new", name: "what is ppc", field: "negative_keyword", before: null, after: "what is ppc (phrase)", unit: "text", effect: "create" },
      ],
    },
    requestedVia: "Claude",
    requestedBy: "alex@acme.com",
    decidedBy: null,
    approvedByRule: null,
    reason: "These 3 terms spent $499 in 30 days with no conversions.",
    createdAt: ago(4),
    expiresAt: ahead(60 * 24 - 4),
    decidedAt: null,
  },
  {
    id: "apr_102",
    tool: "update_campaign",
    risk: "high_impact",
    summary: "Raise the daily budget of Brand · Search from $40 to $55",
    status: "pending",
    account: gAds,
    changeSet: {
      currency_code: "USD",
      time_zone: "America/New_York",
      operations: 1,
      risk_reason: "Increases spend by $15 a day (37.5%), above the automation limit of 20%.",
      changes: [{ resource: "campaign", id: "20419", name: "Brand · Search", field: "daily_budget", before: 40, after: 55, unit: "currency", effect: "increase_spend" }],
    },
    requestedVia: "ChatGPT",
    requestedBy: "sam@acme.com",
    decidedBy: null,
    approvedByRule: null,
    reason: "Budget runs out by 2pm on weekdays; cost per conversion is $18 under target.",
    createdAt: ago(26),
    expiresAt: ahead(60 * 23),
    decidedAt: null,
  },
  {
    id: "apr_103",
    tool: "update_meta_ad_set",
    risk: "write",
    summary: "Pause ad set “Retargeting 30d”",
    status: "pending",
    account: meta,
    changeSet: {
      currency_code: "USD",
      time_zone: "America/Los_Angeles",
      operations: 1,
      risk_reason: "Pausing stops spend.",
      changes: [{ resource: "ad_set", id: "23851", name: "Retargeting 30d", field: "status", before: "ACTIVE", after: "PAUSED", unit: "status", effect: "pause" }],
    },
    requestedVia: "Claude",
    requestedBy: "alex@acme.com",
    decidedBy: null,
    approvedByRule: null,
    reason: "Frequency is 9.4 and cost per purchase doubled in 14 days.",
    createdAt: ago(58),
    expiresAt: ahead(60 * 22),
    decidedAt: null,
  },
  {
    id: "apr_104",
    tool: "remove_ad_group",
    risk: "destructive",
    summary: "Remove ad group “Black Friday 2025”",
    status: "pending",
    account: gAds,
    changeSet: {
      currency_code: "USD",
      time_zone: "America/New_York",
      operations: 1,
      risk_reason: "Removing cannot be undone.",
      changes: [{ resource: "ad_group", id: "88412", name: "Black Friday 2025", field: "status", before: "PAUSED", after: "REMOVED", unit: "status", effect: "remove" }],
    },
    requestedVia: "Cursor",
    requestedBy: "alex@acme.com",
    decidedBy: null,
    approvedByRule: null,
    reason: null,
    createdAt: ago(130),
    expiresAt: ahead(60 * 20),
    decidedAt: null,
  },
  {
    id: "apr_090",
    tool: "update_keyword",
    risk: "write",
    summary: "Lower bids on 4 keywords in Generic · Search",
    status: "executed",
    account: gAds,
    changeSet: null,
    requestedVia: "Claude",
    requestedBy: "alex@acme.com",
    decidedBy: "alex@acme.com",
    approvedByRule: null,
    reason: null,
    createdAt: ago(60 * 20),
    expiresAt: ago(60 * -4),
    decidedAt: ago(60 * 19),
  },
  {
    id: "apr_089",
    tool: "bulk_update_keyword_status",
    risk: "write",
    summary: "Pause keyword “cheap ppc tool”",
    status: "executed",
    account: gAds,
    changeSet: null,
    requestedVia: "Claude",
    requestedBy: "alex@acme.com",
    decidedBy: null,
    approvedByRule: "pause",
    reason: null,
    createdAt: ago(60 * 26),
    expiresAt: ago(60 * -2),
    decidedAt: ago(60 * 26),
  },
  {
    id: "apr_085",
    tool: "update_campaign",
    risk: "high_impact",
    summary: "Raise the daily budget of Prospecting from $80 to $200",
    status: "rejected",
    account: meta,
    changeSet: null,
    requestedVia: "ChatGPT",
    requestedBy: "sam@acme.com",
    decidedBy: "alex@acme.com",
    approvedByRule: null,
    reason: null,
    createdAt: ago(60 * 50),
    expiresAt: ago(60 * 26),
    decidedAt: ago(60 * 49),
  },
  {
    id: "apr_081",
    tool: "create_search_campaign",
    risk: "write",
    summary: "Create paused Search campaign “Pricing page”",
    status: "failed",
    account: gAds,
    changeSet: null,
    requestedVia: "Codex",
    requestedBy: "alex@acme.com",
    decidedBy: "alex@acme.com",
    approvedByRule: null,
    reason: null,
    createdAt: ago(60 * 74),
    expiresAt: ago(60 * 50),
    decidedAt: ago(60 * 73),
  },
];

export const connections: Connection[] = [
  {
    id: "conn_1",
    platform: "google_ads",
    status: "active",
    externalUser: "alex@acme.com",
    connectedBy: "alex@acme.com",
    createdAt: ago(60 * 24 * 21),
    accounts: [
      { id: "acc_1", externalId: "488-059-4061", displayName: "Acme · Main", access: "write", currencyCode: "USD" },
      { id: "acc_3", externalId: "302-118-9920", displayName: "Acme · EU", access: "read", currencyCode: "EUR" },
    ],
  },
  {
    id: "conn_2",
    platform: "meta_ads",
    status: "needs_reauth",
    externalUser: "Alex Morgan",
    connectedBy: "alex@acme.com",
    createdAt: ago(60 * 24 * 58),
    accounts: [{ id: "acc_2", externalId: "act_1607934029", displayName: "Acme Store", access: "write", currencyCode: "USD" }],
  },
  {
    id: "conn_3",
    platform: "google_search_console",
    status: "active",
    externalUser: "alex@acme.com",
    connectedBy: "alex@acme.com",
    createdAt: ago(60 * 24 * 21),
    accounts: [{ id: "acc_4", externalId: "sc-domain:acme.com", displayName: "acme.com", access: "read", currencyCode: null }],
  },
  {
    id: "conn_4",
    platform: "google_analytics",
    status: "active",
    externalUser: "alex@acme.com",
    connectedBy: "alex@acme.com",
    createdAt: ago(60 * 24 * 20),
    accounts: [{ id: "acc_5", externalId: "properties/312004118", displayName: "Acme web", access: "read", currencyCode: "USD" }],
  },
];

export const rules: AutomationRules = {
  pause: { enabled: true },
  budget: { enabled: true, max_increase_pct: 20, max_increase_amount: 25, allow_decrease: true },
  max_auto_per_day: 20,
};
export const autoApprovedToday = 3;

export const activity: AuditEvent[] = [
  { id: "ev_1", event: "approval.requested", user: "alex@acme.com", tool: "add_negative_keywords", account: "Acme · Main", outcome: null, createdAt: ago(4) },
  { id: "ev_2", event: "tool.call", user: "alex@acme.com", tool: "analyze_search_terms", account: "Acme · Main", outcome: "ok", createdAt: ago(5) },
  { id: "ev_3", event: "approval.requested", user: "sam@acme.com", tool: "update_campaign", account: "Acme · Main", outcome: null, createdAt: ago(26) },
  { id: "ev_4", event: "tool.call", user: "sam@acme.com", tool: "get_campaign_performance", account: "Acme · Main", outcome: "ok", createdAt: ago(28) },
  { id: "ev_5", event: "approval.requested", user: "alex@acme.com", tool: "update_meta_ad_set", account: "Acme Store", outcome: null, createdAt: ago(58) },
  { id: "ev_6", event: "tool.call", user: "alex@acme.com", tool: "run_gaql", account: "Acme · Main", outcome: "invalid_argument", createdAt: ago(70) },
  { id: "ev_7", event: "approval.executed", user: "alex@acme.com", tool: "update_keyword", account: "Acme · Main", outcome: "ok", createdAt: ago(60 * 19) },
  { id: "ev_8", event: "approval.auto_approved", user: null, tool: "bulk_update_keyword_status", account: "Acme · Main", outcome: "ok", createdAt: ago(60 * 26) },
  { id: "ev_9", event: "approval.rejected", user: "alex@acme.com", tool: "update_campaign", account: "Acme Store", outcome: null, createdAt: ago(60 * 49) },
  { id: "ev_10", event: "connection.created", user: "alex@acme.com", tool: null, account: "Google Analytics 4", outcome: null, createdAt: ago(60 * 24 * 20) },
  { id: "ev_11", event: "web.login", user: "sam@acme.com", tool: null, account: null, outcome: null, createdAt: ago(60 * 24 * 2) },
];

export const members: Member[] = [
  { id: "u_1", email: "alex@acme.com", role: "owner", createdAt: ago(60 * 24 * 60), lastActive: ago(4) },
  { id: "u_2", email: "sam@acme.com", role: "admin", createdAt: ago(60 * 24 * 30), lastActive: ago(26) },
  { id: "u_3", email: "jordan@acme.com", role: "member", createdAt: ago(60 * 24 * 9), lastActive: ago(60 * 24 * 3) },
];

export const tokens: ApiToken[] = [
  { id: "tok_1", label: "Claude (OAuth)", scopes: ["ads:read", "ads:write"], createdAt: ago(60 * 24 * 21), lastUsedAt: ago(4), expiresAt: null },
  { id: "tok_2", label: "ChatGPT (OAuth)", scopes: ["ads:read", "ads:write"], createdAt: ago(60 * 24 * 12), lastUsedAt: ago(26), expiresAt: null },
  { id: "tok_3", label: "Reporting script", scopes: ["ads:read"], createdAt: ago(60 * 24 * 40), lastUsedAt: ago(60 * 24 * 6), expiresAt: ahead(60 * 24 * 50) },
];

export const usage: UsageDay[] = [42, 58, 31, 12, 9, 64, 77, 81, 49, 55, 18, 11, 70, 88].map((calls, i) => ({
  day: new Date(now - (13 - i) * 86_400_000).toISOString().slice(0, 10),
  calls,
  errors: Math.round(calls * 0.03),
}));
