import Link from "next/link";
import { headers } from "next/headers";
import { ArrowRight, CheckCircle2, Plug, Wrench, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getActivity, getApprovals, getConnections, getMe, getRules, getUsage, isSample } from "@/lib/dashboard/api";
import { summarizeConnections } from "@/lib/dashboard/connections";
import { EVENT_LABEL, timeAgo } from "@/lib/dashboard/format";
import { ApprovalCard } from "./_components/approval-card";
import { CopyField } from "./_components/copy-field";
import { PageHeader } from "./_components/page-header";

export const metadata = { title: "Overview · JackOfAds" };

export default async function Overview() {
  const [me, { approvals, canDecide }, { connections }, { rules, autoApprovedToday }, activity, usage] = await Promise.all([getMe(), getApprovals(), getConnections(), getRules(), getActivity(), getUsage()]);
  const h = await headers();
  const mcpUrl = me.mcpUrl ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost"}/mcp`;

  const pending = approvals.filter((a) => a.status === "pending");
  const accounts = connections.flatMap((c) => c.accounts);
  // Per platform: an old, empty sign-in left behind by a reconnect must not count as "reconnect needed".
  const needsReauth = [...summarizeConnections(connections).values()].filter((p) => p.status === "needs_reauth");
  const calls14 = usage.reduce((s, d) => s + d.calls, 0);
  const max = Math.max(...usage.map((d) => d.calls), 1);
  const firstName = me.email.split("@")[0]!.replace(/^./, (c) => c.toUpperCase());

  const stats = [
    { label: "Waiting for you", value: pending.length, note: pending.length ? `oldest ${timeAgo(pending[pending.length - 1]!.createdAt)}` : "all clear", icon: CheckCircle2, href: "/dashboard/approvals" },
    { label: "Accounts connected", value: accounts.length, note: `${accounts.filter((a) => a.access === "write").length} with write access`, icon: Plug, href: "/dashboard/connections" },
    { label: "Approved by rules today", value: autoApprovedToday, note: `limit ${rules.max_auto_per_day} a day`, icon: Zap, href: "/dashboard/automation" },
    { label: "Tool calls, 14 days", value: calls14.toLocaleString("en-US"), note: `${usage.at(-1)?.calls ?? 0} today`, icon: Wrench, href: "/dashboard" },
  ];

  return (
    <>
      <PageHeader title={`Welcome back, ${firstName}`} description="Here is what your AI agents want to change, and what they have done.">
        <Button asChild>
          <Link href="/dashboard/approvals">
            Review approvals <ArrowRight />
          </Link>
        </Button>
      </PageHeader>

      {needsReauth.length ? (
        <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning-tint px-4 py-3 text-sm">
          <p className="text-warning">
            <span className="font-medium">Reconnect needed:</span> {needsReauth.length === 1 ? "one platform sign-in expired" : `${needsReauth.length} platform sign-ins expired`}, so your AI can&apos;t read or change those accounts.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/connections">Reconnect</Link>
          </Button>
        </div>
      ) : null}

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, note, icon: Icon, href }) => (
          <Link key={label} href={href} className="group rounded-xl border bg-card p-4 transition-colors hover:border-brand/40">
            <div className="flex items-center justify-between text-sm text-ink-muted">
              {label}
              <Icon className="size-4 text-ink-subtle group-hover:text-brand" />
            </div>
            <p className="mt-3 text-[32px] leading-none font-medium tracking-[-0.04em] text-ink-strong tabular-nums">{value}</p>
            <p className="mt-2 text-[13px] text-ink-muted">{note}</p>
          </Link>
        ))}
      </section>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="waiting" className="grid content-start gap-4">
          <div className="flex items-center justify-between">
            <h2 id="waiting" className="text-xl font-medium tracking-[-0.6px] text-ink-strong">
              Waiting for you
            </h2>
            <Link href="/dashboard/approvals" className="text-sm font-medium text-brand hover:text-ink">
              All approvals
            </Link>
          </div>
          {pending.slice(0, 2).map((a) => (
            <ApprovalCard key={a.id} approval={a} live={!isSample} canDecide={canDecide} />
          ))}
          {pending.length > 2 ? (
            <Link href="/dashboard/approvals" className="rounded-xl border border-dashed p-4 text-center text-sm font-medium text-ink-muted hover:text-brand">
              {pending.length - 2} more waiting
            </Link>
          ) : null}
        </section>

        <aside className="grid content-start gap-4">
          <section className="rounded-xl border bg-card p-5" aria-labelledby="connect-ai">
            <h2 id="connect-ai" className="text-[17px] font-medium tracking-[-0.34px] text-ink">
              Connect your AI app
            </h2>
            <p className="mt-1 mb-3 text-sm text-ink-muted">Add this address as a custom connector in Claude, ChatGPT, Cursor or any MCP client, then sign in.</p>
            <CopyField value={mcpUrl} label="MCP server address" />
          </section>

          <section className="rounded-xl border bg-card p-5" aria-labelledby="usage">
            <div className="flex items-baseline justify-between">
              <h2 id="usage" className="text-[17px] font-medium tracking-[-0.34px] text-ink">
                Tool calls
              </h2>
              <span className="text-[13px] text-ink-muted">last 14 days</span>
            </div>
            <div className="mt-4 flex h-24 items-end gap-1" role="img" aria-label={`Tool calls per day, ${calls14} in total`}>
              {usage.map((d, i) => (
                <div key={d.day} className="flex-1" title={`${d.day}: ${d.calls} calls`}>
                  <div className={i === usage.length - 1 ? "rounded-sm bg-brand" : "rounded-sm bg-brand-tint"} style={{ height: `${Math.max(4, (d.calls / max) * 96)}px` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-ink-subtle">
              <span>{usage[0]?.day.slice(5)}</span>
              <span>today</span>
            </div>
          </section>

          <section className="rounded-xl border bg-card p-5" aria-labelledby="recent">
            <div className="flex items-baseline justify-between">
              <h2 id="recent" className="text-[17px] font-medium tracking-[-0.34px] text-ink">
                Recent activity
              </h2>
              <Link href="/dashboard/activity" className="text-sm font-medium text-brand hover:text-ink">
                View all
              </Link>
            </div>
            <ol className="mt-3 grid gap-3">
              {activity.slice(0, 5).map((e) => (
                <li key={e.id} className="grid grid-cols-[8px_minmax(0,1fr)] gap-3 text-sm">
                  <span className="mt-1.5 size-2 rounded-full bg-brand-tint ring-2 ring-brand/30" />
                  <div>
                    <p className="text-ink">
                      {EVENT_LABEL[e.event] ?? e.event}
                      {e.tool ? <span className="text-ink-muted"> · {e.tool}</span> : null}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {e.user ?? "JackOfAds"} · <span suppressHydrationWarning>{timeAgo(e.createdAt)}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}
