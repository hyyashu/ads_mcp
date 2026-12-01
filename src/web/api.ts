import { and, desc, eq, gte, inArray, isNull, max, ne, or, gt, sql, sum } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { HttpBindings } from "@hono/node-server";
import { z } from "zod";
import { OAuthError } from "../auth/oauth-server";
import { CONNECT_SLUGS, type PlatformKey } from "../auth/platform-oauth";
import { clearCookie, destroySession, getSession, type WebSession } from "../auth/web-session";
import { accountLink, apiToken, appUser, approvalRequest, auditLog, connectedAccount, oauthAccessToken, oauthClient, oauthRefreshToken, platformConnection, tenant, usageCounter, webSession } from "../db/schema";
import { ToolError } from "../mcp/errors";
import { createExecutor } from "../mcp/pipeline";
import { AutomationRulesSchema, autoApprovedToday, loadRules, saveRules } from "../policy/automation";
import { audit } from "../security/audit";
import type { WebDeps } from "./routes";

type ApiEnv = { Bindings: HttpBindings; Variables: { s: WebSession } };

const PLATFORMS = Object.keys(CONNECT_SLUGS) as [PlatformKey, ...PlatformKey[]];
const ADMIN = new Set(["owner", "admin"]);

/** ToolError codes as HTTP statuses. */
const STATUS: Record<string, 400 | 403 | 404 | 409 | 503> = {
  invalid_argument: 400,
  permission_denied: 403,
  not_found: 404,
  conflict: 409,
  unsupported: 503,
};

/**
 * JSON API for the dashboard (the Next.js app in apps/web).
 *
 * Who can call it: only a signed-in browser, by its session cookie (the same session the sign-in page creates). MCP bearer
 * tokens are never accepted here, so an AI agent cannot approve its own changes or change the rules through this API.
 *
 * CSRF: every request that changes something must come from this site's own origin (the Origin header equals the server's
 * public URL) and be a JSON request. A cross-site form cannot send JSON, and a cross-site fetch is refused here by Origin.
 */
