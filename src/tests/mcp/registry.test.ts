import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { EXPECTED, loadInventory } from "../../inventory";
import { type Limitation, ToolRegistry, reconcile, validateTool } from "../../mcp/registry";
import type { ReadTool, WriteTool } from "../../mcp/tool";
import { allTools } from "../../platforms";
import { fixtureTools } from "../support/helpers";

const inv = loadInventory();
const byName = (n: string) => inv.find((t) => t.name === n);
const calls = { read: 0, execute: 0, verify: 0, verifyOutcome: "applied" as const, snapshot: null as unknown };
const [read, , , write] = fixtureTools(calls) as [ReadTool, ReadTool, ReadTool, WriteTool];

describe("tool validation", () => {
  it("accepts a well-formed read and write tool", () => {
    expect(validateTool(read, byName("list_campaigns"))).toEqual([]);
    expect(validateTool(write, byName("pause_campaign"))).toEqual([]);
  });

  it("rejects a tool that is not in the inventory", () => {
    expect(validateTool({ ...read, name: "made_up_tool" }, undefined)[0]).toMatch(/not in the tool inventory/);
  });

  it("rejects a platform mismatch", () => {
    expect(validateTool({ ...read, platform: "meta_ads" }, byName("list_campaigns")).join()).toMatch(/does not match inventory/);
  });

  it("rejects a read tool registered for a modifying inventory entry (and the reverse)", () => {
    expect(validateTool({ ...read, name: "pause_campaign" }, byName("pause_campaign")).join()).toMatch(/contradicts inventory/);
    expect(validateTool({ ...write, name: "list_campaigns" }, byName("list_campaigns")).join()).toMatch(/contradicts inventory/);
  });

  it("rejects unbounded array inputs (unsafe bulk operations)", () => {
    const t = { ...write, input: z.object({ account_id: z.string(), ids: z.array(z.string()) }) };
    expect(validateTool(t, byName("pause_campaign")).join()).toMatch(/array inputs must set \.max\(\)/);
    const ok = { ...write, input: z.object({ account_id: z.string(), ids: z.array(z.string()).max(50) }) };
    expect(validateTool(ok, byName("pause_campaign"))).toEqual([]);
  });

  it("requires account_id, a real description, and documented permissions", () => {
    expect(validateTool({ ...read, input: z.object({ limit: z.number() }) }, byName("list_campaigns")).join()).toMatch(/account_id/);
    expect(validateTool({ ...read, description: "short" }, byName("list_campaigns")).join()).toMatch(/description/);
    expect(validateTool({ ...read, permissions: { scope: "ads:read", platformPermissions: [] } }, byName("list_campaigns")).join()).toMatch(/platformPermissions/);
  });

  it("requires the right scope for the tool kind", () => {
    expect(validateTool({ ...write, permissions: { scope: "ads:read", platformPermissions: ["x"] } }, byName("pause_campaign")).join()).toMatch(/ads:write/);
  });

  it("rejects write tools that cannot reconcile an unknown outcome", () => {
    const noVerify = { ...write } as Partial<WriteTool>;
    delete noVerify.verify;
    expect(validateTool(noVerify as WriteTool, byName("pause_campaign")).join()).toMatch(/verify\(\)/);
  });

  it("registry refuses invalid and duplicate tools", () => {
    const reg = new ToolRegistry(inv);
    expect(() => reg.register({ ...read, name: "made_up_tool" })).toThrow(/Refusing to register/);
    reg.register(read);
    expect(() => reg.register(read)).toThrow(/duplicate registration/);
  });
});

describe("reconciliation against the inventory", () => {
  it("production registry reconciles with no errors, matches registry status fields, and exposes no fixtures", () => {
    const reg = new ToolRegistry(inv).registerAll(allTools());
    const limitations = JSON.parse(readFileSync(new URL("../../../inventory/limitations.json", import.meta.url), "utf8")) as Record<string, Limitation>;
    const rec = reconcile(inv, reg, limitations);
    expect(rec.errors).toEqual([]);
    expect(rec.rows).toHaveLength(EXPECTED.total);
    expect(rec.counts.implemented + rec.counts.external_limitation + rec.counts.pending).toBe(EXPECTED.total);
    // Nothing is exposed that does not have a real handler.
    expect(reg.list().every((t) => typeof (t.kind === "read" ? t.handler : t.execute) === "function")).toBe(true);
    const mismatches = inv.flatMap((t) => {
      const row = rec.rows.find((r) => r.name === t.name)!;
      const expectedSchema = reg.has(t.name) ? "defined" : limitations[t.name] ? "external_limitation" : "needs_api_mapping";
      const out: string[] = [];
      if (t.implementation_status !== row.status) out.push(`${t.name}: implementation_status=${t.implementation_status} != ${row.status}`);
      if (t.input_schema_status !== expectedSchema) out.push(`${t.name}: input_schema_status=${t.input_schema_status} != ${expectedSchema}`);
      return out;
    });
    expect(mismatches).toEqual([]);
  });

  it("classifies implemented, limited and pending tools; flags contradictions", () => {
    const reg = new ToolRegistry(inv).register(read);
    const rec = reconcile(inv, reg, { get_usage_status: { reason: "internal" } });
    expect(rec.rows.find((r) => r.name === "list_campaigns")?.status).toBe("implemented");
    expect(rec.rows.find((r) => r.name === "get_usage_status")?.status).toBe("external_limitation");
    expect(rec.rows.find((r) => r.name === "pause_campaign")?.status).toBe("pending");
    expect(rec.errors).toEqual([]);
    expect(reconcile(inv, reg, { list_campaigns: { reason: "x" } }).errors.join()).toMatch(/both implemented and declared/);
    expect(reconcile(inv, reg, { nope: { reason: "x" } }).errors.join()).toMatch(/unknown tool/);
    expect(reconcile(inv, reg, { get_usage_status: { reason: "" } }).errors.join()).toMatch(/needs a reason/);
  });
});
