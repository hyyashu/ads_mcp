import "server-only";
import { cookies } from "next/headers";

/** Where the JackOfAds server runs, reached from this app's server side (inside Docker: the server's service name). */
export const API_ORIGIN = process.env.JACKOFADS_API_ORIGIN ?? "http://127.0.0.1:8787";

/**
 * GET from the server's /api on behalf of the person viewing the page (their session cookie is forwarded). Returns the status
 * with the parsed body, so pages can decide what a 401 or 400 means for them.
 */
export async function serverGet<T>(path: string, o: { withCookie?: boolean; revalidate?: number } = {}): Promise<{ status: number; data: T | null }> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (o.withCookie !== false) headers.cookie = (await cookies()).toString();
  const res = await fetch(`${API_ORIGIN}/api${path}`, { headers, ...(o.revalidate ? { next: { revalidate: o.revalidate } } : { cache: "no-store" }) });
  return { status: res.status, data: (await res.json().catch(() => null)) as T | null };
}

export interface PublicInfo {
  appName: string;
  supportEmail: string | null;
  issuer: string;
  mcpUrl: string;
}

/** App name, contact email and public address, for the legal pages. Falls back to defaults if the server is unreachable. */
export async function publicInfo(): Promise<PublicInfo> {
  try {
    const { data } = await serverGet<PublicInfo>("/public/info", { withCookie: false, revalidate: 300 });
    if (data) return data;
  } catch {
    /* fall through */
  }
  return { appName: "JackOfAds", supportEmail: null, issuer: "", mcpUrl: "" };
}
