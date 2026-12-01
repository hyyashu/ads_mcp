import { AlertTriangle, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getConnections, isSample } from "@/lib/dashboard/api";
import { timeAgo } from "@/lib/dashboard/format";
import { type Platform, PLATFORM_LABEL, PLATFORM_TOOLS } from "@/lib/dashboard/types";
import { PageHeader } from "../_components/page-header";
import { PlatformMark } from "../_components/platform-mark";
import { ConnectButton, DisconnectButton } from "./disconnect-button";

export const metadata = { title: "Connections" };

const ORDER: Platform[] = ["google_ads", "meta_ads", "google_search_console", "google_analytics", "google_tag_manager", "bing_webmaster"];

const BLURB: Record<Platform, string> = {
  google_ads: "Campaigns, keywords, budgets, assets and reports.",
  meta_ads: "Campaigns, ad sets, ads, audiences and insights.",
  google_search_console: "Search queries, pages, indexing and sitemaps.",
  google_analytics: "Reports, key events and conversions.",
  google_tag_manager: "Tags, triggers, variables and versions.",
  bing_webmaster: "Bing search traffic, indexing and keywords.",
};

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const { connections, available, canManage } = await getConnections();
  const live = !isSample;
  const byPlatform = new Map(connections.map((c) => [c.platform, c]));

  return (
    <>
      <PageHeader
        title="Connections"
        description="The ad and analytics accounts your AI can use. Accounts with read access can be analysed; write access lets your AI request changes, which still need approval."
      />
      {msg ? (
        <p role="status" className="mb-4 rounded-xl border border-brand/30 bg-brand-wash px-4 py-3 text-sm text-brand-ink">
          {msg.slice(0, 300)}
        </p>
      ) : null}
      <div className="grid gap-4">
        {ORDER.map((platform) => {
          const conn = byPlatform.get(platform);
          return (
            <section key={platform} className="rounded-xl border bg-card" aria-labelledby={`p-${platform}`}>
              <div className="flex flex-wrap items-center gap-4 p-5">
                <PlatformMark platform={platform} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id={`p-${platform}`} className="text-[17px] font-medium tracking-[-0.34px] text-ink">
                      {PLATFORM_LABEL[platform]}
                    </h2>
                    {conn?.status === "active" ? <Badge variant="approved">Connected</Badge> : null}
                    {conn?.status === "needs_reauth" ? (
                      <Badge variant="pending" className="before:hidden">
                        <AlertTriangle /> Reconnect needed
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-ink-muted">
                    {conn ? (
                      <>
                        Signed in as {conn.externalUser ?? "unknown"} · connected {timeAgo(conn.createdAt)}
                        {conn.expiresAt ? ` · access expires ${conn.expiresAt.slice(0, 10)}` : ""}
                      </>
                    ) : (
                      <>
                        {BLURB[platform]} {PLATFORM_TOOLS[platform]} tools.
                      </>
                    )}
                  </p>
                </div>
                <div className="flex gap-2">
                  {!canManage ? null : !available.includes(platform) ? (
                    <span className="text-sm text-ink-muted">Not set up on this server</span>
                  ) : (
                    <>
                      {!conn ? <ConnectButton platform={platform} label="Connect" live={live} /> : null}
                      {conn?.status === "needs_reauth" ? <ConnectButton platform={platform} label="Reconnect" live={live} /> : null}
                      {conn ? <DisconnectButton id={conn.id} platform={PLATFORM_LABEL[platform]} accounts={conn.accounts.length} live={live} /> : null}
                    </>
                  )}
                </div>
              </div>

              {conn && conn.accounts.length ? (
                <ul className="divide-y border-t">
                  {conn.accounts.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">{a.displayName || a.externalId}</p>
                        <p className="truncate text-xs text-ink-muted">
                          {a.externalId}
                          {a.currencyCode ? ` · ${a.currencyCode}` : ""}
                        </p>
                      </div>
                      <Badge variant={a.access === "write" ? "default" : "outline"}>{a.access === "write" ? "Read and write" : "Read only"}</Badge>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>
    </>
  );
}
