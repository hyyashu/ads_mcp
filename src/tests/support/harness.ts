import type { FetchLike, GoogleTokenProvider } from "../../auth/token-providers";
import type { Db } from "../../db";
import { loadInventory } from "../../inventory";
import { createExecutor, runTool, type PipelineDeps } from "../../mcp/pipeline";
import { ToolRegistry } from "../../mcp/registry";
import { googleTools } from "../../platforms/google";
import { GoogleAdsHttp } from "../../platforms/google/http";
import { createServicesFactory } from "../../platforms/services";
import { ApprovalService } from "../../security/approvals";
import { RateLimiter } from "../../security/rate-limit";
import { addUser, seedAccount, seedTenant, testDb } from "./helpers";
import { schemaChecked } from "./schema-guard";

/**
 * Everything a Google tool test needs except the fake API itself: a fresh database, one tenant with an owner and a second
 * approver, one connected Google account, the real tool registry and approval service, and `run` / `approveAs` helpers.
 * Each test file supplies only `fetch`, its stand-in for googleads.googleapis.com.
 */
/** A request sent with validate_only, recorded by the harness. */
export type Validation = { path: string; body: any };

/**
 * Answers validate_only requests before they reach a test file's fake, so fakes never apply a check as if it were a real
 * change. `validate` may return a Response (e.g. a Google error) to refuse a check; by default every check passes.
 */
export function answerValidation(fetch: FetchLike, seen: Validation[], validate?: (v: Validation) => Response | undefined): FetchLike {
  return async (url, init) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (body?.validateOnly !== true) return fetch(url, init);
    const v = { path: url.replace(/^https:\/\/googleads\.googleapis\.com\/v\d+\//, ""), body };
    seen.push(v);
    return validate?.(v) ?? new Response("{}", { status: 200 });
  };
}

export async function googleHarness(
  label: string,
  fetch: FetchLike,
  o: {
    images?: (url: string) => Promise<Buffer>;
    youtube?: import("../../platforms/google/youtube").YouTubeClient;
    pages?: (url: string) => Promise<string>;
    /** "fake": send validate_only requests to the test's own fake. A function: answer them (see answerValidation). */
    validate?: "fake" | ((v: Validation) => Response | undefined);
  } = {},
) {
  const validations: Validation[] = [];
  const checks: { answer?: (v: Validation) => Response | undefined } = { answer: typeof o.validate === "function" ? o.validate : undefined };
  const toGoogle = o.validate === "fake" ? fetch : answerValidation(fetch, validations, (v) => checks.answer?.(v));
  const db: Db = await testDb();
  const t = await seedTenant(db, label, "owner");
  const tenantId = t.tenant.id;
  const owner = t.user.id;
  const second = (await addUser(db, tenantId, "adm", "admin")).id;
  const accountId = (await seedAccount(db, tenantId, "google_ads")).id;
  const approvals = new ApprovalService(db);
  const http = new GoogleAdsHttp({ apiVersion: "v99", sleep: async () => {}, fetch: schemaChecked(toGoogle) });
  const deps: PipelineDeps = {
    db,
    registry: new ToolRegistry(loadInventory()).registerAll(googleTools),
    approvals,
    tenantLimiter: new RateLimiter(10_000, 10_000),
    accountLimiter: new RateLimiter(10_000, 10_000),
    createServices: createServicesFactory({ db, youtube: o.youtube, fetchPage: o.pages ?? (async () => { throw new Error("no test page fetcher"); }), fetchImage: o.images ?? (async () => { throw new Error("no test image fetcher"); }), google: { tokens: { getAccessToken: async () => "tok" } as unknown as GoogleTokenProvider, http } }),
  };
  return {
    db,
    tenantId,
    owner,
    second,
    accountId,
    approvals,
    deps,
    /** validate_only requests the harness answered, in order. */
    validations,
    /** Sets how validate_only requests are answered from now on (undefined: every check passes). */
    answerChecks: (answer?: (v: Validation) => Response | undefined) => {
      checks.answer = answer;
    },
    /** Calls a tool as the tenant owner with read and write scopes, against the connected account. */
    run: (name: string, args: Record<string, unknown>) =>
      runTool(deps, deps.registry.get(name)!, { account_id: accountId, ...args }, { tenantId, userId: owner, role: "owner", scopes: ["ads:read", "ads:write"] }),
    /** Approves (and executes) a pending request as `userId` (any owner or admin, the requester included). */
    approveAs: (approvalId: string, userId: string) =>
      approvals.decide({ tenantId, approvalId, decider: { userId, role: userId === owner ? "owner" : "admin" }, decision: "approve", execute: createExecutor(deps) }),
  };
}
export type GoogleHarness = Awaited<ReturnType<typeof googleHarness>>;
