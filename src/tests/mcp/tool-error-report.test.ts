import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { schema } from "../../db";
import { loadInventory } from "../../inventory";
import { runTool } from "../../mcp/pipeline";
import { ToolRegistry } from "../../mcp/registry";
import { getToolErrorReport } from "../../platforms/google/tools/reporting";
import { fixtureTools, harness, seedAccount, seedTenant, startStack, token, type Harness, type Stack } from "../support/helpers";

type ReportData = {
  period_days: number;
  total_calls: number;
  total_failures: number;
  total_invalid: number;
  total_runtime_errors: number;
  by_error_code: { error_code: string; count: number; invalid: boolean }[];
  by_tool: { tool: string; platform: string; errors: number; invalid_calls: number; top_error_code: string | null; last_seen_at: string }[];
  by_day: { day: string; failures: number; invalid: number; runtime_errors: number }[];
  recent_errors: {
    id: string;
    created_at: string;
    request_id: string | null;
    tool: string;
    platform: string;
    operation: string;
    account_id: string | null;
    user_id: string;
    error_code: string;
    invalid: boolean;
    error_message: string | null;
    duration_ms: number;
  }[];
};

type Env = { ok: boolean; data?: ReportData; error?: { code: string; message: string }; meta: { request_id?: string } };

async function mcpClient(base: string, tok: string) {
  const c = new Client({ name: "err-test", version: "1" });
  await c.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { Authorization: `Bearer ${tok}` } } }));
  return c;
}

