import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { schema } from "../../db";
import { loadConfig } from "../../config";
import { harness, seedAccount, seedTenant, startStack, type Harness, type Stack } from "../support/helpers";

function signMetaRequest(secret: string, payload: Record<string, unknown>): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(data).digest("base64url");
  return `${sig}.${data}`;
}

describe("public compliance pages & Meta data deletion callback", () => {
  const metaSecret = "meta-app-secret-for-test";
  let h: Harness;
  let stack: Stack;

  beforeAll(async () => {
    h = await harness();
    stack = await startStack(h, { platformCfg: { meta: { appId: "m-app", appSecret: metaSecret, apiVersion: "v27.0" } } });
    stack.config.appName = "JackOfAds Test";
    stack.config.supportEmail = "privacy@jackofads.test";
  });

  afterAll(async () => {
    await stack.close();
  });

  it("loadConfig parses APP_NAME and SUPPORT_EMAIL", () => {
    const cfg = loadConfig({ APP_NAME: "MyAdsApp", SUPPORT_EMAIL: "help@myads.example", PUBLIC_URL: "https://myads.example" });
    expect(cfg.appName).toBe("MyAdsApp");
    expect(cfg.supportEmail).toBe("help@myads.example");
    expect(cfg.issuer).toBe("https://myads.example");
  });

  it("serves unauthenticated /, /privacy, /terms, and /data-deletion with security headers", async () => {
    for (const [path, needle] of [
      ["/", "JackOfAds Test"],
      ["/", "/privacy"],
      ["/privacy", "Google API Services User Data Policy"],
      ["/privacy", "privacy@jackofads.test"],
      ["/terms", "Terms of Service"],
      ["/data-deletion", "Data Deletion"],
    ] as const) {
      const res = await fetch(`${stack.base}${path}`);
      expect(res.status, path).toBe(200);
      expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
      expect(res.headers.get("x-frame-options")).toBe("DENY");
      const html = await res.text();
      expect(html).toContain(needle);
    }
  });

  it("rejects tampered or malformed Meta signed_request payloads", async () => {
    const post = (signed_request: string) =>
      fetch(`${stack.base}/data-deletion`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ signed_request }),
      });

    expect((await post("not-valid")).status).toBe(400);
    expect((await post(signMetaRequest("wrong-secret", { algorithm: "HMAC-SHA256", user_id: "fb-1" }))).status).toBe(403);
    expect((await post(signMetaRequest(metaSecret, { algorithm: "RSA", user_id: "fb-1" }))).status).toBe(400);
    expect((await post(signMetaRequest(metaSecret, { algorithm: "HMAC-SHA256" }))).status).toBe(400);
  });

  it("verifies signed_request, revokes matching Meta connections & accounts, and renders confirmation status", async () => {
    const t = await seedTenant(h.db, "MetaDel", "owner");
    const targetConnId = (await seedAccount(h.db, t.tenant.id, "meta_ads", "write", "active", "act_111")).connectionId;
    const otherUserConnId = (await seedAccount(h.db, t.tenant.id, "meta_ads", "write", "active", "act_222")).connectionId;
    const gadsConnId = (await seedAccount(h.db, t.tenant.id, "google_ads", "write", "active", "1234567890")).connectionId;

    await h.db.update(schema.platformConnection).set({ externalUserId: "fb-user-42" }).where(eq(schema.platformConnection.id, targetConnId));
    await h.db.update(schema.platformConnection).set({ externalUserId: "fb-user-99" }).where(eq(schema.platformConnection.id, otherUserConnId));

    const res = await fetch(`${stack.base}/data-deletion`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ signed_request: signMetaRequest(metaSecret, { algorithm: "HMAC-SHA256", user_id: "fb-user-42" }) }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { url: string; confirmation_code: string };
    expect(body.confirmation_code).toMatch(/^[0-9a-f-]{36}$/);
    expect(body.url).toBe(`${stack.base}/data-deletion?code=${encodeURIComponent(body.confirmation_code)}`);

    // Target Meta connection revoked and its connected accounts deleted; others untouched
    const [revoked] = await h.db.select().from(schema.platformConnection).where(eq(schema.platformConnection.id, targetConnId));
    expect(revoked).toMatchObject({ status: "revoked", credentialsEnc: "revoked" });
    expect(await h.db.select().from(schema.connectedAccount).where(eq(schema.connectedAccount.connectionId, targetConnId))).toHaveLength(0);

    const [keptMeta] = await h.db.select().from(schema.platformConnection).where(eq(schema.platformConnection.id, otherUserConnId));
    expect(keptMeta?.status).toBe("active");
    const [keptGads] = await h.db.select().from(schema.platformConnection).where(eq(schema.platformConnection.id, gadsConnId));
    expect(keptGads?.status).toBe("active");

    // Confirmation status URL confirms completion without exposing tenant/user ids
    const statusHtml = await (await fetch(body.url)).text();
    expect(statusHtml).toContain("Status: Completed");
    expect(statusHtml).toContain(body.confirmation_code);
    expect(statusHtml).not.toContain(t.tenant.id);
    expect(statusHtml).not.toContain("fb-user-42");
  });
});
