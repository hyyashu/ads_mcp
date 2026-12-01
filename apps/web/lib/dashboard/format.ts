import type { Change, ApprovalStatus, Risk } from "./types";


/** "4 min ago", "2 h ago", "3 days ago". */
export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export function timeLeft(iso: string, now = Date.now()): string {
  const m = Math.round((Date.parse(iso) - now) / 60_000);
  if (m <= 0) return "expired";
  if (m < 60) return `${m} min left`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h left`;
  const d = Math.round(h / 24);
  return d === 1 ? "1 day left" : `${d} days left`;
}

export function formatValue(v: Change["before"], unit: Change["unit"], currency: string | null): string {
  if (v === null) return "—";
  if (unit === "currency" && typeof v === "number") {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: currency ?? "USD", maximumFractionDigits: 2 }).format(v);
    } catch {
      return v.toFixed(2);
    }
  }
  if (unit === "status" && typeof v === "string") return v.charAt(0) + v.slice(1).toLowerCase();
  return String(v);
}

export const fieldLabel = (f: string) => f.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export const RISK_LABEL: Record<Risk, string> = { write: "Change", high_impact: "High impact", destructive: "Can't be undone" };

export const STATUS_LABEL: Record<ApprovalStatus, string> = {
  pending: "Pending",
  rejected: "Rejected",
  executing: "Applying",
  executed: "Applied",
  failed: "Failed",
  expired: "Expired",
  unknown_outcome: "Check result",
};

export const statusVariant = (s: ApprovalStatus): "pending" | "approved" | "rejected" | "outline" =>
  s === "pending" || s === "executing" ? "pending" : s === "executed" ? "approved" : s === "rejected" || s === "failed" || s === "unknown_outcome" ? "rejected" : "outline";

/** The server's audit event names (src/security, src/web, src/auth). */
export const EVENT_LABEL: Record<string, string> = {
  "approval.requested": "Change requested",
  "approval.deduplicated": "Same change requested again",
  "approval.approve": "Change approved",
  "approval.reject": "Change rejected",
  "approval.rejected": "Change rejected",
  "approval.auto_approved": "Approved by rule",
  "approval.executed": "Change applied",
  "approval.failed": "Change failed",
  "approval.unknown_outcome": "Change result unknown",
  "approval.reconciled": "Change result checked",
  "connection.created": "Account connected",
  "connection.disconnected": "Account disconnected",
  "account_link.created": "Accounts linked",
  "account_link.removed": "Account link removed",
  "policy.updated": "Automation rules changed",
  "token.revoked": "Access revoked",
  "oauth.consent": "AI app allowed",
  "web.login": "Signed in",
  "tool.call": "Tool used",
};
