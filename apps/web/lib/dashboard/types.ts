/**
 * Dashboard data, shaped like the JackOfAds server's own records (src/db/schema.ts, src/policy/change-set.ts,
 * src/policy/automation.ts) so the /api endpoints can return these objects as they are.
 */

export type Platform = "google_ads" | "meta_ads" | "google_search_console" | "google_analytics" | "google_tag_manager" | "bing_webmaster";
export type Role = "owner" | "admin" | "member";

export type Effect = "increase_spend" | "decrease_spend" | "enable" | "pause" | "create" | "remove" | "neutral";
export type Value = string | number | boolean | null;

export interface Change {
  resource: string;
  id: string;
  name?: string | null;
  field: string;
  before: Value;
  after: Value;
  unit: "currency" | "status" | "text";
  effect: Effect;
}

export interface ChangeSet {
  currency_code: string | null;
  time_zone: string | null;
  operations: number;
  changes: Change[];
  risk_reason: string;
}

export type ApprovalStatus = "pending" | "rejected" | "executing" | "executed" | "failed" | "expired" | "unknown_outcome";
export type Risk = "write" | "high_impact" | "destructive";

export interface Approval {
  id: string;
  tool: string;
  risk: Risk;
  summary: string;
  status: ApprovalStatus;
  account: { id: string; platform: Platform; name: string; externalId: string };
  changeSet: ChangeSet | null;
  /** Which AI app sent it, when known (not recorded by the server yet). */
  requestedVia: string | null;
  requestedBy: string | null;
  decidedBy: string | null;
  approvedByRule: string | null;
  /** The agent's one-line reason, when it gave one. */
  reason: string | null;
  createdAt: string;
  expiresAt: string;
  decidedAt: string | null;
}

export interface ConnectedAccount {
  id: string;
  externalId: string;
  displayName: string;
  access: "read" | "write";
  currencyCode: string | null;
}

export interface Connection {
  id: string;
  platform: Platform;
  status: "active" | "needs_reauth" | "revoked";
  /** The Google email / Meta user behind the grant. */
  externalUser: string | null;
  connectedBy?: string | null;
  createdAt: string;
  /** Meta grants expire; Google ones do not. */
  expiresAt?: string | null;
  accounts: ConnectedAccount[];
}

export interface AutomationRules {
  pause: { enabled: boolean };
  budget: { enabled: boolean; max_increase_pct: number; max_increase_amount: number; allow_decrease: boolean };
  max_auto_per_day: number;
}

export interface AuditEvent {
  id: string;
  event: string;
  user: string | null;
  tool: string | null;
  account: string | null;
  outcome: string | null;
  createdAt: string;
}

export interface Member {
  id: string;
  email: string;
  role: Role;
  createdAt: string;
  lastActive: string | null;
}

export interface ApiToken {
  /** "oauth:<client id>" for an AI app signed in with OAuth, "token:<id>" for an API token. */
  id: string;
  kind?: "app" | "token";
  label: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
}

export interface UsageDay {
  day: string;
  calls: number;
  errors: number;
}

export interface LinkedAccount {
  id: string;
  platform: Platform;
  name: string;
  externalId: string;
}

export interface AccountLink {
  id: string;
  a: LinkedAccount | null;
  b: LinkedAccount | null;
  createdAt: string;
}

export interface Me {
  email: string;
  role: Role;
  workspace: string;
  /** The MCP endpoint address to paste into an AI app. */
  mcpUrl?: string;
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  google_ads: "Google Ads",
  meta_ads: "Meta Ads",
  google_search_console: "Search Console",
  google_analytics: "Google Analytics 4",
  google_tag_manager: "Tag Manager",
  bing_webmaster: "Bing Webmaster",
};

/** The server's /connect/{slug}/start paths. */
export const PLATFORM_SLUG: Record<Platform, string> = {
  google_ads: "google",
  meta_ads: "meta",
  google_search_console: "gsc",
  google_analytics: "ga4",
  google_tag_manager: "gtm",
  bing_webmaster: "bing",
};

export const PLATFORM_TOOLS: Record<Platform, number> = {
  google_ads: 219,
  meta_ads: 61,
  bing_webmaster: 56,
  google_analytics: 23,
  google_search_console: 13,
  google_tag_manager: 13,
};
