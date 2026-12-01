import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "../../db/schema";
import { addUser, harness, type Harness, seedAccount, seedTenant, setPassword, startStack, type Stack } from "../support/helpers";

/**
 * The JSON endpoints behind the pages the web app renders: the OAuth consent page (/authorize), account links on the
 * Connections page, and the public legal and data-deletion pages.
 */
let h: Harness;
let st: Stack;
let owner: { id: string; email: string; tenantId: string };
let ownerCookie: string;
let memberCookie: string;

const pkce = () => {
  const verifier = randomBytes(48).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
};

const send = (path: string, cookie: string | null, json?: unknown, origin?: string) =>
  fetch(`${st.base}/api${path}`, {
    method: json === undefined ? "GET" : "POST",
    headers: { ...(cookie ? { cookie } : {}), ...(json === undefined ? {} : { "content-type": "application/json", origin: origin ?? st.base }) },
    body: json === undefined ? undefined : JSON.stringify(json),
  });

beforeAll(async () => {
  h = await harness();
  st = await startStack(h);
  const t = await seedTenant(h.db, "acme", "owner");
  owner = { id: t.user.id, email: t.user.email, tenantId: t.tenant.id };
  await setPassword(h.db, owner.id);
  const m = await addUser(h.db, owner.tenantId, "member", "member");
  await setPassword(h.db, m.id);
  ownerCookie = await st.login(owner.email);
  memberCookie = await st.login(m.email);
}, 60_000);
afterAll(async () => st.close());

describe("OAuth consent API", () => {
  async function client() {
    const r = await fetch(`${st.base}/register`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ client_name: "Test Client", redirect_uris: ["https://client.example/cb"] }) });
    return ((await r.json()) as { client_id: string }).client_id;
  }
  const params = (client_id: string, challenge: string, scope = "ads:read ads:write") => ({
    client_id,
    redirect_uri: "https://client.example/cb",
    response_type: "code",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state: "st8",
    scope,
    resource: `${st.base}/mcp`,
  });

  it("needs a signed-in session", async () => {
    const id = await client();
    expect((await send(`/oauth/authorize?${new URLSearchParams(params(id, pkce().challenge))}`, null)).status).toBe(401);
  });

  it("describes the request, then allow returns the client's redirect with a code that exchanges for a token", async () => {
    const id = await client();
    const p = pkce();
    const q = params(id, p.challenge);
    const info = (await (await send(`/oauth/authorize?${new URLSearchParams(q)}`, ownerCookie)).json()) as any;
    expect(info).toMatchObject({ client: { name: "Test Client" }, redirectHost: "client.example", canChooseAccess: true });

    const r = await send("/oauth/authorize", ownerCookie, { params: q, decision: "allow", access: "write" });
    expect(r.status).toBe(200);
    const target = new URL(((await r.json()) as { redirect: string }).redirect);
    expect(target.origin + target.pathname).toBe("https://client.example/cb");
    expect(target.searchParams.get("state")).toBe("st8");
    expect(target.searchParams.get("iss")).toBe(st.base);
    const tok = await fetch(`${st.base}/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code: target.searchParams.get("code")!, code_verifier: p.verifier, client_id: id, redirect_uri: "https://client.example/cb" }),
    });
    expect(tok.status).toBe(200);
    expect(((await tok.json()) as { scope: string }).scope.split(" ").sort()).toEqual(["ads:read", "ads:write"]);
  });

  it("deny sends access_denied back to the client", async () => {
    const id = await client();
    const r = await send("/oauth/authorize", ownerCookie, { params: params(id, pkce().challenge), decision: "deny" });
    const target = new URL(((await r.json()) as { redirect: string }).redirect);
    expect(target.searchParams.get("error")).toBe("access_denied");
    expect(target.searchParams.get("code")).toBeNull();
  });

  it("read narrows the grant; a member gets read only even when asking for write", async () => {
    const id = await client();
    const p = pkce();
    const memberInfo = (await (await send(`/oauth/authorize?${new URLSearchParams(params(id, p.challenge))}`, memberCookie)).json()) as any;
    expect(memberInfo.canChooseAccess).toBe(false);
    const r = await send("/oauth/authorize", memberCookie, { params: params(id, p.challenge), decision: "allow", access: "write" });
    const code = new URL(((await r.json()) as { redirect: string }).redirect).searchParams.get("code")!;
    const tok = await fetch(`${st.base}/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, code_verifier: p.verifier, client_id: id, redirect_uri: "https://client.example/cb" }),
    });
    expect(((await tok.json()) as { scope: string }).scope).toBe("ads:read");
  });

  it("refuses a cross-site allow, an unknown client and a mismatched redirect", async () => {
    const id = await client();
    expect((await send("/oauth/authorize", ownerCookie, { params: params(id, pkce().challenge), decision: "allow" }, "https://evil.example")).status).toBe(403);
    expect((await send(`/oauth/authorize?${new URLSearchParams(params("nope", pkce().challenge))}`, ownerCookie)).status).toBe(400);
    const bad = { ...params(id, pkce().challenge), redirect_uri: "https://evil.example/cb" };
    expect((await send("/oauth/authorize", ownerCookie, { params: bad, decision: "allow" })).status).toBe(400);
  });

  it("a request error the client should see comes back as a redirect to the client", async () => {
    const id = await client();
    const q = { ...params(id, pkce().challenge), response_type: "token" };
    const info = (await (await send(`/oauth/authorize?${new URLSearchParams(q)}`, ownerCookie)).json()) as { redirect: string };
    expect(new URL(info.redirect).searchParams.get("error")).toBe("unsupported_response_type");
  });
});

