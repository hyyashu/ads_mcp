/**
 * Writes the docs' tool reference: content/docs/tools/<platform>/<tool>.mdx, one page per tool, plus each platform's
 * index page and the folder ordering (meta.json). The source is the tool catalog the server exports
 * (lib/site/tool-catalog.json and tool-params.json, written by `npm run site:catalog` in the repo root), so the reference
 * always lists the tools the server really has. The output folder is generated: do not edit it, it is not committed.
 *   node scripts/gen-tool-docs.mjs   (run by `npm run dev` and `npm run build`)
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(join(root, "lib/site/tool-catalog.json"), "utf8")).tools;
const params = JSON.parse(readFileSync(join(root, "lib/site/tool-params.json"), "utf8")).tools;
const out = join(root, "content/docs/tools");

/** Folder order and names, matching the platform pages (lib/site/data.ts). */
const PLATFORMS = [
  { key: "google_ads", slug: "google-ads", name: "Google Ads", guide: "/docs/platforms/google-ads", account: "a Google Ads customer id such as 488-059-4061" },
  { key: "meta_ads", slug: "meta-ads", name: "Meta Ads", guide: "/docs/platforms/meta-ads", account: "a Meta ad account id such as act_123456789" },
  { key: "google_search_console", slug: "search-console", name: "Search Console", guide: "/docs/platforms/search-console", account: "a Search Console property such as https://example.com/ or sc-domain:example.com" },
  { key: "google_analytics", slug: "google-analytics", name: "Google Analytics 4", guide: "/docs/platforms/google-analytics", account: "a GA4 property such as properties/123456789" },
  { key: "google_tag_manager", slug: "tag-manager", name: "Tag Manager", guide: "/docs/platforms/tag-manager", account: "a Tag Manager container such as accounts/123/containers/456" },
  { key: "bing_webmaster", slug: "bing-webmaster", name: "Bing Webmaster Tools", guide: "/docs/platforms/bing-webmaster", account: "a site URL verified in Bing Webmaster Tools" },
];

/** Descriptions for common parameters that the server's schemas leave undescribed. */
const COMMON = {
  campaign_id: "Campaign id (digits). list_campaigns returns them.",
  campaign_ids: "Campaign ids (digits).",
  ad_group_id: "Ad group id (digits).",
  ad_group_ids: "Ad group ids (digits).",
  ad_id: "Ad id (digits).",
  criterion_id: "Criterion id of the keyword (digits).",
  criterion_ids: "Criterion ids of the keywords (digits).",
  conversion_action_id: "Conversion action id (digits). list_conversion_actions returns them.",
  shared_set_id: "Negative keyword list id (digits). list_negative_keyword_lists returns them.",
  asset_group_id: "Performance Max asset group id (digits).",
  asset_group_ids: "Performance Max asset group ids (digits).",
  asset_ids: "Asset ids (digits).",
  label_id: "Label id (digits).",
  start_date: "First day, YYYY-MM-DD, in the account's time zone.",
  end_date: "Last day (inclusive), YYYY-MM-DD.",
  date_range: "A named period, such as LAST_30_DAYS. Use either this or start_date and end_date.",
  limit: "Maximum rows returned.",
};

const RISK = {
  read: { label: "Read", text: "Runs straight away and reads live data. It changes nothing." },
  write: { label: "Change", text: "Proposes a change. Nothing changes until an owner or admin approves it, unless an automation rule covers it." },
  high_impact: { label: "High-impact change", text: "Proposes a change that can raise spend or change what bidding optimises for. It waits for an owner or admin to approve it." },
  destructive: { label: "Removes", text: "Proposes a permanent removal. It always waits for a person: automation rules never cover removals." },
};

