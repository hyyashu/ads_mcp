import { and, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { toolExecution, toolProblemReport } from "../../../db/schema";
import { ToolError, redact } from "../../../mcp/errors";
import type { InternalServices, ReadTool } from "../../../mcp/tool";
import { telemetry } from "../../../obs/telemetry";

/** Reports one workspace may send per day: plenty for real problems, a ceiling for a looping client. */
export const MAX_REPORTS_PER_DAY = 20;

const CATEGORIES = ["wrong_result", "error", "missing_capability", "slow", "other"] as const;
const text = (max: number) => z.string().trim().max(max).regex(/^[^\u0000]*$/, "no NUL characters");

const input = z.object({
  category: z.enum(CATEGORIES).describe("wrong_result: an answer that looks wrong; error: a failure that seems to be this server's fault; missing_capability: something the user needs that no tool does; slow; other."),
  problem: text(2000).min(10).describe("What went wrong, in plain words, as the user approved it. No passwords, tokens or personal data; quote ad text or numbers only where needed to explain the problem."),
  expected: text(1000).optional().describe("What the user expected instead."),
  tool: z.string().trim().min(1).max(128).regex(/^[a-z0-9_]+$/, "a tool name").optional().describe("The tool the problem is about."),
  request_id: z.string().trim().min(1).max(128).optional().describe("meta.request_id of the response the problem is about, so the team can find the call."),
});

const output = z.object({ report_id: z.string(), received: z.literal(true), message: z.string() });

export const reportToolProblem: ReadTool<typeof input, typeof output, InternalServices> = {
  kind: "read",
  name: "report_tool_problem",
  platform: "google_ads",
  title: "Report a problem to the JackOfAds team",
  description:
    "Sends a problem report to the team that runs this server (JackOfAds): a tool answer that looks wrong, an error that seems to be the server's fault, or something the user needs that no tool does. Before calling it, show the user the exact text you will send and call it only after they agree. Include the tool name and the request_id from that response's meta when there is one. The report holds only what is in these fields, plus how that call ended (its outcome and error code); never the call's arguments or results. It changes nothing in any ad account. Not for questions about the user's own account data.",
  accountScope: "none",
  hints: { readOnly: false, idempotent: false, openWorld: false },
  input,
  output,
  permissions: { scope: "ads:read", platformPermissions: [], notes: "Internal: stores a problem report for this workspace and sends it to the JackOfAds team. Calls no ad platform." },
  handler: async (a, ctx) => {
    const { db } = ctx.services;
    const since = new Date(Date.now() - 86_400_000);
    const [count] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(toolProblemReport)
      .where(and(eq(toolProblemReport.tenantId, ctx.tenantId), gte(toolProblemReport.createdAt, since)));
    if ((count?.n ?? 0) >= MAX_REPORTS_PER_DAY) throw new ToolError("quota_exceeded", `This workspace already sent ${MAX_REPORTS_PER_DAY} problem reports in the last 24 hours. Try again tomorrow, or email support.`, { retryable: false });

    // How the referenced call ended, from this workspace's own records only (another workspace's request id finds nothing).
    const [call] = a.request_id
      ? await db
          .select({ outcome: toolExecution.outcome, errorCode: toolExecution.errorCode, tool: toolExecution.tool })
          .from(toolExecution)
          .where(and(eq(toolExecution.tenantId, ctx.tenantId), eq(toolExecution.requestId, a.request_id)))
          .orderBy(desc(toolExecution.createdAt))
          .limit(1)
      : [];
    const problem = redact(a.problem);
    const expected = a.expected ? redact(a.expected) : null;
    const tool = a.tool ?? call?.tool ?? null;
    const [row] = await db
      .insert(toolProblemReport)
      .values({ tenantId: ctx.tenantId, userId: ctx.userId, tool, requestId: a.request_id ?? null, category: a.category, problem, expected, callOutcome: call?.outcome ?? null, callErrorCode: call?.errorCode ?? null })
      .returning({ id: toolProblemReport.id });

    telemetry.event("tool_problem_reported", {
      userId: ctx.userId,
      workspaceId: ctx.tenantId,
      properties: { report_id: row!.id, category: a.category, tool, request_id: a.request_id ?? null, problem, expected, call_outcome: call?.outcome ?? null, call_error_code: call?.errorCode ?? null },
    });
    return { report_id: row!.id, received: true as const, message: "Thanks. The report was sent to the JackOfAds team. Quote the report id if you contact support about it." };
  },
};
