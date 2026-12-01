import { readText } from "../mcp/http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { eq } from "drizzle-orm";
import { OAuthError, type OAuthServer } from "../auth/oauth-server";
import { verifyPassword } from "../auth/passwords";
import { CONNECT_SLUGS, type PlatformKey, type PlatformOAuth } from "../auth/platform-oauth";
import { createSession, getSession, sessionCookie } from "../auth/web-session";
import type { AppConfig } from "../config";
import type { Db } from "../db";
import { appUser } from "../db/schema";
import { ToolError } from "../mcp/errors";
import type { PipelineDeps } from "../mcp/pipeline";
import { audit } from "../security/audit";
import type { ApprovalService } from "../security/approvals";
import type { Limiter } from "../security/rate-limit";
import { logger } from "../obs/logger";

export interface WebDeps {
  db: Db;
  config: AppConfig;
  oauth: OAuthServer;
  platform: PlatformOAuth | null;
  approvals: ApprovalService;
  pipeline: PipelineDeps;
  /** login: per IP+email. loginAccount: per email across all IPs, so rotating addresses does not reset an account's budget. */
  limiters: { login: Limiter; loginAccount: Limiter; register: Limiter; token: Limiter };
}

const PUBLIC_CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type, authorization, mcp-protocol-version", "access-control-max-age": "600" };
const CORS_PATHS = new Set(["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp", "/.well-known/oauth-authorization-server", "/register", "/token", "/revoke"]);
const PLATFORM_BY_SLUG = Object.fromEntries(Object.entries(CONNECT_SLUGS).map(([p, slug]) => [slug, p])) as Record<string, PlatformKey>;
const CALLBACK_RE = new RegExp(`^/connect/(${Object.values(CONNECT_SLUGS).join("|")})/callback$`);

/** Where the dashboard's Connections page lives (the web app). The connect flow lands there with a message. */
const CONNECTIONS_PAGE = "/dashboard/connections";

/**
 * The server's own non-JSON endpoints: OAuth for MCP clients, the sign-in form post, the platform connect callback and Meta's
 * data deletion callback. Every page (sign-in, consent, dashboard, legal) is rendered by the web app (apps/web), which uses the
 * JSON API in src/web/api.ts.
 */
export class WebRoutes {
  constructor(private d: WebDeps) {}

  /** Shared with the JSON API (src/web/api.ts), which uses the same database, sessions, approvals and connections. */
  get deps(): WebDeps {
    return this.d;
  }

  // ----------------------------------------------------------------- helpers ----
  private ip(req: IncomingMessage): string {
    if (this.d.config.trustProxy) {
      const f = req.headers["x-forwarded-for"];
      const first = (Array.isArray(f) ? f[0] : f)?.split(",")[0]?.trim();
      if (first) return first;
    }
    return req.socket.remoteAddress ?? "unknown";
  }

  private json(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
    res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store", pragma: "no-cache", ...headers });
    res.end(JSON.stringify(body));
  }

  private redirect(res: ServerResponse, location: string, extra: Record<string, string> = {}) {
    res.writeHead(303, { location, "cache-control": "no-store", ...extra });
    res.end();
  }

  /** Browsers always send Origin on form POSTs. Anything else (or a foreign origin) is refused. */
  private sameOrigin(req: IncomingMessage): boolean {
    return req.headers.origin === this.d.config.issuer;
  }

  private safeNext(next: string | null | undefined): string {
    return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
  }

  private async readForm(req: IncomingMessage) {
    return new URLSearchParams(await readText(req, 20_000));
  }

  // ----------------------------------------------------------------- router ----
  /** Returns true when the request was handled here. */
  async handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
    const path = url.pathname;
    const method = req.method ?? "GET";

    if (CORS_PATHS.has(path) && method === "OPTIONS") {
      res.writeHead(204, PUBLIC_CORS);
      res.end();
      return true;
    }

    // ---- discovery ----
    if ((path === "/.well-known/oauth-protected-resource" || path === "/.well-known/oauth-protected-resource/mcp") && method === "GET") {
      this.json(res, 200, this.d.oauth.protectedResourceMetadata(), PUBLIC_CORS);
      return true;
    }
    if (path === "/.well-known/oauth-authorization-server" && method === "GET") {
      this.json(res, 200, this.d.oauth.authorizationServerMetadata(), PUBLIC_CORS);
      return true;
    }

    // ---- OAuth for MCP clients (the consent page /authorize is the web app's, using /api/oauth/authorize) ----
    if (path === "/register" && method === "POST") return this.register(req, res);
    if (path === "/token" && method === "POST") return this.token(req, res);
    if (path === "/revoke" && method === "POST") return this.revoke(req, res);

    // ---- sign-in form post (the page is the web app's /login) ----
    if (path === "/login" && method === "POST") return this.login(req, res);

    // ---- a platform sends the person back here after they connect it ----
    const cb = path.match(CALLBACK_RE);
    if (cb && method === "GET") return this.connectCallback(req, res, url, PLATFORM_BY_SLUG[cb[1]!]!);