describe("get_tool_error_report and error/invalid call tracking", () => {
  let h: Harness;
  let stack: Stack;
  let tenantA: string;
  let userA: string;
  let accA: string;
  let tokAFull: string;
  let tokAReadOnly: string;
  let tenantB: string;
  let userB: string;
  let accB: string;
  let tokB: string;

  beforeAll(async () => {
    h = await harness();
    const reg = new ToolRegistry(loadInventory()).registerAll([...fixtureTools(h.calls), getToolErrorReport]);
    h.registry = reg;
    h.deps = { ...h.deps, registry: reg };

    const a = await seedTenant(h.db, "ErrA", "owner");
    tenantA = a.tenant.id;
    userA = a.user.id;
    accA = (await seedAccount(h.db, tenantA, "google_ads")).id;
    tokAFull = (await token(h.db, tenantA, userA, ["ads:read", "ads:write"])).token;
    tokAReadOnly = (await token(h.db, tenantA, userA, ["ads:read"])).token;

    const b = await seedTenant(h.db, "ErrB", "owner");
    tenantB = b.tenant.id;
    userB = b.user.id;
    accB = (await seedAccount(h.db, tenantB, "google_ads")).id;
    tokB = (await token(h.db, tenantB, userB, ["ads:read", "ads:write"])).token;

    stack = await startStack(h);
  });

  afterAll(async () => {
    await stack.close();
  });

  it("captures HTTP invalid arguments, unknown/hidden tools, and runtime errors with redacted messages", async () => {
    const cFull = await mcpClient(stack.base, tokAFull);
    const cRo = await mcpClient(stack.base, tokAReadOnly);

    // 1. Successful call (counted in total_calls, NOT failures)
    const okRes = await cFull.callTool({ name: "list_campaigns", arguments: { account_id: accA } });
    expect((okRes.structuredContent as Env).ok).toBe(true);

    // 2. Invalid arguments sent over MCP HTTP (previously bypassed runTool; now validated and recorded)
    const badArgsRes = await cFull.callTool({ name: "list_campaigns", arguments: { account_id: accA, limit: 999 } });
    expect(badArgsRes.isError).toBe(true);
    const badArgsEnv = badArgsRes.structuredContent as Env;
    expect(badArgsEnv.ok).toBe(false);
    expect(badArgsEnv.error?.code).toBe("invalid_argument");

    // 3. Unknown / misspelled tool name over MCP HTTP -> recorded as invalid_tool and rejects via ProtocolError
    await expect(cFull.callTool({ name: "nonexistent_tool_xyz", arguments: {} })).rejects.toThrow();

    // 4. Hidden write tool called with read-only token -> recorded as permission_denied
    await expect(cRo.callTool({ name: "pause_campaign", arguments: { account_id: accA, campaign_id: "1" } })).rejects.toThrow();

    // 5. Runtime platform error with embedded token -> recorded with redacted errorMessage
    const quotaRes = await cFull.callTool({ name: "get_campaign_labels", arguments: { account_id: accA } });
    expect((quotaRes.structuredContent as Env).error?.code).toBe("quota_exceeded");

    // 6. Runtime output-schema failure -> recorded as internal without leaking internal fixture details
    const badOutRes = await cFull.callTool({ name: "get_campaign_dates", arguments: { account_id: accA } });
    expect((badOutRes.structuredContent as Env).error?.code).toBe("internal");

    // 7. Tenant B error call -> must never appear in Tenant A's report
    await runTool(h.deps, h.registry.get("list_campaigns")!, { account_id: accB, limit: 999 }, { tenantId: tenantB, userId: userB, role: "owner", scopes: ["ads:read"] }, undefined, "req-tenant-b-only");

    // Read full error report for Tenant A over MCP HTTP
    const reportRes = await cFull.callTool({ name: "get_tool_error_report", arguments: { days: 7 } });
    const reportEnv = reportRes.structuredContent as Env;
    expect(reportEnv.ok).toBe(true);
    const r = reportEnv.data!;

    expect(r.period_days).toBe(7);
    expect(r.total_calls).toBe(6);
    expect(r.total_failures).toBe(5);
    expect(r.total_invalid).toBe(2);
    expect(r.total_runtime_errors).toBe(3);

    expect(r.by_error_code).toEqual(
      expect.arrayContaining([
        { error_code: "invalid_argument", count: 1, invalid: true },
        { error_code: "invalid_tool", count: 1, invalid: true },
        { error_code: "permission_denied", count: 1, invalid: false },
        { error_code: "quota_exceeded", count: 1, invalid: false },
        { error_code: "internal", count: 1, invalid: false },
      ]),
    );

    expect(r.by_tool.find((t) => t.tool === "list_campaigns")).toMatchObject({ platform: "google_ads", errors: 1, invalid_calls: 1, top_error_code: "invalid_argument" });
    expect(r.by_tool.find((t) => t.tool === "nonexistent_tool_xyz")).toMatchObject({ platform: "unknown", errors: 1, invalid_calls: 1, top_error_code: "invalid_tool" });

    // Never leaks tokens or Tenant B records
    const serialized = JSON.stringify(r);
    expect(serialized).not.toContain("SECRETSECRET");
    expect(serialized).not.toContain("req-tenant-b-only");
    expect(r.recent_errors.find((e) => e.tool === "get_campaign_labels")?.error_message).toContain("[redacted]");
    expect(r.recent_errors.find((e) => e.tool === "list_campaigns")?.error_message).toMatch(/limit/);

    // Verify category filters
    const onlyInvalid = (await cFull.callTool({ name: "get_tool_error_report", arguments: { category: "invalid" } })).structuredContent as Env;
    expect(onlyInvalid.data!.total_failures).toBe(2);
    expect(onlyInvalid.data!.total_invalid).toBe(2);
    expect(onlyInvalid.data!.total_runtime_errors).toBe(0);
    expect(onlyInvalid.data!.recent_errors.every((e) => e.invalid)).toBe(true);

    const onlyRuntime = (await cFull.callTool({ name: "get_tool_error_report", arguments: { category: "error" } })).structuredContent as Env;
    expect(onlyRuntime.data!.total_failures).toBe(3);
    expect(onlyRuntime.data!.total_invalid).toBe(0);
    expect(onlyRuntime.data!.total_runtime_errors).toBe(3);
    expect(onlyRuntime.data!.recent_errors.every((e) => !e.invalid)).toBe(true);

    // Filter by tool, platform, error_code, limit
    const byUnknown = (await cFull.callTool({ name: "get_tool_error_report", arguments: { platform: "unknown", error_code: "invalid_tool" } })).structuredContent as Env;
    expect(byUnknown.data!.total_failures).toBe(1);
    expect(byUnknown.data!.recent_errors[0]?.tool).toBe("nonexistent_tool_xyz");

    const limited = (await cFull.callTool({ name: "get_tool_error_report", arguments: { limit: 2 } })).structuredContent as Env;
    expect(limited.data!.recent_errors).toHaveLength(2);
    expect(limited.data!.total_failures).toBe(5);

    // Request-id filter on Tenant B only sees Tenant B
    const cB = await mcpClient(stack.base, tokB);
    const bReport = ((await cB.callTool({ name: "get_tool_error_report", arguments: { request_id: "req-tenant-b-only" } })).structuredContent as Env).data!;
    expect(bReport.total_calls).toBe(1);
    expect(bReport.total_failures).toBe(1);
    expect(bReport.recent_errors[0]).toMatchObject({ tool: "list_campaigns", request_id: "req-tenant-b-only", error_code: "invalid_argument" });

    // Tenant A querying Tenant B's request_id gets 0
    const crossCheck = ((await cFull.callTool({ name: "get_tool_error_report", arguments: { request_id: "req-tenant-b-only" } })).structuredContent as Env).data!;
    expect(crossCheck.total_calls).toBe(0);
    expect(crossCheck.total_failures).toBe(0);

    await Promise.all([cFull.close(), cRo.close(), cB.close()]);
  });

  it("is exposed as a workspace tool even when a tenant has no connected accounts", async () => {
    const empty = await seedTenant(h.db, "ErrEmpty", "owner");
    const emptyTok = (await token(h.db, empty.tenant.id, empty.user.id, ["ads:read"])).token;
    const c = await mcpClient(stack.base, emptyTok);
    const names = (await c.listTools()).tools.map((t) => t.name);
    expect(names).toContain("get_tool_error_report");

    const res = (await c.callTool({ name: "get_tool_error_report", arguments: {} })).structuredContent as Env;
    expect(res.ok).toBe(true);
    expect(res.data).toMatchObject({ period_days: 7, total_calls: 0, total_failures: 0, total_invalid: 0, total_runtime_errors: 0, recent_errors: [] });

    // Make sure direct usage of schema works too
    expect(schema.toolExecution.errorMessage).toBeDefined();
    await c.close();
  });
});
