"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EVENT_LABEL, timeAgo } from "@/lib/dashboard/format";
import type { AuditEvent } from "@/lib/dashboard/types";

const KINDS = [
  { value: "all", label: "All activity" },
  { value: "approval", label: "Approvals" },
  { value: "connection", label: "Connections" },
  { value: "policy", label: "Rule changes" },
  { value: "token", label: "Access revoked" },
  { value: "web", label: "Sign-ins" },
];

export function ActivityTable({ events }: { events: AuditEvent[] }) {
  const [kind, setKind] = useState("all");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return events.filter(
      (e) =>
        (kind === "all" || e.event.startsWith(`${kind}.`) || (kind === "connection" && e.event.startsWith("account_link.")) || (kind === "token" && e.event === "oauth.consent")) &&
        (!needle || [e.event, e.tool, e.user, e.account].some((v) => v?.toLowerCase().includes(needle))),
    );
  }, [events, kind, q]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tool, person or account" className="pl-9" aria-label="Search activity" />
        </div>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger className="w-[180px]" aria-label="Filter by type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KINDS.map((k) => (
              <SelectItem key={k.value} value={k.value}>
                {k.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Event</TableHead>
              <TableHead>Tool</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Who</TableHead>
              <TableHead>Result</TableHead>
              <TableHead className="text-right">When</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-medium whitespace-nowrap text-ink">{EVENT_LABEL[e.event] ?? e.event}</TableCell>
                <TableCell>{e.tool ? <code className="text-[13px]">{e.tool}</code> : <span className="text-ink-subtle">—</span>}</TableCell>
                <TableCell className="whitespace-nowrap">{e.account ?? <span className="text-ink-subtle">—</span>}</TableCell>
                <TableCell className="whitespace-nowrap">{e.user ?? (e.event === "approval.auto_approved" ? "Automation rule" : "JackOfAds")}</TableCell>
                <TableCell>
                  {e.outcome ? <Badge variant={e.outcome === "ok" || e.outcome === "executed" ? "approved" : "rejected"}>{e.outcome === "ok" ? "OK" : e.outcome.replace(/_/g, " ").replace(/^./, (ch) => ch.toUpperCase())}</Badge> : <span className="text-ink-subtle">—</span>}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap text-ink-muted" suppressHydrationWarning>{timeAgo(e.createdAt)}</TableCell>
              </TableRow>
            ))}
            {!shown.length ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-ink-muted">
                  No activity matches.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