    // ---- Meta's data deletion callback (the page /data-deletion is the web app's) ----
    if (path === "/data-deletion" && method === "POST") return this.metaDataDeletion(req, res);
    return false;
  }

  // ------------------------------------------------------------ OAuth endpoints ----
  private async register(req: IncomingMessage, res: ServerResponse) {
    const lim = await this.d.limiters.register.take(this.ip(req));
    if (!lim.ok) return this.oauthError(res, new OAuthError("invalid_request", "too many registrations", 429), { "retry-after": String(lim.retryAfterSeconds) });
    try {
      const text = await readText(req, 20_000);
      const out = await this.d.oauth.registerClient(text ? JSON.parse(text) : {});
      this.json(res, 201, out, PUBLIC_CORS);
    } catch (e) {
      if (e instanceof SyntaxError) this.oauthError(res, new OAuthError("invalid_client_metadata", "invalid JSON"));
      else this.oauthError(res, e);
    }
    return true;
  }

  private oauthError(res: ServerResponse, e: unknown, extra: Record<string, string> = {}) {
    if (e instanceof OAuthError) this.json(res, e.status, { error: e.error, error_description: e.message }, { ...PUBLIC_CORS, ...extra });
    else if (e instanceof ToolError) this.json(res, 400, { error: "invalid_request", error_description: e.message }, { ...PUBLIC_CORS, ...extra });
    else {
      logger.error("oauth.unhandled", { error: e });
      this.json(res, 500, { error: "server_error" }, { ...PUBLIC_CORS, ...extra });
    }
    return true;
  }

  private async token(req: IncomingMessage, res: ServerResponse) {
    const lim = await this.d.limiters.token.take(this.ip(req));
    if (!lim.ok) return this.oauthError(res, new OAuthError("invalid_request", "rate limited", 429), { "retry-after": String(lim.retryAfterSeconds) });
    try {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/x-www-form-urlencoded")) throw new OAuthError("invalid_request", "content-type must be application/x-www-form-urlencoded");
      this.json(res, 200, await this.d.oauth.token(await this.readForm(req)), PUBLIC_CORS);
    } catch (e) {
      this.oauthError(res, e);
    }
    return true;
  }

  private async revoke(req: IncomingMessage, res: ServerResponse) {
    try {
      const p = await this.readForm(req);
      const token = p.get("token");
      if (token) await this.d.oauth.revoke(token, p.get("client_id"));
      this.json(res, 200, {}, PUBLIC_CORS);
    } catch (e) {
      this.oauthError(res, e);
    }
    return true;
  }

  // ------------------------------------------------------------------- sign-in ----
  /**
   * The web app's sign-in form posts here. Refusals go back to the sign-in page with a message (?error=), which it shows; a
   * cross-site post is refused outright (login CSRF).
   */
  private async login(req: IncomingMessage, res: ServerResponse) {
    if (!this.sameOrigin(req)) {
      this.json(res, 403, { error: "Cross-site request blocked." });
      return true;
    }
    const form = await this.readForm(req);
    const email = (form.get("email") ?? "").trim().toLowerCase();
    const next = this.safeNext(form.get("next"));
    const back = (msg: string) => `/login?error=${encodeURIComponent(msg)}&next=${encodeURIComponent(next)}`;
    const perIp = await this.d.limiters.login.take(`${this.ip(req)}|${email}`);
    const perAccount = perIp.ok ? await this.d.limiters.loginAccount.take(email) : perIp;
    const lim = perIp.ok ? perAccount : perIp;
    if (!lim.ok) {
      res.writeHead(429, { location: back(`Too many attempts. Try again in ${lim.retryAfterSeconds} seconds.`), "retry-after": String(lim.retryAfterSeconds), "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end(`Too many attempts. Try again in ${lim.retryAfterSeconds} seconds.`);
      return true;
    }
    const [user] = await this.d.db.select().from(appUser).where(eq(appUser.email, email));
    const ok = await verifyPassword(form.get("password") ?? "", user?.passwordHash ?? null);
    if (!user || !ok) {
      this.redirect(res, back("Wrong email or password."));
      return true;
    }
    const { token, maxAgeSeconds } = await createSession(this.d.db, { tenantId: user.tenantId, userId: user.id });
    await audit(this.d.db, { tenantId: user.tenantId, userId: user.id, event: "web.login" });
    this.redirect(res, next, { "set-cookie": sessionCookie(token, maxAgeSeconds, this.d.config.secureCookies) });
    return true;
  }

  // ------------------------------------------------------------- connections ----
  private get platform() {
    if (!this.d.platform) throw new ToolError("unsupported", "Connections are not configured on this server.");
    return this.d.platform;
  }

  /** The platform's OAuth redirect lands here; the result is shown on the dashboard's Connections page. */
  private async connectCallback(req: IncomingMessage, res: ServerResponse, url: URL, platform: PlatformKey) {
    const s = await getSession(this.d.db, req.headers.cookie);
    if (!s) {
      this.redirect(res, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
      return true;
    }
    try {
      const r = await this.platform.finish(platform, { tenantId: s.tenantId, userId: s.userId, role: s.role }, url.searchParams);
      this.redirect(res, `${CONNECTIONS_PAGE}?msg=${encodeURIComponent(`Connected ${r.accounts} account(s) with ${r.access} access.${r.skipped ? ` ${r.skipped} skipped.` : ""}`)}`);
    } catch (e) {
      this.redirect(res, `${CONNECTIONS_PAGE}?msg=${encodeURIComponent(e instanceof ToolError ? e.message : "The connection could not be completed.")}`);
    }
    return true;
  }

  // ------------------------------------------------------- Meta data deletion ----
  /** Meta's Data Deletion Callback: a signed_request naming the Meta user whose data to delete. */
  private async metaDataDeletion(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    try {
      const form = await this.readForm(req);
      const r = await this.platform.revokeByMetaSignedRequest(form.get("signed_request") ?? "");
      this.json(res, 200, { url: r.url, confirmation_code: r.confirmationCode });
    } catch (e) {
      if (e instanceof ToolError) this.json(res, e.code === "permission_denied" ? 403 : 400, { error: e.message });
      else this.json(res, 400, { error: "Could not process data deletion request." });
    }
    return true;
  }
}
