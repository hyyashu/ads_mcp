import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js renders the pages; the JackOfAds server (Hono/Node, default port 8787) does the work. In production a reverse
 * proxy in front of both routes requests the same way, so everything is one origin (cookies and CSRF checks just work).
 * This forwards the server's paths when the Next.js app is run on its own (local development, previews).
 */
const API_ORIGIN = process.env.JACKOFADS_API_ORIGIN ?? "http://127.0.0.1:8787";

/** Form posts from the auth pages, and the API. GET /login etc. stay with Next.js (the new pages). */
const POST_PATHS = new Set(["/login", "/logout", "/forgot-password"]);
// Includes the server's public legal pages (/privacy, /terms, /data-deletion, which Meta also POSTs to for data deletion).
const SERVER_PATHS = new Set(["/mcp", "/authorize", "/register", "/token", "/revoke", "/healthz", "/privacy", "/terms", "/data-deletion"]);

/** The server's own HTML pages, which it still redirects to (e.g. after connecting an account): show the dashboard instead. */
const DASHBOARD_PAGES: Record<string, string> = { "/connections": "/dashboard/connections", "/approvals": "/dashboard/approvals", "/settings/automation": "/dashboard/automation" };

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const page = req.method === "GET" ? DASHBOARD_PAGES[pathname] : undefined;
  if (page) return NextResponse.redirect(new URL(`${page}${search}`, req.url), 303);
  // /connect/{platform}/start and /callback: the server's OAuth flow for connecting accounts. /mcp and the OAuth endpoints
  // MCP clients use (discovery, register, authorize, token, revoke) are the server's too.
  const toServer =
    pathname.startsWith("/api/") || pathname.startsWith("/connect/") || pathname.startsWith("/.well-known/") || SERVER_PATHS.has(pathname) || (req.method === "POST" && POST_PATHS.has(pathname));
  if (!toServer) return NextResponse.next();
  return NextResponse.rewrite(new URL(`${pathname}${search}`, API_ORIGIN));
}

export const config = {
  matcher: ["/api/:path*", "/connect/:path*", "/.well-known/:path*", "/mcp", "/authorize", "/register", "/token", "/revoke", "/healthz", "/privacy", "/terms", "/data-deletion", "/login", "/logout", "/forgot-password", "/connections", "/approvals", "/settings/automation"],
};
