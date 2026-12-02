import { describe, expect, it } from "vitest";
import { GoogleAdsClient, canValidateRpc } from "../../platforms/google/client";
import { GoogleAdsHttp } from "../../platforms/google/http";
import { googleTools } from "../../platforms/google";
import { STATE_WRITES } from "../../platforms/google/tools/write-kit";
import { schemaChecked } from "../support/schema-guard";

/**
 * Every Google Ads change is checked by Google (validate_only) when it is proposed, before it reaches the approval queue.
 * Tools built with stateWrite get this from the kit; the hand-written ones below call checkWithGoogle (or validate_only)
 * themselves, each with its own test in the tool's test file.
 */
const HAND_CHECKED = [
  "add_keywords",
  "add_negative_keywords",
  "add_negative_keywords_to_list",
  "bulk_update_ad_status",
  "bulk_update_keyword_status",
  "create_ad",
  "create_experiment", // the experiment request only: its arms need the experiment's real resource name
  "create_negative_keyword_list",
  "link_negative_keyword_list",
  "remove_keywords",
  "remove_negative_keywords",
  "update_ad_content",
  "update_ad_group_settings",
  "update_campaign",
  "update_campaign_dates",
  "update_keyword",
  "upload_call_conversions",
  "upload_conversion_adjustments",
];

describe("Google checks every Google Ads change when it is proposed", () => {
  it("every Google Ads write tool is built with stateWrite or checks its request by hand", () => {
    const writes = googleTools.filter((t) => t.kind === "write");
    const unchecked = writes.filter((t) => !STATE_WRITES.has(t) && !HAND_CHECKED.includes(t.name)).map((t) => t.name);
    expect(unchecked, "add checkWithGoogle to these tools' plan (and a test), then list them in HAND_CHECKED").toEqual([]);
    expect(HAND_CHECKED.filter((n) => !writes.some((t) => t.name === n)), "stale names in HAND_CHECKED").toEqual([]);
  });

  it("knows which mutating RPCs have validate_only (Google Ads v26 reference)", () => {
    const C = "customers/1234567890";
    for (const p of [`${C}:createCustomerClient`, `${C}/customerClientLinks:mutate`, `${C}/productLinks:remove`, `${C}/experiments/9:scheduleExperiment`, `${C}/experiments/9:endExperiment`, `${C}/experiments/9:promoteExperiment`]) expect(canValidateRpc(p), p).toBe(true);
    for (const p of [`${C}/customerUserAccesses:mutate`, `${C}/customerUserAccessInvitations:mutate`, `${C}/productLinks:create`, `${C}/productLinkInvitations:update`, `${C}/recommendations:apply`, `${C}/recommendations:dismiss`]) expect(canValidateRpc(p), p).toBe(false);
  });

  it("a validate-only RPC or upload adds validateOnly to the body, is retried like a read and never counts as a sent change", async () => {
    const seen: { path: string; body: any }[] = [];
    const http = new GoogleAdsHttp({
      apiVersion: "v99",
      sleep: async () => {},
      fetch: schemaChecked(async (url, init) => {
        seen.push({ path: url.replace(/^https:\/\/googleads\.googleapis\.com\/v\d+\//, ""), body: JSON.parse(String(init?.body ?? "{}")) });
        return new Response("{}", { status: 200 });
      }),
    });
    const c = new GoogleAdsClient({ http, customerId: "1234567890", loginCustomerId: null, getAccessToken: async () => "tok" });
    await c.sendRpc("customers/{customer}/experiments/9:endExperiment", {}, { validateOnly: true });
    await c.upload("uploadCallConversions", { conversions: [], partialFailure: true }, { validateOnly: true });
    expect(seen).toEqual([
      { path: "customers/1234567890/experiments/9:endExperiment", body: { validateOnly: true } },
      { path: "customers/1234567890:uploadCallConversions", body: { conversions: [], partialFailure: true, validateOnly: true } },
    ]);
    expect(c.mutationsSent).toBe(0);
    // Services without validate_only are refused rather than sent for real.
    await expect(c.sendRpc("customers/{customer}/recommendations:apply", { operations: [] }, { validateOnly: true })).rejects.toMatchObject({ code: "internal" });
    expect(seen).toHaveLength(2);
  });
});
