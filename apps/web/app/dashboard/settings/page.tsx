import { headers } from "next/headers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getMe, getMembers, getTokens, isSample } from "@/lib/dashboard/api";
import { timeAgo } from "@/lib/dashboard/format";
import { CopyField } from "../_components/copy-field";
import { PageHeader } from "../_components/page-header";
import { RevokeButton } from "./revoke-button";

export const metadata = { title: "Settings" };

const ROLE_HELP = { owner: "Everything, including deleting the workspace", admin: "Connect accounts, approve changes and manage rules", member: "Use the AI tools and see activity" };

export default async function SettingsPage() {
  const [me, members, { tokens, canRevoke }] = await Promise.all([getMe(), getMembers(), getTokens()]);
  const h = await headers();
  const mcpUrl = me.mcpUrl ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost"}/mcp`;

  return (
    <>
      <PageHeader title="Settings" description="Your workspace, the people in it, and the apps that can reach it." />
      <div className="grid gap-6">
        <Card title="Workspace">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="ws-name">Name</Label>
              <Input id="ws-name" defaultValue={me.workspace} readOnly />
            </div>
            <div className="grid gap-2">
              <Label>MCP server address</Label>
              <CopyField value={mcpUrl} label="MCP server address" />
            </div>
          </div>
        </Card>

        <Card title="People" description="Inviting people from the dashboard is coming soon.">
          <div className="-mx-5 overflow-x-auto border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Last active</TableHead>
                  <TableHead className="pr-5 text-right">Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="pl-5 font-medium text-ink">{m.email}</TableCell>
                    <TableCell>
                      <Badge variant={m.role === "member" ? "outline" : "default"} title={ROLE_HELP[m.role]}>
                        {m.role[0]!.toUpperCase() + m.role.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-ink-muted">{m.lastActive ? timeAgo(m.lastActive) : "never"}</TableCell>
                    <TableCell className="pr-5 text-right text-ink-muted">{timeAgo(m.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="mt-4 grid gap-1 text-[13px] text-ink-muted">
            {Object.entries(ROLE_HELP).map(([role, help]) => (
              <li key={role}>
                <span className="font-medium text-ink">{role[0]!.toUpperCase() + role.slice(1)}:</span> {help}
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Connected apps and tokens" description="AI apps that signed in with OAuth, and API tokens for scripts. Revoking one cuts its access at once.">
          <div className="-mx-5 overflow-x-auto border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Name</TableHead>
                  <TableHead>Access</TableHead>
                  <TableHead>Last used</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="pr-5 text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {tokens.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-ink-muted">
                      No AI apps or tokens yet. Add the MCP address above to your AI app to connect it.
                    </TableCell>
                  </TableRow>
                ) : null}
                {tokens.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="pl-5 font-medium text-ink">{t.label}</TableCell>
                    <TableCell>
                      <Badge variant={t.scopes.includes("ads:write") ? "default" : "outline"}>{t.scopes.includes("ads:write") ? "Read and request changes" : "Read only"}</Badge>
                    </TableCell>
                    <TableCell className="text-ink-muted">{t.lastUsedAt ? timeAgo(t.lastUsedAt) : "never"}</TableCell>
                    <TableCell className="text-ink-muted">{t.expiresAt ? t.expiresAt.slice(0, 10) : "never"}</TableCell>
                    <TableCell className="pr-5 text-right">
                      {canRevoke ? <RevokeButton id={t.id} label={t.label} live={!isSample} /> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Card title="Delete workspace" description="Revokes every connection and token and deletes approvals, rules and the activity log. Your ad accounts are not changed." tone="danger">
          <Button variant="destructive" disabled title="Coming soon">
            Delete workspace
          </Button>
        </Card>
      </div>
    </>
  );
}

function Card({ title, description, action, tone, children }: { title: string; description?: string; action?: React.ReactNode; tone?: "danger"; children: React.ReactNode }) {
  return (
    <section className={tone === "danger" ? "rounded-xl border border-danger/30 bg-card p-5" : "rounded-xl border bg-card p-5"}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-medium tracking-[-0.34px] text-ink">{title}</h2>
          {description ? <p className="mt-0.5 max-w-[620px] text-sm text-ink-muted">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