/** Text safe for MDX: no JSX tags or expressions, no table breaks. */
const esc = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/[{}<>]/g, (c) => ({ "{": "\\{", "}": "\\}", "<": "&lt;", ">": "&gt;" })[c]);
const cell = (s) => esc(s).replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
const yaml = (s) => JSON.stringify(String(s ?? ""));
const slugOf = (name) => name.replace(/_/g, "-");
const firstSentence = (s) => {
  const m = /^(.{40,220}?[.!?])(\s|$)/.exec(s);
  if (m) return m[1].trim();
  // No sentence end early enough: cut at a word boundary.
  const cut = s.slice(0, 200);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
};

function paramRows(list, prefix = "") {
  const rows = [];
  for (const p of list) {
    const name = `${prefix}${p.name}`;
    const notes = [p.description ?? (prefix ? "" : COMMON[p.name] ?? "")];
    if (p.values) notes.push(`One of: ${p.values.map((v) => `\`${v}\``).join(", ")}.`);
    if (p.default !== undefined) notes.push(`Default: \`${JSON.stringify(p.default)}\`.`);
    if (p.limits) notes.push(`Limits: ${p.limits}.`);
    rows.push(`| \`${name}\` | ${cell(p.type)} | ${p.required ? "Yes" : "No"} | ${cell(notes.filter(Boolean).join(" "))} |`);
    if (p.fields) rows.push(...paramRows(p.fields, `${name}${p.type.startsWith("array") ? "[]" : ""}.`));
  }
  return rows;
}

function example(p, platform) {
  if (p.name === "account_id") return platform.key === "google_ads" ? "123-456-7890" : platform.key === "meta_ads" ? "act_123456789" : platform.key === "google_analytics" ? "properties/123456789" : platform.key === "google_tag_manager" ? "accounts/123/containers/456" : "https://example.com/";
  if (p.values) return p.type.startsWith("array") ? [p.values[0]] : p.values[0];
  if (p.default !== undefined) return p.default;
  if (/_ids?$/.test(p.name)) return p.type.startsWith("array") ? ["1234567890"] : "1234567890";
  if (p.name.endsWith("_date")) return "2026-11-01";
  if (p.fields) {
    const obj = Object.fromEntries(p.fields.filter((f) => f.required).map((f) => [f.name, example(f, platform)]));
    return p.type.startsWith("array") ? [obj] : obj;
  }
  if (p.type.startsWith("array")) return ["…"];
  if (p.type === "number" || p.type === "integer") return 1;
  if (p.type === "boolean") return true;
  return "…";
}

function toolPage(t, platform) {
  const info = params[t.name] ?? { params: [] };
  const risk = RISK[t.risk] ?? RISK.read;
  const required = info.params.filter((p) => p.required);
  const args = Object.fromEntries(required.map((p) => [p.name, example(p, platform)]));
  const lines = [
    "---",
    `title: ${yaml(t.name)}`,
    `description: ${yaml(`${t.title}. ${firstSentence(t.description)}`)}`,
    "---",
    "",
    `**${esc(t.title)}** · ${platform.name} · ${risk.label}`,
    "",
    esc(t.description),
    "",
    `<Callout title="${risk.label}"${t.kind === "read" ? "" : ' type="warn"'}>`,
    `${esc(risk.text)}${t.kind === "write" && platform.key === "google_ads" ? " Google checks the exact request when it is proposed, so a change Google would refuse is reported straight away instead of being queued." : ""} [How approvals work](/docs/concepts/approvals).`,
    "</Callout>",
    "",
    "## Parameters",
    "",
  ];
  if (info.params.length) {
    lines.push("| Parameter | Type | Required | Description |", "| --- | --- | --- | --- |", ...paramRows(info.params), "");
    if (info.account) lines.push(`\`account_id\` takes ${platform.account}, or the \`account_id\` that \`list_accounts\` returns.`, "");
  } else lines.push("This tool takes no parameters.", "");
  lines.push(
    "## Example call",
    "",
    "What an AI app sends, shown with only the required arguments (some tools also need one of their optional ones). You never type this: ask in your own words and the AI app picks the tool.",
    "",
    "```json",
    JSON.stringify({ tool: t.name, arguments: args }, null, 2),
    "```",
    "",
    "## Related",
    "",
    `- [${platform.name} tools](/docs/tools/${platform.slug})`,
    `- [Connecting ${platform.name}](${platform.guide})`,
    "",
  );
  return lines.join("\n");
}

