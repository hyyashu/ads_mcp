import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import * as sample from "./sample";
import type { AccountLink, Approval, ApiToken, AuditEvent, AutomationRules, Connection, Me, Member, Platform, UsageDay } from "./types";

/**
 * Dashboard data from the JackOfAds server's /api (src/web/api.ts), read with the signed-in user's session cookie.
 * Set JACKOFADS_SAMPLE_DATA=1 to show the built-in example data instead (design work without a server).
 */
export const isSample = process.env.JACKOFADS_SAMPLE_DATA === "1";
const API_ORIGIN = process.env.JACKOFADS_API_ORIGIN ?? "http://127.0.0.1:8787";

async function get<T>(path: string): Promise<T> {
  const cookie = (await cookies()).toString();
  let res: Response;
  try {
    res = await fetch(`${API_ORIGIN}/api${path}`, { headers: { cookie, accept: "application/json" }, cache: "no-store" });
  } catch {
    throw new Error(`The JackOfAds server is not reachable at ${API_ORIGIN}. Start it, or set JACKOFADS_SAMPLE_DATA=1 to use example data.`);
  }
  if (res.status === 401) redirect("/login?next=%2Fdashboard");
  if (!res.ok) throw new Error(`GET /api${path} failed: ${res.status}`);
  return (await res.json()) as T;
}

export async function getMe(): Promise<Me> {
  if (isSample) return sample.me;
  return get<Me>("/me");
}

export async function getApprovals(): Promise<{ approvals: Approval[]; canDecide: boolean }> {
  if (isSample) return { approvals: sample.approvals, canDecide: true };
  return get("/approvals");
}

export async function getConnections(): Promise<{ connections: Connection[]; available: Platform[]; canManage: boolean }> {
  if (isSample) return { connections: sample.connections, available: ["google_ads", "meta_ads", "google_search_console", "google_analytics", "google_tag_manager", "bing_webmaster"], canManage: true };
  return get("/connections");
}

export async function getRules(): Promise<{ rules: AutomationRules; autoApprovedToday: number; canEdit: boolean }> {
  if (isSample) return { rules: sample.rules, autoApprovedToday: sample.autoApprovedToday, canEdit: true };
  return get("/automation");
}

export async function getActivity(): Promise<AuditEvent[]> {
  if (isSample) return sample.activity;
  return (await get<{ events: AuditEvent[] }>("/activity")).events;
}

export async function getMembers(): Promise<Member[]> {
  if (isSample) return sample.members;
  return (await get<{ members: Member[] }>("/members")).members;
}

export async function getTokens(): Promise<{ tokens: ApiToken[]; canRevoke: boolean }> {
  if (isSample) return { tokens: sample.tokens, canRevoke: true };
  return get("/tokens");
}

export async function getLinks(): Promise<{ links: AccountLink[]; canManage: boolean }> {
  if (isSample) return { links: [], canManage: true };
  return get("/links");
}

export async function getUsage(): Promise<UsageDay[]> {
  if (isSample) return sample.usage;
  return (await get<{ days: UsageDay[] }>("/usage?days=14")).days;
}
