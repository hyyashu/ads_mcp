import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EXPECTED, PLATFORMS, loadInventory, validateInventory } from "../src/inventory";
import { type Limitation, ToolRegistry, reconcile } from "../src/mcp/registry";
import { allTools } from "../src/platforms";

const inv = loadInventory();
const problems = validateInventory(inv);
const registry = new ToolRegistry(inv).registerAll(allTools());
const limitations = JSON.parse(readFileSync(fileURLToPath(new URL("../inventory/limitations.json", import.meta.url)), "utf8")) as Record<string, Limitation>;
const rec = reconcile(inv, registry, limitations);
problems.push(...rec.errors);

for (const t of inv) {
  const row = rec.rows.find((r) => r.name === t.name)!;
  const expectedSchema = registry.has(t.name) ? "defined" : limitations[t.name] ? "external_limitation" : "needs_api_mapping";
  if (t.implementation_status !== row.status) problems.push(`${t.name}: implementation_status=${t.implementation_status} contradicts live status ${row.status}`);
  if (t.input_schema_status !== expectedSchema) problems.push(`${t.name}: input_schema_status=${t.input_schema_status} contradicts ${expectedSchema}`);
}

if (problems.length) {
  console.error(`Inventory INVALID:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`Inventory valid: ${inv.length} tools (${PLATFORMS.map((p) => `${EXPECTED[p]} ${p}`).join(", ")}), all names unique, flags and statuses consistent.`);