function platformIndex(platform, tools) {
  const reads = tools.filter((t) => t.kind === "read");
  const writes = tools.filter((t) => t.kind === "write");
  const table = (list) => ["| Tool | What it does |", "| --- | --- |", ...list.map((t) => `| [\`${t.name}\`](/docs/tools/${platform.slug}/${slugOf(t.name)}) | ${cell(t.title)} |`)].join("\n");
  return [
    "---",
    `title: ${yaml(`${platform.name} tools`)}`,
    `icon: ${yaml(platform.key)}`,
    `description: ${yaml(`All ${tools.length} ${platform.name} tools in JackOfAds: ${reads.length} that read data and ${writes.length} that propose changes for approval.`)}`,
    "---",
    "",
    `JackOfAds has **${tools.length} ${platform.name} tools**: ${reads.length} read live data and ${writes.length} propose changes, which wait for approval. See [Connecting ${platform.name}](${platform.guide}) to set it up.`,
    "",
    `## Read tools (${reads.length})`,
    "",
    reads.length ? table(reads) : "None.",
    "",
    `## Change tools (${writes.length})`,
    "",
    writes.length ? table(writes) : `${platform.name} tools only read data.`,
    "",
  ].join("\n");
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const counts = [];
for (const platform of PLATFORMS) {
  const tools = catalog.filter((t) => t.platform === platform.key).sort((a, b) => a.name.localeCompare(b.name));
  if (!tools.length) continue;
  const dir = join(out, platform.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.mdx"), platformIndex(platform, tools));
  for (const t of tools) writeFileSync(join(dir, `${slugOf(t.name)}.mdx`), toolPage(t, platform));
  const reads = tools.filter((t) => t.kind === "read").map((t) => slugOf(t.name));
  const writes = tools.filter((t) => t.kind === "write").map((t) => slugOf(t.name));
  writeFileSync(join(dir, "meta.json"), `${JSON.stringify({ title: platform.name, icon: platform.key, pages: ["---Read---", ...reads, ...(writes.length ? ["---Change---", ...writes] : [])] }, null, 2)}\n`);
  counts.push({ platform, tools });
}
writeFileSync(
  join(out, "index.mdx"),
  [
    "---",
    'title: "Tool reference"',
    `description: ${yaml(`Every tool JackOfAds gives your AI app: ${catalog.length} tools across ${counts.length} platforms, with their parameters.`)}`,
    "---",
    "",
    `JackOfAds gives your AI app **${catalog.length} tools**. Your AI app picks them for you: you ask in your own words. This reference is for checking what a tool does, which parameters it takes and whether it changes anything.`,
    "",
    "| Platform | Tools | Read | Change |",
    "| --- | --- | --- | --- |",
    ...counts.map(({ platform, tools }) => `| <Logo name="${platform.key}" />[${platform.name}](/docs/tools/${platform.slug}) | ${tools.length} | ${tools.filter((t) => t.kind === "read").length} | ${tools.filter((t) => t.kind === "write").length} |`),
    "",
    "Workspace tools such as `list_accounts`, `get_usage_status` and `report_tool_problem` are listed under Google Ads.",
    "",
  ].join("\n"),
);
writeFileSync(join(out, "meta.json"), `${JSON.stringify({ title: "Tool reference", pages: [...counts.map(({ platform }) => platform.slug)] }, null, 2)}\n`);
console.log(`Wrote ${catalog.length} tool pages in ${counts.length} platform folders to content/docs/tools`);
