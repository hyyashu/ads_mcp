import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { Envelope } from "../../mcp/envelope";
import type { AnyTool } from "../../mcp/tool";
import { OVERRIDES, firstId, formatReport, runSweep, sweepArgs, sweepDates, verdictOf, type SweepAccount, type SweepContext } from "../../ops/live-sweep";
import { allTools } from "../../platforms";

const schemaOf = (t: AnyTool) => z.toJSONSchema(t.input, { io: "input", unrepresentable: "any" }) as never;
const EXTERNAL: Record<string, string> = { google_ads: "1234567890", meta_ads: "act_123", google_search_console: "https://example.com/", google_analytics: "properties/123", google_tag_manager: "accounts/1/containers/2", bing_webmaster: "https://example.com/" };
const full = (platform: string): SweepContext => ({
  account: { account_id: "acc-1", platform, name: "Test", external_id: EXTERNAL[platform]! },
  campaignId: "111",
  pmaxCampaignId: "222",
  sharedSetId: "333",
  pageId: "444",
  pixelId: "555",
  catalogId: "666",
  siteUrl: "https://example.com/",
  ...sweepDates(new Date("2026-12-02T00:00:00Z")),
});

describe("live read sweep", () => {
  it("builds arguments every read tool accepts, or skips it with a stated reason", () => {
    const problems: string[] = [];
    for (const t of allTools().filter((x) => x.kind === "read" && x.name !== "report_tool_problem")) {
      const args = sweepArgs(t, schemaOf(t), full(t.platform));
      if (typeof args === "string") {
        if (!OVERRIDES[t.name]) problems.push(`${t.name}: skipped without an explicit override (${args})`);
        continue;
      }
      const parsed = t.input.safeParse(args);
      if (!parsed.success) problems.push(`${t.name}: ${parsed.error.issues.map((i: { path: PropertyKey[]; message: string }) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    }
    expect(problems).toEqual([]);
  });

  it("dates cover the last 30 full days and the 30 before", () => {
    expect(sweepDates(new Date("2026-12-02T10:00:00Z"))).toEqual({ end: "2026-12-01", start: "2026-11-02", prevEnd: "2026-11-01", prevStart: "2026-10-03" });
  });

  it("classifies failures and finds ids in list results", () => {
    expect([undefined, "internal", "invalid_argument", "platform_permission_denied", "unsupported", "quota_exceeded"].map((c) => verdictOf(c))).toEqual(["ok", "bug", "check", "access", "limitation", "retry"]);
    expect(verdictOf("invalid_argument", "No Search Console site is linked to this Google Ads account. Link one on the Connections page (owners and admins), or pass site_account_id.")).toBe("setup");
    expect(verdictOf("unsupported", "Video validation needs the YouTube Data API: the server operator must set YOUTUBE_API_KEY.")).toBe("setup");
    expect(firstId({ returned: 1, pages: [{ page_id: "9", name: "P" }] }, "page")).toBe("9");
    expect(firstId({ campaigns: [{ id: "7" }] })).toBe("7");
    expect(firstId({ campaigns: [] })).toBeUndefined();
  });

  it("runs only read tools, never report_tool_problem, skips platforms with no account, and retries our own rate limit", async () => {
    const tool = (name: string, platform: string, kind: "read" | "write" = "read", extra: Partial<AnyTool> = {}) =>
      ({ name, platform, kind, accountScope: "required", input: z.object({ account_id: z.string() }), ...extra }) as unknown as AnyTool;
    const tools = [
      tool("list_campaigns", "google_ads"),
      tool("get_campaign_performance", "google_ads"),
      tool("pause_campaign", "google_ads", "write"),
      tool("report_tool_problem", "google_ads", "read", { accountScope: "none" }),
      tool("list_meta_campaigns", "meta_ads"),
      tool("get_bad_thing", "google_ads"),
    ];
    const calls: string[] = [];
    let limited = 1;
    const ok = (data: unknown): Envelope => ({ ok: true, data, meta: { untrusted_text: true, request_id: "r" } });
    const fail = (code: string, message: string): Envelope => ({ ok: false, error: { code, message, retryable: false } as never, meta: { untrusted_text: true, request_id: "r" } });
    const accounts: SweepAccount[] = [{ account_id: "a1", platform: "google_ads", name: "G", external_id: "1234567890" }];
    const results = await runSweep({
      tools,
      schemaOf,
      accounts,
      retryDelayMs: 1,
      concurrency: 1,
      call: async (t) => {
        calls.push(t.name);
        if (t.name === "list_campaigns") return ok({ campaigns: [{ id: "5", status: "ENABLED", channel_type: "SEARCH" }] });
        if (t.name === "get_campaign_performance" && limited-- > 0) return fail("quota_exceeded", "Too many requests for this ad account. Slow down and retry.");
        if (t.name === "get_bad_thing") return fail("internal", "Unexpected server error.");
        return ok({});
      },
    });
    expect(calls).not.toContain("pause_campaign");
    expect(calls).not.toContain("report_tool_problem");
    expect(results.map((r) => [r.tool, r.verdict])).toEqual([
      ["get_bad_thing", "bug"],
      ["get_campaign_performance", "ok"],
      ["list_campaigns", "ok"],
      ["list_meta_campaigns", "skipped"],
    ]);
    expect(results.find((r) => r.tool === "list_meta_campaigns")?.message).toBe("no meta_ads account is connected");
    const report = formatReport(results);
    expect(report).toContain("ok 2 | bug 1");
    expect(report).toContain("get_bad_thing");
  });
});
