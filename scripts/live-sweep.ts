/**
 * Live read sweep: calls every read tool against one workspace's real connected accounts and prints which fail.
 * Read tools only; nothing in any ad account changes. Each call goes through the normal tool pipeline with read-only
 * scope, so it is recorded like any other call (request ids start with "sweep-"). Uses the platforms' API quota.
 *
 *   npm run live:sweep -- [--workspace <id or name>] [--account <platform id>] [--platform google_ads,bing_webmaster] [--tool name,...] [--concurrency 2] [--json]
 *
 * One account per platform is swept: the one named with --account, else the first connected one.
 *
 * Needs the server's environment (database, ADS_MCP_KEYS, OAuth clients), so run it where the server runs, for example in
 * its container. Without --workspace it uses the only workspace, or lists them when there are several.
 */
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { loadConfig } from "../src/config";
import { schema } from "../src/db";
import { runTool } from "../src/mcp/pipeline";
import type { AnyTool } from "../src/mcp/tool";
import { formatReport, runSweep, type SweepAccount } from "../src/ops/live-sweep";
import { buildRuntime } from "../src/runtime";

const argv = process.argv.slice(2);
const flag = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const list = (name: string) => flag(name)?.split(",").map((s) => s.trim()).filter(Boolean);

const { db, registry, deps } = buildRuntime(loadConfig());

const tenants = await db.select({ id: schema.tenant.id, name: schema.tenant.name }).from(schema.tenant).orderBy(asc(schema.tenant.createdAt));
const want = flag("workspace");
const tenant = want ? tenants.find((t) => t.id === want || t.name.toLowerCase() === want.toLowerCase()) : tenants.length === 1 ? tenants[0] : undefined;
if (!tenant) {
  console.error(want ? `No workspace "${want}".` : "Several workspaces: pass --workspace <id or name>.");
  for (const t of tenants) console.error(`  ${t.id}  ${t.name}`);
  process.exit(1);
}
const [owner] = await db
  .select({ id: schema.appUser.id, role: schema.appUser.role })
  .from(schema.appUser)
  .where(and(eq(schema.appUser.tenantId, tenant.id), eq(schema.appUser.role, "owner")))
  .limit(1);
if (!owner) {
  console.error(`Workspace "${tenant.name}" has no owner.`);
  process.exit(1);
}

const runId = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
let n = 0;
const auth = { tenantId: tenant.id, userId: owner.id, role: owner.role as "owner", scopes: ["ads:read"] };
const call = (tool: AnyTool, args: Record<string, unknown>) => runTool(deps, tool, args, auth, undefined, `sweep-${runId}-${++n}`);

const platforms = list("platform");
const only = list("tool");

const listAccounts = registry.get("list_accounts")!;
const accEnv = await call(listAccounts, {});
const preferred = flag("account")?.replace(/-/g, "");
const accounts = ((accEnv.data as { accounts?: SweepAccount[] } | undefined)?.accounts ?? [])
  .filter((a) => !platforms || platforms.includes(a.platform))
  .sort((a, b) => Number(b.external_id.replace(/-/g, "") === preferred) - Number(a.external_id.replace(/-/g, "") === preferred));
console.log(`Workspace "${tenant.name}": ${accounts.length} account(s): ${accounts.map((a) => `${a.platform} ${a.name}`).join(", ") || "none"}`);

const results = await runSweep({
  tools: registry.list(),
  include: (t) => (!platforms || platforms.includes(t.platform)) && (!only || only.includes(t.name)),
  schemaOf: (t) => z.toJSONSchema(t.input, { io: "input", unrepresentable: "any" }) as never,
  accounts,
  call,
  concurrency: Number(flag("concurrency") ?? 2),
  onResult: (r) => process.stderr.write(`${r.verdict.padEnd(10)} ${r.tool}${r.code ? ` (${r.code})` : ""}\n`),
});
console.log("");
console.log(formatReport(results));
if (argv.includes("--json")) console.log(JSON.stringify({ workspace: tenant.id, run: runId, results }));
process.exit(0);
