import { describe, expect, it } from "vitest";
import { mapTool } from "../../../inventory/mapping";
import { loadInventory, type Platform } from "../../inventory";

const VERBS: Record<"Read" | "Analyze" | "Create" | "Update" | "Delete", readonly string[]> = {
  Read: ["list", "get", "run", "inspect", "search", "resolve", "browse", "select", "help", "report"],
  Analyze: ["analyze", "compare", "audit", "validate", "optimize", "explain", "find", "research", "infer", "suggest"],
  Create: ["create", "add", "link", "submit", "upload", "duplicate", "invite"],
  Update: ["update", "pause", "resume", "bulk_update", "apply", "dismiss", "assign", "exclude", "schedule", "end", "promote", "publish", "verify", "request", "upload"],
  Delete: ["remove", "unlink"],
};

const PLATFORM_TOKEN: Partial<Record<Platform, string>> = {
  meta_ads: "meta",
  google_search_console: "gsc",
  google_analytics: "ga4",
  google_tag_manager: "gtm",
  bing_webmaster: "bing",
};

/**
 * Legacy disambiguation prefixes retained for Google-specific reference lookups / campaign-type selector.
 */
const LEGACY_EXCEPTIONS = new Set([
  "list_google_languages",
  "resolve_google_locations",
  "select_google_campaign_type",
]);

describe("tool naming conventions (docs/NAMING.md)", () => {
  const inv = loadInventory();

  it("every tool follows canonical verb, pluralization, and platform-token rules", () => {
    const violations: string[] = [];
    for (const t of inv) {
      if (LEGACY_EXCEPTIONS.has(t.name)) continue;
      const allowed = VERBS[t.action_type];
      const matchedVerb = allowed.find((v) => t.name.startsWith(`${v}_`));
      if (!matchedVerb) violations.push(`${t.name}: expected ${t.action_type} verb (${allowed.join("/")})`);
      if (matchedVerb === "list" && !t.name.endsWith("s")) violations.push(`${t.name}: list_* must end with a plural noun`);

      const isCombined = mapTool(t).domain === "combined" || t.name === "get_property_links";
      const token = PLATFORM_TOKEN[t.platform];
      if (!isCombined && token && !t.name.includes(`_${token}_`) && !t.name.endsWith(`_${token}`)) {
        violations.push(`${t.name}: expected "${token}" platform token for ${t.platform}`);
      }
      if (t.platform === "google_ads" && /(^|_)google(_|$)/.test(t.name)) {
        violations.push(`${t.name}: google_ads tools must not include "google" prefix`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("LEGACY_EXCEPTIONS contains only tools currently in the inventory", () => {
    const names = new Set(inv.map((t) => t.name));
    const stale = [...LEGACY_EXCEPTIONS].filter((n) => !names.has(n));
    expect(stale).toEqual([]);
  });
});
