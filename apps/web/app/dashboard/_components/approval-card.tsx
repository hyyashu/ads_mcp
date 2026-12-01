"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, Check, Clock, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldLabel, formatValue, RISK_LABEL, STATUS_LABEL, statusVariant, timeAgo, timeLeft } from "@/lib/dashboard/format";
import { type Approval, type ApprovalStatus, PLATFORM_LABEL } from "@/lib/dashboard/types";
import { apiSend } from "@/lib/dashboard/client";
import { cn } from "@/lib/utils";
import { PlatformMark } from "./platform-mark";

const EFFECT_TONE: Record<string, string> = {
  increase_spend: "text-warning",
  enable: "text-warning",
  remove: "text-danger",
  decrease_spend: "text-success",
  pause: "text-ink",
  create: "text-ink",
  neutral: "text-ink",
};

/**
 * One pending change. Approve and Reject call the server's decide endpoint; with example data they only update this card.
 * Destructive changes ask for a second confirmation. Members see the change but cannot decide (the server enforces it too).
 */
export function ApprovalCard({ approval, live = false, canDecide = true }: { approval: Approval; live?: boolean; canDecide?: boolean }) {
  const [status, setStatus] = useState<ApprovalStatus>(approval.status);
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const cs = approval.changeSet;
  const destructive = approval.risk === "destructive";

  async function decide(decision: "approve" | "reject") {
    setBusy(decision);
    try {
      let next: ApprovalStatus = decision === "approve" ? "executed" : "rejected";
      if (live) {
        next = (await apiSend<{ status: ApprovalStatus }>(`/approvals/${encodeURIComponent(approval.id)}/decide`, "POST", { decision })).status;
      } else {
        await new Promise((r) => setTimeout(r, 500));
      }
      setStatus(next);
      if (next === "failed" || next === "unknown_outcome") {
        toast.error(next === "failed" ? "The change failed" : "Couldn't confirm the change", { description: `${PLATFORM_LABEL[approval.account.platform]} did not confirm it. See Activity for details.` });
      } else {
        toast.success(decision === "approve" ? "Change applied" : "Change rejected", {
          description: decision === "approve" ? `${PLATFORM_LABEL[approval.account.platform]} accepted it.` : "Nothing was changed in your account.",
        });
      }
    } catch (e) {
      toast.error("Couldn't save your decision", { description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setBusy(null);
      setConfirm(false);
    }
  }

  const decided = status !== "pending";

  return (
    <article className={cn("rounded-xl border bg-card p-5 transition-opacity", decided && "opacity-70")}>
      <header className="flex flex-wrap items-start gap-3">
        <PlatformMark platform={approval.account.platform} size={36} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] leading-snug font-medium tracking-[-0.34px] text-ink">{approval.summary}</h3>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            {PLATFORM_LABEL[approval.account.platform]} · {approval.account.name} · <code className="text-[12px]">{approval.tool}</code>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {approval.risk !== "write" && !decided ? (
            <Badge variant={destructive ? "rejected" : "pending"} className="before:hidden">
              {destructive ? <AlertTriangle /> : null}
              {RISK_LABEL[approval.risk]}
            </Badge>
          ) : null}
          <Badge variant={statusVariant(status)}>{STATUS_LABEL[status]}</Badge>
        </div>
      </header>

      {cs && cs.changes.length ? (
        <div className="mt-4 overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted text-left text-xs text-ink-muted">
              <tr>
                <th className="px-3 py-2 font-medium">What</th>
                <th className="px-3 py-2 font-medium">Setting</th>
                <th className="px-3 py-2 text-right font-medium">Now</th>
                <th className="w-6" aria-hidden="true" />
                <th className="px-3 py-2 font-medium">After</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {cs.changes.map((c, i) => (
                <tr key={i}>
                  <td className="max-w-[220px] truncate px-3 py-2 text-ink">{c.name ?? `${c.resource} ${c.id}`}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-ink-muted">{fieldLabel(c.field)}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap text-ink-subtle tabular-nums">{formatValue(c.before, c.unit, cs.currency_code)}</td>
                  <td className="text-ink-subtle" aria-label="becomes">
                    <ArrowRight className="size-3.5" />
                  </td>
                  <td className={cn("px-3 py-2 font-medium whitespace-nowrap tabular-nums", EFFECT_TONE[c.effect])}>{formatValue(c.after, c.unit, cs.currency_code)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {approval.reason || cs?.risk_reason ? (
        <div className="mt-3 grid gap-1 text-sm">
          {approval.reason ? (
            <p className="text-ink">
              <span className="text-ink-muted">{approval.requestedVia ?? "The AI"} says: </span>“{approval.reason}”
            </p>
          ) : null}
          {cs?.risk_reason && approval.risk !== "write" ? <p className="text-ink-muted">{cs.risk_reason}</p> : null}
        </div>
      ) : null}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-muted">
          {approval.requestedVia ? (
            <>
              Requested via <span className="font-medium text-ink">{approval.requestedVia}</span>
            </>
          ) : (
            "Requested"
          )}
          {approval.requestedBy ? <> by {approval.requestedBy}</> : null} · <span suppressHydrationWarning>{timeAgo(approval.createdAt)}</span>
          {!decided ? (
            <span className="inline-flex items-center gap-1">
              · <Clock className="size-3.5" /> <span suppressHydrationWarning>{timeLeft(approval.expiresAt)}</span>
            </span>
          ) : null}
        </p>
        {!decided && !canDecide ? <p className="text-[13px] text-ink-muted">Only owners and admins can approve.</p> : null}
        {!decided && canDecide ? (
          <div className="flex gap-2">
            <Button variant="outline" className="text-danger hover:text-danger" disabled={busy !== null} onClick={() => decide("reject")}>
              {busy === "reject" ? <Loader2 className="animate-spin" /> : <X />} Reject
            </Button>
            <Button variant={destructive ? "destructive" : "default"} disabled={busy !== null} onClick={() => (destructive ? setConfirm(true) : decide("approve"))}>
              {busy === "approve" ? <Loader2 className="animate-spin" /> : <Check />} {destructive ? "Approve removal" : "Approve"}
            </Button>
          </div>
        ) : null}
      </footer>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>This can&apos;t be undone</AlertDialogTitle>
            <AlertDialogDescription>
              {approval.summary} in {approval.account.name}. {PLATFORM_LABEL[approval.account.platform]} does not let removed items be restored.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => decide("approve")}>
              Approve removal
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