describe("account links API", () => {
  let ads: string;
  let prop: string;
  let ads2: string;
  beforeAll(async () => {
    ads = (await seedAccount(h.db, owner.tenantId, "google_ads", "write", "active", "1111111111")).id;
    prop = (await seedAccount(h.db, owner.tenantId, "google_analytics", "read", "active", "properties/9")).id;
    ads2 = (await seedAccount(h.db, owner.tenantId, "google_ads", "write", "active", "2222222222")).id;
  });

  it("links, refuses duplicates, same-product pairs, other workspaces and members, then removes", async () => {
    const made = await send("/links", ownerCookie, { account_a: prop, account_b: ads });
    expect(made.status).toBe(200);
    const id = ((await made.json()) as { id: string }).id;
    expect((await send("/links", ownerCookie, { account_a: ads, account_b: prop })).status).toBe(409);
    expect((await send("/links", ownerCookie, { account_a: ads, account_b: ads2 })).status).toBe(400);
    expect((await send("/links", ownerCookie, { account_a: ads, account_b: ads })).status).toBe(400);
    const other = await seedTenant(h.db, "other", "owner");
    const foreign = (await seedAccount(h.db, other.tenant.id, "google_analytics", "read", "active", "properties/77")).id;
    expect((await send("/links", ownerCookie, { account_a: ads2, account_b: foreign })).status).toBe(404);
    expect((await send("/links", memberCookie, { account_a: ads2, account_b: prop })).status).toBe(403);
    expect((await send("/links", ownerCookie, { account_a: ads2, account_b: prop }, "https://evil.example")).status).toBe(403);

    const list = (await (await send("/links", memberCookie)).json()) as { canManage: boolean; links: any[] };
    expect(list.canManage).toBe(false);
    expect(list.links).toHaveLength(1);
    expect(list.links[0]).toMatchObject({ id, a: { platform: expect.any(String) }, b: { platform: expect.any(String) } });

    expect((await send(`/links/${id}/remove`, memberCookie, {})).status).toBe(403);
    expect((await send(`/links/${id}/remove`, ownerCookie, {})).status).toBe(200);
    expect((await send(`/links/${id}/remove`, ownerCookie, {})).status).toBe(404);
    expect(await h.db.select().from(schema.accountLink).where(eq(schema.accountLink.id, id))).toHaveLength(0);
  });
});

describe("public endpoints", () => {
  it("info needs no session and reveals nothing about a workspace", async () => {
    const r = await send("/public/info", null);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ appName: "JackOfAds", supportEmail: null, issuer: st.base, mcpUrl: `${st.base}/mcp` });
  });

  it("data-deletion status: completed for a recorded code, unknown otherwise, invalid codes refused", async () => {
    await h.db.insert(schema.auditLog).values({ tenantId: owner.tenantId, event: "connection.meta_data_deletion", outcome: "abc123XYZ" });
    const done = (await (await send("/public/data-deletion-status?code=abc123XYZ", null)).json()) as { completedAt: string | null };
    expect(done.completedAt).toEqual(expect.any(String));
    const unknown = (await (await send("/public/data-deletion-status?code=zzzzzz9", null)).json()) as { completedAt: string | null };
    expect(unknown.completedAt).toBeNull();
    expect((await send("/public/data-deletion-status?code=%3Cscript%3E", null)).status).toBe(400);
  });
});
