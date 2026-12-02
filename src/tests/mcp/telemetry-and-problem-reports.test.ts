import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { schema } from "../../db";
import { loadInventory } from "../../inventory";
import { ToolError } from "../../mcp/errors";
import { runTool } from "../../mcp/pipeline";
import { ToolRegistry } from "../../mcp/registry";
import { type Telemetry, setTelemetry } from "../../obs/telemetry";
import { MAX_REPORTS_PER_DAY, reportToolProblem } from "../../platforms/google/tools/feedback";
import { fixtureTools, harness, seedAccount, seedTenant, startStack, token, type Harness, type Stack } from "../support/helpers";

type Sent = { kind: "event" | "exception"; name: string; userId?: string | null; workspaceId?: string | null; properties: Record<string, unknown> };

describe("telemetry for failures, and report_tool_problem", () => {
  let h: Harness;
  let tenant: string;
  let user: string;
  let acc: string;
  let other: { tenant: string; user: string; acc: string };
  let sent: Sent[];
  let restore: () => void;
  const owner = () => ({ tenantId: tenant, userId: user, role: "owner" as const, scopes: ["ads:read", "ads:write"] });
  const call = (name: string, args: Record<string, unknown>, requestId?: string) => runTool(h.deps, h.registry.get(name)!, args, owner(), undefined, requestId);

  beforeAll(async () => {
    h = await harness();
    const reg = new ToolRegistry(loadInventory()).registerAll([...fixtureTools(h.calls), reportToolProblem]);
    h.registry = reg;
    h.deps = { ...h.deps, registry: reg };
    const a = await seedTenant(h.db, "TelA", "owner");
    tenant = a.tenant.id;
    user = a.user.id;
    acc = (await seedAccount(h.db, tenant, "google_ads")).id;
    const b = await seedTenant(h.db, "TelB", "owner");
    other = { tenant: b.tenant.id, user: b.user.id, acc: (await seedAccount(h.db, b.tenant.id, "google_ads")).id };
  });
  beforeEach(() => {
    sent = [];
    const fake: Telemetry = {
      event: (name, o) => void sent.push({ kind: "event", name, ...o }),
      exception: (e, o) => void sent.push({ kind: "exception", name: (e as Error).message, ...o, properties: o.properties ?? {} }),
      shutdown: async () => {},
    };
    restore = setTelemetry(fake);
  });
  afterEach(() => restore());

  it("a failed tool call sends tool_failed with codes and ids, never the arguments", async () => {
    const env = await call("get_campaign_labels", { account_id: acc }, "req-quota");
    expect(env.ok).toBe(false);
    expect(sent).toEqual([
      {
        kind: "event",
        name: "tool_failed",
        userId: user,
        workspaceId: tenant,
        properties: expect.objectContaining({ tool: "get_campaign_labels", platform: "google_ads", error_code: "quota_exceeded", invalid: false, request_id: "req-quota", account_id: acc }),
      },
    ]);
    expect(JSON.stringify(sent)).not.toContain('"account_id":"' + acc + '","limit"'); // arguments are not a property
    expect(Object.keys(sent[0]!.properties).sort()).toEqual(["account_id", "duration_ms", "error_code", "error_message", "invalid", "operation", "platform", "request_id", "tool"]);
    // Tokens in upstream error messages are redacted before they leave the server.
    expect(String(sent[0]!.properties.error_message)).not.toMatch(/ya29\.|EAA[A-Za-z0-9]{20}/);
  });

  it("successful calls and approval requests send nothing", async () => {
    expect((await call("list_campaigns", { account_id: acc })).ok).toBe(true);
    expect((await call("pause_campaign", { account_id: acc, campaign_id: "9" })).ok).toBe(true);
    expect(sent).toEqual([]);
  });

  it("an approved change that fails sends approval_failed", async () => {
    const env = await call("pause_campaign", { account_id: acc, campaign_id: "77" });
    const approvalId = env.approval!.approval_id;
    const done = await h.approvals.decide({ tenantId: tenant, approvalId, decider: { userId: user, role: "owner" }, decision: "approve", execute: async () => { throw new ToolError("invalid_argument", "Mutates are not allowed for the requested resource.", { definite: true }); } });
    expect(done.status).toBe("failed");
    expect(sent).toEqual([
      {
        kind: "event",
        name: "approval_failed",
        userId: user,
        workspaceId: tenant,
        properties: { tool: "pause_campaign", status: "failed", error_code: "invalid_argument", error_message: "Mutates are not allowed for the requested resource.", risk: "write", approval_id: approvalId, account_id: acc, approved_by_rule: null },
      },
    ]);
  });

  it("a telemetry failure never fails the call", async () => {
    restore();
    restore = setTelemetry({ event: () => { throw new Error("posthog down"); }, exception: () => { throw new Error("posthog down"); }, shutdown: async () => {} });
    const env = await call("get_campaign_labels", { account_id: acc });
    expect(env.error?.code).toBe("quota_exceeded");
  });

  describe("report_tool_problem", () => {
    it("stores the report with how the referenced call ended, and sends it to the team", async () => {
      await call("get_campaign_labels", { account_id: acc }, "req-to-report");
      sent = [];
      const env = await call("report_tool_problem", { category: "error", tool: "get_campaign_labels", request_id: "req-to-report", problem: "Labels always fail with a quota error even on the first call of the day.", expected: "The campaign labels." });
      expect(env.ok).toBe(true);
      const data = (env as { data: { report_id: string; received: boolean } }).data;
      expect(data.received).toBe(true);
      const [row] = await h.db.select().from(schema.toolProblemReport).where(eq(schema.toolProblemReport.id, data.report_id));
      expect(row).toMatchObject({ tenantId: tenant, userId: user, tool: "get_campaign_labels", requestId: "req-to-report", category: "error", callOutcome: "error", callErrorCode: "quota_exceeded", expected: "The campaign labels." });
      expect(sent).toEqual([
        {
          kind: "event",
          name: "tool_problem_reported",
          userId: user,
          workspaceId: tenant,
          properties: { report_id: data.report_id, category: "error", tool: "get_campaign_labels", request_id: "req-to-report", problem: "Labels always fail with a quota error even on the first call of the day.", expected: "The campaign labels.", call_outcome: "error", call_error_code: "quota_exceeded" },
        },
      ]);
    });

    it("never looks up another workspace's call, and redacts credentials in the text", async () => {
      await runTool(h.deps, h.registry.get("get_campaign_labels")!, { account_id: other.acc }, { tenantId: other.tenant, userId: other.user, role: "owner", scopes: ["ads:read"] }, undefined, "req-other-workspace");
      const env = await call("report_tool_problem", { category: "other", request_id: "req-other-workspace", problem: "Here is my token Bearer abcdefghijklmnop1234 please check" });
      const id = (env as { data: { report_id: string } }).data.report_id;
      const [row] = await h.db.select().from(schema.toolProblemReport).where(eq(schema.toolProblemReport.id, id));
      expect(row).toMatchObject({ tool: null, callOutcome: null, callErrorCode: null });
      expect(row!.problem).not.toContain("abcdefghijklmnop1234");
    });

    it("refuses empty reports and caps reports per workspace per day", async () => {
      expect((await call("report_tool_problem", { category: "other", problem: "short" })).error?.code).toBe("invalid_argument");
      const t = await seedTenant(h.db, "TelCap", "owner");
      const as = { tenantId: t.tenant.id, userId: t.user.id, role: "owner" as const, scopes: ["ads:read"] };
      for (let i = 0; i < MAX_REPORTS_PER_DAY; i++) expect((await runTool(h.deps, reportToolProblem, { category: "other", problem: `Problem number ${i} in detail` }, as)).ok).toBe(true);
      expect((await runTool(h.deps, reportToolProblem, { category: "other", problem: "One report too many today" }, as)).error?.code).toBe("quota_exceeded");
    });

    describe("over MCP", () => {
      let stack: Stack;
      beforeAll(async () => {
        stack = await startStack(h);
      });
      afterAll(async () => {
        await stack.close();
      });

      it("is listed for read-only connections and is not marked read-only, so clients ask before sending", async () => {
        const tok = (await token(h.db, tenant, user, ["ads:read"])).token;
        const c = new Client({ name: "report-test", version: "1" });
        await c.connect(new StreamableHTTPClientTransport(new URL(`${stack.base}/mcp`), { requestInit: { headers: { Authorization: `Bearer ${tok}` } } }));
        const t = (await c.listTools()).tools.find((x) => x.name === "report_tool_problem");
        expect(t?.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false });
        expect(t?.description).toContain("show the user the exact text you will send");
        await c.close();
      });
    });
  });
});

describe("initTelemetry", () => {
  it("stays off without a key, and with a key that is not a project token", async () => {
    const { initTelemetry } = await import("../../obs/telemetry");
    const lines: string[] = [];
    const { setLogSink } = await import("../../obs/logger");
    const restoreLog = setLogSink((l) => void lines.push(l));
    try {
      for (const apiKey of [undefined, "phx_personal_key"]) {
        const t = initTelemetry({ apiKey, environment: "test" });
        expect(() => t.event("x", { properties: {} })).not.toThrow();
        await t.shutdown();
      }
    } finally {
      restoreLog();
    }
    expect(lines.filter((l) => l.includes("telemetry.disabled"))).toHaveLength(2);
    expect(lines.some((l) => l.includes("not a PostHog project token"))).toBe(true);
  });
});
