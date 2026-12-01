import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { runTool } from "../../mcp/pipeline";
import { addUser, harness, type Harness, seedAccount, seedTenant, setPassword, startStack, type Stack, token } from "../support/helpers";

/**
 * The dashboard's JSON API (src/web/api.ts), through the real HTTP server: the Hono app in front of the MCP endpoint and the
 * existing web routes. Sign-in goes through the real /login form, so these also cover the session cookie end to end.
 */
describe("dashboard API", () => {
  let h: Harness;
  let stack: Stack;
  let tenantId: string;
  let accountId: string;
  let owner: { id: string; email: string };
  let member: { id: string; email: string };
  let ownerCookie: string;
  let memberCookie: string;

  const call = (path: string, init: RequestInit & { cookie?: string; json?: unknown } = {}) => {
    const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
    if (init.cookie) headers.cookie = init.cookie;
    if (init.json !== undefined) {
      headers["content-type"] = "application/json";
      headers.origin ??= stack.base;
    }
    return fetch(`${stack.base}/api${path}`, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body });
  };

  /** A pending approval, requested the way an AI agent does: a write tool through the pipeline. */
  const requestPause = async (campaign: string) => {
    const env = (await runTool(h.deps, h.registry.get("pause_campaign")!, { account_id: accountId, campaign_id: campaign }, { tenantId, userId: owner.id, role: "owner", scopes: ["ads:read", "ads:write"] })) as { approval?: { approval_id: string } };
    return env.approval!.approval_id;
  };

  beforeAll(async () => {
    h = await harness();
    stack = await startStack(h);
    const t = await seedTenant(h.db, "acme", "owner");
    tenantId = t.tenant.id;
    owner = t.user;
    member = await addUser(h.db, tenantId, "member", "member");
    await setPassword(h.db, owner.id);
    await setPassword(h.db, member.id);
    accountId = (await seedAccount(h.db, tenantId, "google_ads", "write")).id;
    ownerCookie = await stack.login(owner.email);
    memberCookie = await stack.login(member.email);
  }, 60_000);
  afterAll(async () => stack.close());

  it("needs a session: no cookie, or an MCP bearer token, is a 401", async () => {
    expect((await call("/me")).status).toBe(401);
    const bearer = await token(h.db, tenantId, owner.id, ["ads:read", "ads:write"]);
    expect((await call("/me", { headers: { authorization: `Bearer ${bearer.token}` } })).status).toBe(401);
  });

  it("GET /me returns the user, workspace and MCP address", async () => {
    const r = await call("/me", { cookie: ownerCookie });
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(await r.json()).toEqual({ email: owner.email, role: "owner", workspace: "acme", mcpUrl: stack.config.resource });
  });

  it("refuses writes from another origin or without JSON (CSRF)", async () => {
    const id = await requestPause("101");
    const foreign = await call(`/approvals/${id}/decide`, { method: "POST", cookie: ownerCookie, json: { decision: "approve" }, headers: { origin: "https://evil.example" } });
    expect(foreign.status).toBe(403);
    const form = await fetch(`${stack.base}/api/approvals/${id}/decide`, { method: "POST", headers: { cookie: ownerCookie, origin: stack.base, "content-type": "application/x-www-form-urlencoded" }, body: "decision=approve" });
    expect(form.status).toBe(415);
    const [row] = await h.db.select().from(schema.approvalRequest).where(eq(schema.approvalRequest.id, id));
    expect(row!.status).toBe("pending");
  });

  it("lists approvals with account, requester and change details", async () => {
    const id = await requestPause("102");
    const r = await call("/approvals", { cookie: ownerCookie });
    expect(r.status).toBe(200);
    const body = (await r.json()) as { canDecide: boolean; approvals: any[] };
    expect(body.canDecide).toBe(true);
    const a = body.approvals.find((x) => x.id === id);
    expect(a).toMatchObject({ tool: "pause_campaign", status: "pending", requestedBy: owner.email, account: { id: accountId, platform: "google_ads" } });
    expect(a.summary).toContain("102");
  });

  it("an owner approves: the change runs and the status comes back", async () => {
    const id = await requestPause("103");
    const before = h.calls.execute;
    const r = await call(`/approvals/${id}/decide`, { method: "POST", cookie: ownerCookie, json: { decision: "approve" } });
    expect(r.status).toBe(200);
    expect(((await r.json()) as { status: string }).status).toBe("executed");
    expect(h.calls.execute).toBe(before + 1);
    // Deciding again is a conflict, not a second run.
    const again = await call(`/approvals/${id}/decide`, { method: "POST", cookie: ownerCookie, json: { decision: "approve" } });
    expect(again.status).toBe(409);
    expect(h.calls.execute).toBe(before + 1);
  });

  it("a member cannot decide; a bad decision is a 400", async () => {
    const id = await requestPause("104");
    const r = await call(`/approvals/${id}/decide`, { method: "POST", cookie: memberCookie, json: { decision: "approve" } });
    expect(r.status).toBe(403);
    expect(((await call(`/approvals/${id}/decide`, { method: "POST", cookie: ownerCookie, json: { decision: "maybe" } })).status)).toBe(400);
    const rej = await call(`/approvals/${id}/decide`, { method: "POST", cookie: ownerCookie, json: { decision: "reject" } });
    expect(((await rej.json()) as { status: string }).status).toBe("rejected");
  });

  it("another workspace's approval is not found", async () => {
    const other = await seedTenant(h.db, "other", "owner");
    await setPassword(h.db, other.user.id);
    const otherCookie = await stack.login(other.user.email);
    const id = await requestPause("105");
    const r = await call(`/approvals/${id}/decide`, { method: "POST", cookie: otherCookie, json: { decision: "approve" } });
    expect(r.status).toBe(404);
    expect(((await (await call("/approvals", { cookie: otherCookie })).json()) as { approvals: unknown[] }).approvals).toEqual([]);
  });

  it("lists connections with their accounts", async () => {
    const r = (await (await call("/connections", { cookie: ownerCookie })).json()) as { canManage: boolean; connections: any[] };
    expect(r.canManage).toBe(true);
    expect(r.connections).toHaveLength(1);
    expect(r.connections[0]).toMatchObject({ platform: "google_ads", status: "active", accounts: [{ id: accountId, access: "write", currencyCode: "USD" }] });
  });

  it("automation rules: anyone reads, only an owner saves, values are validated", async () => {
    const got = (await (await call("/automation", { cookie: memberCookie })).json()) as { rules: any; canEdit: boolean };
    expect(got.canEdit).toBe(false);
    expect(got.rules.pause.enabled).toBe(false);
    const rules = { pause: { enabled: true }, budget: { enabled: true, max_increase_pct: 15, max_increase_amount: 30, allow_decrease: false }, max_auto_per_day: 10 };
    expect((await call("/automation", { method: "PUT", cookie: memberCookie, json: rules })).status).toBe(403);
    expect((await call("/automation", { method: "PUT", cookie: ownerCookie, json: { ...rules, max_auto_per_day: 9999 } })).status).toBe(400);
    expect((await call("/automation", { method: "PUT", cookie: ownerCookie, json: rules })).status).toBe(200);
    const after = (await (await call("/automation", { cookie: ownerCookie })).json()) as { rules: any };
    expect(after.rules).toEqual(rules);
  });

  it("activity, members, usage and tokens", async () => {
    const act = (await (await call("/activity", { cookie: ownerCookie })).json()) as { events: any[] };
    expect(act.events.some((e) => e.event === "web.login" && e.user === owner.email)).toBe(true);
    expect(act.events.some((e) => e.event === "approval.approve" && e.tool === "pause_campaign")).toBe(true);

    const mem = (await (await call("/members", { cookie: ownerCookie })).json()) as { members: any[] };
    expect(mem.members.map((m) => m.email).sort()).toEqual([member.email, owner.email].sort());
    expect(mem.members.find((m) => m.email === owner.email).lastActive).toBeTruthy();

    const usage = (await (await call("/usage?days=7", { cookie: ownerCookie })).json()) as { days: { day: string; calls: number }[] };
    expect(usage.days).toHaveLength(7);
    expect(usage.days.at(-1)!.day).toBe(new Date().toISOString().slice(0, 10));

    const t = await token(h.db, tenantId, owner.id, ["ads:read"]);
    const list = (await (await call("/tokens", { cookie: ownerCookie })).json()) as { tokens: any[] };
    const mine = list.tokens.find((x) => x.id === `token:${t.id}`);
    expect(mine).toMatchObject({ kind: "token", scopes: ["ads:read"] });
    expect((await call(`/tokens/token:${t.id}/revoke`, { method: "POST", cookie: memberCookie, json: {} })).status).toBe(403);
    expect((await call(`/tokens/token:${t.id}/revoke`, { method: "POST", cookie: ownerCookie, json: {} })).status).toBe(200);
    const after = (await (await call("/tokens", { cookie: ownerCookie })).json()) as { tokens: any[] };
    expect(after.tokens.find((x) => x.id === `token:${t.id}`)).toBeUndefined();
  });

  it("logout ends the session", async () => {
    const cookie = await stack.login(member.email);
    expect((await call("/me", { cookie })).status).toBe(200);
    const out = await call("/auth/logout", { method: "POST", cookie, json: {} });
    expect(out.status).toBe(200);
    expect(out.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await call("/me", { cookie })).status).toBe(401);
  });

  it("the MCP endpoint and OAuth discovery work behind Hono; the server draws no pages", async () => {
    expect((await fetch(`${stack.base}/healthz`)).status).toBe(200);
    expect((await fetch(`${stack.base}/mcp`, { method: "POST" })).status).toBe(401);
    const meta = await fetch(`${stack.base}/.well-known/oauth-protected-resource`);
    expect(meta.status).toBe(200);
    for (const page of ["/", "/approvals", "/connections", "/settings/automation", "/authorize", "/privacy"]) expect((await fetch(`${stack.base}${page}`, { headers: { cookie: ownerCookie } })).status, page).toBe(404);
    expect((await fetch(`${stack.base}/nope`)).status).toBe(404);
    expect((await fetch(`${stack.base}/healthz`)).headers.get("x-request-id")).toBeTruthy();
  });
});
