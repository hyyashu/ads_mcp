/**
 * Writes the public tool catalog the web app's platform pages show: every implemented tool's name, title, description,
 * platform and whether it reads or changes (and how risky a change is). Run after adding or changing tools:
 *   npm run site:catalog
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadInventory } from "../src/inventory";
import { ToolRegistry } from "../src/mcp/registry";
import { riskOf } from "../src/mcp/tool";
import { allTools } from "../src/platforms";

const registry = new ToolRegistry(loadInventory()).registerAll(allTools());
const tools = registry
  .list()
  .map((t) => ({ name: t.name, platform: t.platform, title: t.title, description: t.description, kind: t.kind, risk: riskOf(t) }))
  .sort((a, b) => a.platform.localeCompare(b.platform) || a.name.localeCompare(b.name));
const out = fileURLToPath(new URL("../apps/web/lib/site/tool-catalog.json", import.meta.url));
writeFileSync(out, `${JSON.stringify({ generatedFrom: "src/platforms (npm run site:catalog)", count: tools.length, tools }, null, 1)}\n`);
console.log(`Wrote ${tools.length} tools to apps/web/lib/site/tool-catalog.json`);
