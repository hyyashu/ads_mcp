import { lt } from "drizzle-orm";
import type { Db } from "../db";
import { toolExecution } from "../db/schema";
import { redact } from "../mcp/errors";

export type ExecutionOutcome = "ok" | "approval_pending" | "error";

/** Error codes representing malformed arguments or unknown/unimplemented tool calls. */
export const INVALID_ERROR_CODES = ["invalid_argument", "invalid_tool"] as const;
const INVALID_SET = new Set<string>(INVALID_ERROR_CODES);

export const isInvalidErrorCode = (code: string | null | undefined): boolean => Boolean(code && INVALID_SET.has(code));

/**
 * One row per tool call: who, what, how long, how it ended. Never arguments, results or ad text (error messages are
 * redacted and bounded). Short retention (see pruneExecutions). A failure to record must never fail the call itself.
 */
export async function recordExecution(
  db: Db,
  e: {
    tenantId: string;
    userId: string;
    tool: string;
    platform: string;
    accountId: string | null;
    requestId: string | null;
    operation: string;
    outcome: ExecutionOutcome;
    errorCode: string | null;
    errorMessage?: string | null;
    durationMs: number;
  },
) {
  await db.insert(toolExecution).values({
    ...e,
    tool: e.tool.slice(0, 128),
    errorMessage: e.errorMessage ? redact(e.errorMessage) : null,
    durationMs: Math.max(0, Math.round(e.durationMs)),
  });
}

/** Deletes execution records older than `days`. Run daily. */
export async function pruneExecutions(db: Db, days = 30, now = new Date()) {
  const rows = await db.delete(toolExecution).where(lt(toolExecution.createdAt, new Date(now.getTime() - days * 86_400_000))).returning({ id: toolExecution.id });
  return rows.length;
}
