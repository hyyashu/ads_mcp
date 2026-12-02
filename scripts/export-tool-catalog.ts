/**
 * Writes the public tool catalog the web app shows:
 *   apps/web/lib/site/tool-catalog.json  every implemented tool's name, title, description, platform and whether it reads or
 *                                        changes (and how risky a change is): platform pages, counts.
 *   apps/web/lib/site/tool-params.json   each tool's input parameters (name, type, required, description, allowed values,
 *                                        default, limits): the docs' tool reference pages.
 * Run after adding or changing tools:
 *   npm run site:catalog
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { loadInventory } from "../src/inventory";
import { ToolRegistry } from "../src/mcp/registry";
import { riskOf } from "../src/mcp/tool";
import { allTools } from "../src/platforms";

type Json = {
  type?: string | string[];
  description?: string;
  enum?: unknown[];
  const?: unknown;
  default?: unknown;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
  format?: string;
  items?: Json;
  properties?: Record<string, Json>;
  required?: string[];
  anyOf?: Json[];
};

export interface Param {
  name: string;
  type: string;
  required: boolean;
  description?: string;
  values?: string[];
  default?: unknown;
  limits?: string;
  /** Fields of an object, or of each item of an array of objects. */
  fields?: Param[];
}

const typeOf = (s: Json): string => {
  if (s.anyOf) return [...new Set(s.anyOf.map(typeOf).filter((t) => t !== "null"))].join(" or ") || "any";
  if (s.enum) return "enum";
  if (s.const !== undefined) return "constant";
  const t = Array.isArray(s.type) ? s.type.filter((x) => x !== "null").join(" or ") : (s.type ?? "any");
  if (t === "array") return `array of ${s.items ? typeOf(s.items) : "any"}`;
  return t;
};

const limitsOf = (s: Json): string | undefined => {
  const parts: string[] = [];
  if (s.minimum !== undefined) parts.push(`min ${s.minimum}`);
  if (s.exclusiveMinimum !== undefined) parts.push(`more than ${s.exclusiveMinimum}`);
  if (s.maximum !== undefined) parts.push(`max ${s.maximum}`);
  if (s.minLength !== undefined && s.minLength > 1) parts.push(`at least ${s.minLength} characters`);
  if (s.maxLength !== undefined) parts.push(`up to ${s.maxLength} characters`);
  const items = (n: number) => `${n} item${n === 1 ? "" : "s"}`;
  if (s.minItems !== undefined && s.minItems > 0) parts.push(`at least ${items(s.minItems)}`);
  if (s.maxItems !== undefined) parts.push(`up to ${items(s.maxItems)}`);
  if (s.format) parts.push(s.format);
  return parts.length ? parts.join(", ") : undefined;
};

function params(s: Json, depth = 0): Param[] {
  const req = new Set(s.required ?? []);
  return Object.entries(s.properties ?? {}).map(([name, p]) => {
    const inner = p.anyOf?.find((x) => x.type !== "null") ?? p;
    const values = (inner.enum ?? inner.items?.enum)?.map(String);
    const obj = inner.type === "object" ? inner : inner.type === "array" && inner.items?.type === "object" ? inner.items : undefined;
    return {
      name,
      type: typeOf(p),
      required: req.has(name),
      ...(p.description ? { description: p.description } : {}),
      ...(values ? { values } : {}),
      ...(p.default !== undefined ? { default: p.default } : {}),
      ...(limitsOf(inner) ? { limits: limitsOf(inner) } : {}),
      ...(obj && depth < 2 ? { fields: params(obj, depth + 1) } : {}),
    };
  });
}

const registry = new ToolRegistry(loadInventory()).registerAll(allTools());
const list = registry.list().sort((a, b) => a.platform.localeCompare(b.platform) || a.name.localeCompare(b.name));
const tools = list.map((t) => ({ name: t.name, platform: t.platform, title: t.title, description: t.description, kind: t.kind, risk: riskOf(t) }));
const toolParams = Object.fromEntries(list.map((t) => [t.name, { account: t.accountScope !== "none", params: params(z.toJSONSchema(t.input, { io: "input", unrepresentable: "any" }) as Json) }]));

const out = (f: string) => fileURLToPath(new URL(`../apps/web/lib/site/${f}`, import.meta.url));
writeFileSync(out("tool-catalog.json"), `${JSON.stringify({ generatedFrom: "src/platforms (npm run site:catalog)", count: tools.length, tools }, null, 1)}\n`);
writeFileSync(out("tool-params.json"), `${JSON.stringify({ generatedFrom: "src/platforms (npm run site:catalog)", tools: toolParams })}\n`);
console.log(`Wrote ${tools.length} tools to apps/web/lib/site/tool-catalog.json and tool-params.json`);
