import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApprovals, isSample } from "@/lib/dashboard/api";
import { STATUS_LABEL, statusVariant, timeAgo } from "@/lib/dashboard/format";
import { PLATFORM_LABEL } from "@/lib/dashboard/types";
import { ApprovalCard } from "../_components/approval-card";
import { PageHeader } from "../_components/page-header";

export const metadata = { title: "Approvals" };

export default async function ApprovalsPage() {
  const { approvals, canDecide } = await getApprovals();
  const pending = approvals.filter((a) => a.status === "pending");
  const history = approvals.filter((a) => a.status !== "pending");

  return (
    <>
      <PageHeader title="Approvals" description="Every change your AI agents ask for waits here. Nothing reaches your ad accounts until someone approves it, or an automation rule you set covers it." />
      <Tabs defaultValue="pending">
        <TabsList className="mb-5">
          <TabsTrigger value="pending">
            Pending <span className="ml-1 rounded-full bg-brand-tint px-1.5 text-xs text-brand-ink tabular-nums">{pending.length}</span>
          </TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="grid gap-4">
          {pending.length ? (
            pending.map((a) => <ApprovalCard key={a.id} approval={a} live={!isSample} canDecide={canDecide} />)
          ) : (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <p className="text-lg font-medium text-ink">Nothing waiting</p>
              <p className="mt-1 text-ink-muted">When your AI asks to change an account, the request appears here.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="history">
          <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Change</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Requested by</TableHead>
                  <TableHead>Decided by</TableHead>
                  <TableHead>When</TableHead>
                  <TableHead className="text-right">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="max-w-[320px]">
                      <p className="truncate font-medium text-ink">{a.summary}</p>
                      <code className="text-xs text-ink-muted">{a.tool}</code>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {a.account.name}
                      <p className="text-xs text-ink-muted">{PLATFORM_LABEL[a.account.platform]}</p>
                    </TableCell>
                    <TableCell>{a.requestedVia ?? a.requestedBy ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{a.approvedByRule ? <Badge variant="outline">Rule: {a.approvedByRule}</Badge> : (a.decidedBy ?? "—")}</TableCell>
                    <TableCell className="whitespace-nowrap text-ink-muted" suppressHydrationWarning>{a.decidedAt ? timeAgo(a.decidedAt) : timeAgo(a.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={statusVariant(a.status)}>{STATUS_LABEL[a.status]}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
