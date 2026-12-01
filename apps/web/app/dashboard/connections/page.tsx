import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getConnections, getLinks, isSample } from "@/lib/dashboard/api";
import { summarizeConnections } from "@/lib/dashboard/connections";
import { timeAgo } from "@/lib/dashboard/format";
import { type Platform, PLATFORM_LABEL } from "@/lib/dashboard/types";
import { toolsFor } from "@/lib/site/data";
import { PageHeader } from "../_components/page-header";
import { PlatformMark } from "../_components/platform-mark";
import { ConnectButton, DisconnectButton } from "./disconnect-button";
import { LinksCard } from "./links-card";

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

const GOOGLE_PRODUCTS = new Set<Platform>(["google_search_console", "google_analytics", "google_tag_manager"]);

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const [{ connections, available, canManage }, { links, canManage: canLink }] = await Promise.all([getConnections(), getLinks()]);
  const live = !isSample;
  const byPlatform = summarizeConnections(connections);
  const googleAdsConnected = byPlatform.get("google_ads")?.status === "active";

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
          const sum = byPlatform.get(platform) ?? { status: "none" as const, accounts: [], connections: [] };
          const users = [...new Set(sum.connections.map((c) => c.externalUser).filter(Boolean))];
          const canConnect = canManage && available.includes(platform);
          return (
            <section key={platform} className="rounded-xl border bg-card" aria-labelledby={`p-${platform}`}>
              <div className="flex flex-wrap items-center gap-4 p-5">
                <PlatformMark platform={platform} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id={`p-${platform}`} className="text-[17px] font-medium tracking-[-0.34px] text-ink">
                      {PLATFORM_LABEL[platform]}
                    </h2>
                    {sum.status === "active" ? <Badge variant="approved">Connected</Badge> : null}
                    {sum.status === "needs_reauth" ? (
                      <Badge variant="pending" className="before:hidden">
                        <AlertTriangle /> Reconnect needed
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-ink-muted">
                    {sum.status !== "none" ? (
                      <>
                        {sum.accounts.length} {sum.accounts.length === 1 ? "account" : "accounts"}
                        {users.length ? ` · signed in as ${users.join(", ")}` : ""}
                      </>
                    ) : (
                      <>
                        {BLURB[platform]} {toolsFor(platform).length} tools.
                        {GOOGLE_PRODUCTS.has(platform) && googleAdsConnected ? " Google asks for permission per product, so this is a separate step from Google Ads." : ""}
                      </>
                    )}
                  </p>
                </div>
                <div className="flex gap-2">
                  {!canManage ? null : !available.includes(platform) ? (
                    <span className="text-sm text-ink-muted">Not set up on this server</span>
                  ) : sum.status === "none" ? (
                    <ConnectButton platform={platform} label="Connect" live={live} />
                  ) : sum.status === "needs_reauth" ? (
                    <ConnectButton platform={platform} label="Reconnect" live={live} />
                  ) : (
                    <ConnectButton platform={platform} label="Add accounts" live={live} variant="outline" />
                  )}
                </div>
              </div>

              {sum.connections.map((conn) => (
                <div key={conn.id} className="border-t">
                  {sum.connections.length > 1 || canConnect ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-muted/60 px-5 py-2 text-xs text-ink-muted">
                      <span>
                        {conn.externalUser ?? "Sign-in"} · connected {timeAgo(conn.createdAt)}
                        {conn.status === "needs_reauth" ? " · expired" : ""}
                        {conn.expiresAt && conn.status === "active" ? ` · access expires ${conn.expiresAt.slice(0, 10)}` : ""}
                      </span>
                      {canManage ? <DisconnectButton id={conn.id} platform={`${PLATFORM_LABEL[platform]} (${conn.externalUser ?? "this sign-in"})`} accounts={conn.accounts.length} live={live} /> : null}
                    </div>
                  ) : null}
                  <ul className="divide-y">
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
                </div>
              ))}
            </section>
          );
        })}
      </div>
      <LinksCard
        links={links}
        accounts={[...byPlatform.entries()].flatMap(([platform, sum]) => sum.accounts.map((a) => ({ id: a.id, platform, name: a.displayName || a.externalId, externalId: a.externalId })))}
        canManage={canLink}
        live={live}
      />
    </>
  );
}