export function createApi(d: WebDeps, o: { maxBodyBytes: number }) {
  const api = new Hono<ApiEnv>();
  const iso = (t: Date | null | undefined) => (t ? t.toISOString() : null);

  api.use(async (c, next) => {
    c.header("cache-control", "no-store");
    await next();
  });

  api.use(bodyLimit({ maxSize: o.maxBodyBytes, onError: (c) => c.json({ error: "Request body too large." }, 413) }));

  // ---------------------------------------------------------- public ----
  // No sign-in: what the public pages (legal, data deletion) need. Read-only, nothing about any workspace.
  api.get("/public/info", (c) => c.json({ appName: d.config.appName ?? "JackOfAds", supportEmail: d.config.supportEmail ?? null, issuer: d.config.issuer, mcpUrl: d.config.resource }));

  /** Status of a Meta data deletion request, by the confirmation code Meta showed the person. Reveals only whether it ran and when. */
  api.get("/public/data-deletion-status", async (c) => {
    const code = (c.req.query("code") ?? "").trim();
    if (!/^[A-Za-z0-9_-]{6,100}$/.test(code)) return c.json({ error: "Invalid confirmation code." }, 400);
    const [hit] = await d.db
      .select({ createdAt: auditLog.createdAt })
      .from(auditLog)
      .where(and(eq(auditLog.event, "connection.meta_data_deletion"), eq(auditLog.outcome, code)))
      .limit(1);
    return c.json({ code, completedAt: hit ? iso(hit.createdAt) : null });
  });

  // Session and same-origin checks, before every other route.
  api.use(async (c, next) => {
    if (c.req.path.startsWith("/api/public/")) return next();
    const s = await getSession(d.db, c.req.header("cookie"));
    if (!s) return c.json({ error: "Sign in required." }, 401);
    if (c.req.method !== "GET" && c.req.method !== "HEAD") {
      if (c.req.header("origin") !== d.config.issuer) return c.json({ error: "Cross-site request refused." }, 403);
      if (!(c.req.header("content-type") ?? "").startsWith("application/json")) return c.json({ error: "Send JSON (content-type: application/json)." }, 415);
    }
    c.set("s", s);
    await next();
  });

  api.onError((e, c) => {
    if (e instanceof ToolError) return c.json({ error: e.message, code: e.code }, STATUS[e.code] ?? 400);
    if (e instanceof SyntaxError) return c.json({ error: "Invalid JSON." }, 400);
    throw e;
  });

  const body = async <T extends z.ZodType>(c: Context<ApiEnv>, schema: T): Promise<z.infer<T>> => {
    const parsed = schema.safeParse(await c.req.json());
    if (!parsed.success) throw new ToolError("invalid_argument", parsed.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; "));
    return parsed.data;
  };
  const requireAdmin = (s: WebSession) => {
    if (!ADMIN.has(s.role)) throw new ToolError("permission_denied", "Only owners and admins can do this.");
  };

  // ------------------------------------------------------------------ me ----
  api.get("/me", async (c) => {
    const s = c.get("s");
    const [row] = await d.db.select({ email: appUser.email, role: appUser.role, workspace: tenant.name }).from(appUser).innerJoin(tenant, eq(tenant.id, appUser.tenantId)).where(eq(appUser.id, s.userId));
    if (!row) throw new ToolError("not_found", "Your user no longer exists.");
    return c.json({ email: row.email, role: row.role, workspace: row.workspace, mcpUrl: d.config.resource });
  });

  api.post("/auth/logout", async (c) => {
    await destroySession(d.db, c.req.header("cookie"));
    c.header("set-cookie", clearCookie(d.config.secureCookies));
    return c.json({ ok: true });
  });

  // ----------------------------------------------------------- approvals ----
  const requester = alias(appUser, "requester");
  const decider = alias(appUser, "decider");

  api.get("/approvals", async (c) => {
    const s = c.get("s");
    const limit = Math.min(200, Math.max(1, Number(c.req.query("limit") ?? 100) || 100));
    const rows = await d.db
      .select({ a: approvalRequest, platform: connectedAccount.platform, name: connectedAccount.displayName, ext: connectedAccount.externalId, requestedBy: requester.email, decidedBy: decider.email })
      .from(approvalRequest)
      .innerJoin(connectedAccount, eq(connectedAccount.id, approvalRequest.accountId))
      .leftJoin(requester, eq(requester.id, approvalRequest.requestedBy))
      .leftJoin(decider, eq(decider.id, approvalRequest.decidedBy))
      .where(eq(approvalRequest.tenantId, s.tenantId))
      .orderBy(desc(approvalRequest.createdAt))
      .limit(limit);
    const now = new Date();
    return c.json({
      canDecide: ADMIN.has(s.role),
      approvals: rows.map((r) => ({
        id: r.a.id,
        tool: r.a.tool,
        risk: r.a.risk,
        summary: r.a.summary,
        // A pending request past its expiry can no longer be approved: show it as expired.
        status: r.a.status === "pending" && r.a.expiresAt <= now ? "expired" : r.a.status,
        account: { id: r.a.accountId, platform: r.platform, name: r.name || r.ext, externalId: r.ext },
        changeSet: r.a.changeSet ?? null,
        requestedVia: null,
        requestedBy: r.requestedBy,
        decidedBy: r.decidedBy,
        approvedByRule: r.a.approvedByRule,
        reason: null,
        createdAt: iso(r.a.createdAt),
        expiresAt: iso(r.a.expiresAt),
        decidedAt: iso(r.a.decidedAt),
      })),
    });
  });

  api.post("/approvals/:id/decide", async (c) => {
    const s = c.get("s");
    const { decision } = await body(c, z.object({ decision: z.enum(["approve", "reject"]) }));
    const row = await d.approvals.decide({ tenantId: s.tenantId, approvalId: c.req.param("id"), decider: { userId: s.userId, role: s.role }, decision, execute: createExecutor(d.pipeline) });
    return c.json({ id: row.id, status: row.status, result: row.status === "executed" || row.status === "failed" ? (row.result ?? null) : null });
  });

  // --------------------------------------------------------- connections ----
  api.get("/connections", async (c) => {
    const s = c.get("s");
    const conns = await d.db.select().from(platformConnection).where(and(eq(platformConnection.tenantId, s.tenantId), ne(platformConnection.status, "revoked"))).orderBy(desc(platformConnection.createdAt));
    const accounts = conns.length ? await d.db.select().from(connectedAccount).where(and(eq(connectedAccount.tenantId, s.tenantId), inArray(connectedAccount.connectionId, conns.map((x) => x.id)))) : [];
    return c.json({
      canManage: ADMIN.has(s.role),
      available: PLATFORMS.filter((p) => !!d.platform?.enabled(p)),
      connections: conns.map((x) => ({
        id: x.id,
        platform: x.platform,
        status: x.status,
        externalUser: x.externalUserId,
        createdAt: iso(x.createdAt),
        expiresAt: iso(x.expiresAt),
        accounts: accounts
          .filter((a) => a.connectionId === x.id)
          .map((a) => ({ id: a.id, externalId: a.externalId, displayName: a.displayName, access: a.access, currencyCode: a.currencyCode })),
      })),
    });
  });

  /** Starts a platform's OAuth flow. Returns the platform's consent URL; the browser goes there and comes back to /connect/{slug}/callback. */
  api.post("/connections/start", async (c) => {
    const s = c.get("s");
    const { platform, access } = await body(c, z.object({ platform: z.enum(PLATFORMS), access: z.enum(["read", "write"]) }));
    if (!d.platform) throw new ToolError("unsupported", "Connections are not configured on this server.");
    const url = await d.platform.start(platform, { tenantId: s.tenantId, userId: s.userId, role: s.role }, access);
    return c.json({ url });
  });

  api.post("/connections/:id/disconnect", async (c) => {
    const s = c.get("s");
    await body(c, z.object({}).passthrough());
    if (!d.platform) throw new ToolError("unsupported", "Connections are not configured on this server.");
    const r = await d.platform.disconnect({ tenantId: s.tenantId, userId: s.userId, role: s.role }, c.req.param("id"));
    return c.json({ ok: true, revokedAtPlatform: r.revokedAtPlatform });
  });

  // ---------------------------------------------------------- automation ----
  api.get("/automation", async (c) => {
    const s = c.get("s");
    const [rules, used] = await Promise.all([loadRules(d.db, s.tenantId), autoApprovedToday(d.db, s.tenantId)]);
    return c.json({ rules, autoApprovedToday: used, canEdit: s.role === "owner" });
  });

  // Only an owner can change what may happen without a person (same rule as the server-rendered page).
  api.put("/automation", async (c) => {
    const s = c.get("s");
    if (s.role !== "owner") throw new ToolError("permission_denied", "Only an owner can change automation rules.");
    const rules = await body(c, AutomationRulesSchema);
    await saveRules(d.db, s.tenantId, rules, s.userId);
    await audit(d.db, { tenantId: s.tenantId, userId: s.userId, event: "policy.updated", outcome: JSON.stringify(rules).slice(0, 500) });
    return c.json({ rules });
  });

  // ------------------------------------------------------------ activity ----
  const actor = alias(appUser, "actor");
  api.get("/activity", async (c) => {
    const s = c.get("s");
    const limit = Math.min(500, Math.max(1, Number(c.req.query("limit") ?? 200) || 200));
    const rows = await d.db
      .select({ e: auditLog, user: actor.email, account: connectedAccount.displayName, ext: connectedAccount.externalId })
      .from(auditLog)
      .leftJoin(actor, eq(actor.id, auditLog.userId))
      .leftJoin(connectedAccount, and(eq(connectedAccount.id, auditLog.accountId), eq(connectedAccount.tenantId, s.tenantId)))
      .where(eq(auditLog.tenantId, s.tenantId))
      .orderBy(desc(auditLog.createdAt))
      .limit(limit);
    return c.json({
      events: rows.map((r) => ({ id: r.e.id, event: r.e.event, user: r.user, tool: r.e.tool, account: r.account || r.ext || null, outcome: r.e.event === "policy.updated" ? null : r.e.outcome, createdAt: iso(r.e.createdAt) })),
    });
  });

  // --------------------------------------------------------------- usage ----
  api.get("/usage", async (c) => {
    const s = c.get("s");
    const days = Math.min(90, Math.max(1, Number(c.req.query("days") ?? 14) || 14));
    const since = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
    const rows = await d.db
      .select({ day: usageCounter.day, calls: sum(usageCounter.calls).mapWith(Number), errors: sum(usageCounter.errors).mapWith(Number) })
      .from(usageCounter)
      .where(and(eq(usageCounter.tenantId, s.tenantId), gte(usageCounter.day, since)))
      .groupBy(usageCounter.day);
    const byDay = new Map(rows.map((r) => [r.day, r]));
    // Every day in the window, zeros included, oldest first.
    const out = Array.from({ length: days }, (_, i) => {
      const day = new Date(Date.parse(`${since}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
      const r = byDay.get(day);
      return { day, calls: r?.calls ?? 0, errors: r?.errors ?? 0 };
    });
    return c.json({ days: out });
  });

  // ------------------------------------------------------------- members ----
  api.get("/members", async (c) => {
    const s = c.get("s");
    const rows = await d.db
      .select({ id: appUser.id, email: appUser.email, role: appUser.role, createdAt: appUser.createdAt, lastActive: max(webSession.createdAt) })
      .from(appUser)
      .leftJoin(webSession, eq(webSession.userId, appUser.id))
      .where(eq(appUser.tenantId, s.tenantId))
      .groupBy(appUser.id)
      .orderBy(appUser.createdAt);
    return c.json({ members: rows.map((r) => ({ id: r.id, email: r.email, role: r.role, createdAt: iso(r.createdAt), lastActive: r.lastActive ? iso(new Date(r.lastActive)) : null })) });
  });

  // -------------------------------------------------- apps and API tokens ----
  /**
   * What can reach this workspace's MCP endpoint: AI apps signed in with OAuth (live refresh tokens, per app) and API tokens.
   * Ids are "oauth:<client id>" or "token:<id>" so one revoke endpoint handles both.
   */
  api.get("/tokens", async (c) => {
    const s = c.get("s");
    const now = new Date();
    const [apps, tokens] = await Promise.all([
      d.db
        .select({ clientId: oauthRefreshToken.clientId, name: oauthClient.name, scopes: sql<string[]>`max(${oauthRefreshToken.scopes})`, createdAt: sql<Date>`min(${oauthRefreshToken.createdAt})`, lastUsedAt: max(oauthRefreshToken.createdAt) })
        .from(oauthRefreshToken)
        .leftJoin(oauthClient, eq(oauthClient.clientId, oauthRefreshToken.clientId))
        .where(and(eq(oauthRefreshToken.tenantId, s.tenantId), isNull(oauthRefreshToken.revokedAt), isNull(oauthRefreshToken.usedAt), gt(oauthRefreshToken.expiresAt, now)))
        .groupBy(oauthRefreshToken.clientId, oauthClient.name),
      d.db
        .select()
        .from(apiToken)
        .where(and(eq(apiToken.tenantId, s.tenantId), isNull(apiToken.revokedAt), or(isNull(apiToken.expiresAt), gt(apiToken.expiresAt, now))))
        .orderBy(desc(apiToken.createdAt)),
    ]);
    return c.json({
      canRevoke: ADMIN.has(s.role),
      tokens: [
        ...apps.map((a) => ({ id: `oauth:${a.clientId}`, kind: "app", label: a.name ?? "AI app", scopes: a.scopes ?? [], createdAt: iso(new Date(a.createdAt)), lastUsedAt: a.lastUsedAt ? iso(new Date(a.lastUsedAt)) : null, expiresAt: null })),
        ...tokens.map((t) => ({ id: `token:${t.id}`, kind: "token", label: t.label, scopes: t.scopes, createdAt: iso(t.createdAt), lastUsedAt: iso(t.lastUsedAt), expiresAt: iso(t.expiresAt) })),
      ],
    });
  });

  api.post("/tokens/:id/revoke", async (c) => {
    const s = c.get("s");
    requireAdmin(s);
    await body(c, z.object({}).passthrough());
    const id = c.req.param("id");
    const now = new Date();
    if (id.startsWith("oauth:")) {
      const clientId = id.slice("oauth:".length);
      const rt = await d.db.update(oauthRefreshToken).set({ revokedAt: now }).where(and(eq(oauthRefreshToken.tenantId, s.tenantId), eq(oauthRefreshToken.clientId, clientId), isNull(oauthRefreshToken.revokedAt))).returning({ id: oauthRefreshToken.id });
      const at = await d.db.update(oauthAccessToken).set({ revokedAt: now }).where(and(eq(oauthAccessToken.tenantId, s.tenantId), eq(oauthAccessToken.clientId, clientId), isNull(oauthAccessToken.revokedAt))).returning({ id: oauthAccessToken.id });
      if (!rt.length && !at.length) throw new ToolError("not_found", "No such app.");
    } else if (id.startsWith("token:")) {
      const gone = await d.db.update(apiToken).set({ revokedAt: now }).where(and(eq(apiToken.tenantId, s.tenantId), eq(apiToken.id, id.slice("token:".length)), isNull(apiToken.revokedAt))).returning({ id: apiToken.id });
      if (!gone.length) throw new ToolError("not_found", "No such token.");
    } else {
      throw new ToolError("not_found", "No such token.");
    }
    await audit(d.db, { tenantId: s.tenantId, userId: s.userId, event: "token.revoked", refId: id.slice(0, 200) });
    return c.json({ ok: true });
  });

  // ---------------------------------------------------- OAuth consent ----
  // The consent page for MCP clients (Claude, ChatGPT...) is rendered by the web app at /authorize; these two endpoints do the
  // work. The request is validated on both calls (never trust what the page sends back), and only a signed-in browser on this
  // site can allow it: same session and Origin checks as the rest of /api.
  const oauthErrorRedirect = (redirectUri: string, error: string, description: string, state?: string) => {
    const u = new URL(redirectUri);
    u.searchParams.set("error", error);
    u.searchParams.set("error_description", description);
    if (state) u.searchParams.set("state", state);
    u.searchParams.set("iss", d.config.issuer);
    return u.toString();
  };
  const AUTHORIZE_PARAMS = ["client_id", "redirect_uri", "response_type", "code_challenge", "code_challenge_method", "state", "scope", "resource"] as const;

  api.get("/oauth/authorize", async (c) => {
    const s = c.get("s");
    const check = await d.oauth.checkAuthorize(new URL(c.req.url).searchParams);
    if (check.kind === "page_error") return c.json({ error: check.message }, 400);
    if (check.kind === "redirect_error") return c.json({ redirect: oauthErrorRedirect(check.redirectUri, check.error, check.description, check.state) });
    let host = check.redirectUri;
    try {
      const u = new URL(check.redirectUri);
      host = u.host || u.protocol;
    } catch {
      /* keep the raw value */
    }
    // Owners and admins choose read only or read and propose changes; members only ever get read.
    const canChooseAccess = s.role !== "member" && check.scopes.includes("ads:write");
    return c.json({ client: { name: check.client.name }, redirectHost: host, scopes: check.scopes, canChooseAccess });
  });

  api.post("/oauth/authorize", async (c) => {
    const s = c.get("s");
    const b = await body(
      c,
      z.object({
        params: z.record(z.string(), z.string().max(4000)),
        decision: z.enum(["allow", "deny"]),
        access: z.enum(["read", "write"]).optional(),
      }),
    );
    const q = new URLSearchParams();
    for (const k of AUTHORIZE_PARAMS) if (b.params[k] !== undefined) q.set(k, b.params[k]!);
    const check = await d.oauth.checkAuthorize(q);
    if (check.kind === "page_error") return c.json({ error: check.message }, 400);
    if (check.kind === "redirect_error") return c.json({ redirect: oauthErrorRedirect(check.redirectUri, check.error, check.description, check.state) });
    if (b.decision !== "allow") return c.json({ redirect: oauthErrorRedirect(check.redirectUri, "access_denied", "The user denied the request", check.state) });
    try {
      // "read" narrows the grant to ads:read. issueCode still caps the scopes by role, so a forged access=write cannot give a
      // member, or a client that did not ask for it, write access.
      const granted = b.access === "read" ? ["ads:read"] : check.scopes;
      const { code } = await d.oauth.issueCode({ client: check.client, redirectUri: check.redirectUri, codeChallenge: check.codeChallenge, scopes: granted, user: { id: s.userId, tenantId: s.tenantId, role: s.role } });
      await audit(d.db, { tenantId: s.tenantId, userId: s.userId, event: "oauth.consent", refId: check.client.clientId, outcome: "granted" });
      const target = new URL(check.redirectUri);
      target.searchParams.set("code", code);
      if (check.state) target.searchParams.set("state", check.state);
      target.searchParams.set("iss", d.config.issuer);
      return c.json({ redirect: target.toString() });
    } catch (e) {
      const err = e instanceof OAuthError ? e : new OAuthError("server_error", "failed");
      return c.json({ redirect: oauthErrorRedirect(check.redirectUri, err.error, err.message, check.state) });
    }
  });

  // -------------------------------------------------------- account links ----
  // Links between two accounts of this workspace (an ad account and its Search Console site, GA4 property or Tag Manager
  // container), used by the combined tools. Everyone sees them; only owners and admins change them.
  api.get("/links", async (c) => {
    const s = c.get("s");
    const [links, accounts] = await Promise.all([
      d.db.select().from(accountLink).where(eq(accountLink.tenantId, s.tenantId)).orderBy(accountLink.createdAt),
      d.db.select({ id: connectedAccount.id, platform: connectedAccount.platform, name: connectedAccount.displayName, ext: connectedAccount.externalId }).from(connectedAccount).where(eq(connectedAccount.tenantId, s.tenantId)),
    ]);
    const byId = new Map(accounts.map((a) => [a.id, { id: a.id, platform: a.platform, name: a.name || a.ext, externalId: a.ext }]));
    return c.json({
      canManage: ADMIN.has(s.role),
      links: links.map((l) => ({ id: l.id, a: byId.get(l.accountAId) ?? null, b: byId.get(l.accountBId) ?? null, createdAt: iso(l.createdAt) })),
    });
  });

  api.post("/links", async (c) => {
    const s = c.get("s");
    requireAdmin(s);
    const { account_a: a, account_b: b } = await body(c, z.object({ account_a: z.string().min(1).max(100), account_b: z.string().min(1).max(100) }));
    if (a === b) throw new ToolError("invalid_argument", "Choose two different accounts to link.");
    // Both must be accounts of THIS workspace: an id from another workspace is refused like an unknown one.
    const found = await d.db.select({ id: connectedAccount.id, platform: connectedAccount.platform }).from(connectedAccount).where(and(eq(connectedAccount.tenantId, s.tenantId), inArray(connectedAccount.id, [a, b])));
    if (found.length !== 2) throw new ToolError("not_found", "One of those accounts was not found in this workspace.");
    if (found[0]!.platform === found[1]!.platform) throw new ToolError("invalid_argument", "Link accounts of different products (for example an ad account and its GA4 property).");
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const inserted = await d.db.insert(accountLink).values({ tenantId: s.tenantId, accountAId: lo, accountBId: hi }).onConflictDoNothing().returning({ id: accountLink.id });
    if (!inserted.length) throw new ToolError("conflict", "Those accounts are already linked.");
    await audit(d.db, { tenantId: s.tenantId, userId: s.userId, event: "account_link.created", refId: inserted[0]!.id });
    return c.json({ id: inserted[0]!.id });
  });

  api.post("/links/:id/remove", async (c) => {
    const s = c.get("s");
    requireAdmin(s);
    await body(c, z.object({}).passthrough());
    const id = c.req.param("id");
    const gone = await d.db.delete(accountLink).where(and(eq(accountLink.id, id), eq(accountLink.tenantId, s.tenantId))).returning({ id: accountLink.id });
    if (!gone.length) throw new ToolError("not_found", "No such link.");
    await audit(d.db, { tenantId: s.tenantId, userId: s.userId, event: "account_link.removed", refId: id });
    return c.json({ ok: true });
  });

  return api;
}
