import type { z } from "zod";
import { ToolError } from "../../../mcp/errors";
import type { WriteTool } from "../../../mcp/tool";
import type { Change } from "../../../policy/change-set";
import { canonicalJson } from "../../../security/canonical";
import { canValidateRpc, type GoogleAdsClient, type Row } from "../client";
import type { GoogleServices } from "../services";
import { googleWrite } from "./common";
import { type ImageFieldType, prepareImage } from "../media";

/**
 * The shape every state-based Google write follows (M7):
 *   plan     read the live state, compute operations and a change set (read-only)
 *   execute  read again; refuse if it differs from the approved snapshot; send ONE atomic GoogleAdsService.Mutate;
 *            read again and confirm the change landed, otherwise unknown_outcome
 *   verify   read the live state and decide applied / not_applied / indeterminate (crash recovery)
 * `read` must return plain JSON in a stable order: it is the snapshot that drift detection compares.
 */
export interface StateWriteDef<I extends z.ZodObject, O extends z.ZodType, S> {
  name: string;
  title: string;
  risk: "write" | "high_impact" | "destructive";
  description: string;
  input: I;
  output: O;
  timeoutMs?: number;
  /** `svc` gives access to the image fetcher for tools that upload images (see withImages). */
  read(a: z.infer<I>, ads: GoogleAdsClient, svc: GoogleServices): Promise<S>;
  /** Throw invalid_argument when nothing would change. `ops` are GoogleAdsService MutateOperations. */
  /**
   * `ops` are GoogleAdsService MutateOperations, sent in one atomic request. Alternatives, each sent once:
   * `mutate` for one resource service's own Mutate (e.g. campaigns:mutate), `rpc` for services outside Mutate.
   */
  build(a: z.infer<I>, s: S, ads: GoogleAdsClient): { summary: string; changes: Change[]; ops: Row[]; mutate?: { service: string; operations: Row[] }; rpc?: { path: string; body: Row } };
  /** True when the live state `after` shows the whole change applied (given the approved state `before`). */
  landed(a: z.infer<I>, before: S, after: S): boolean;
  result(a: z.infer<I>, after: S, responses: Row[], before: S): z.infer<O>;
}

/** Tools built with stateWrite: their plan always asks Google to check the request (see checkWithGoogle). */
export const STATE_WRITES = new WeakSet<object>();

export function stateWrite<I extends z.ZodObject, O extends z.ZodType, S>(d: StateWriteDef<I, O, S>): WriteTool<I, O, GoogleServices> {
  const tool = googleWrite({
    name: d.name,
    title: d.title,
    risk: d.risk,
    description: d.description,
    input: d.input,
    output: d.output,
    ...(d.timeoutMs ? { timeoutMs: d.timeoutMs } : {}),
    plan: async (a, ctx) => {
      const s = await d.read(a, ctx.services.ads, ctx.services);
      const b = d.build(a, s, ctx.services.ads);
      if (!b.ops.length && !b.rpc && !b.mutate?.operations.length) throw new ToolError("invalid_argument", "Nothing would change.");
      await checkWithGoogle(ctx.services.ads, b);
      return { summary: b.summary, snapshot: s, changes: b.changes };
    },
    verify: async (a, ctx, run) => {
      const now = await d.read(a, ctx.services.ads, ctx.services);
      if (d.landed(a, run.snapshot as S, now)) return { outcome: "applied" };
      return canonicalJson(now) === canonicalJson(run.snapshot) ? { outcome: "not_applied" } : { outcome: "indeterminate", detail: "the state changed, but not to the requested result" };
    },
    execute: async (a, ctx, run) => {
      const ads = ctx.services.ads;
      const s = await d.read(a, ads, ctx.services);
      if (canonicalJson(s) !== canonicalJson(run.snapshot)) throw new ToolError("conflict", "The account changed since this was requested. Nothing was applied; request the change again.");
      const { ops, rpc, mutate } = d.build(a, s, ads);
      const res = rpc
        ? { mutateOperationResponses: [await ads.sendRpc(rpc.path, rpc.body)] }
        : mutate
          ? { mutateOperationResponses: (await ads.mutate(mutate.service, mutate.operations)).results }
          : await ads.mutateBatch(ops); // one atomic request: all operations or none
      const after = await d.read(a, ads, ctx.services);
      if (!d.landed(a, s, after)) throw new ToolError("unknown_outcome", "Google accepted the request but the account does not read back as requested.");
      return d.result(a, after, res.mutateOperationResponses ?? [], s);
    },
  });
  STATE_WRITES.add(tool);
  return tool;
}

/** Error codes that mean Google itself refused the request (as opposed to quota, credentials or an outage). */
const REFUSALS = new Set(["invalid_argument", "not_found", "platform_permission_denied"]);

/**
 * Sends the exact request a change will make with validate_only, so Google checks it (field values, policy, whether the
 * resource can be changed at all) and changes nothing. Runs when a change is proposed, so a request Google would refuse
 * is reported to the AI straight away instead of waiting in the approval queue and failing after a person approves it.
 * RPCs without validate_only (see canValidateRpc) are not checked.
 */
export async function checkWithGoogle(ads: GoogleAdsClient, req: { ops?: Row[]; mutate?: { service: string; operations: Row[] }; rpc?: { path: string; body: Row }; upload?: { method: "uploadCallConversions" | "uploadConversionAdjustments"; body: Row } }): Promise<void> {
  try {
    if (req.rpc) {
      if (canValidateRpc(req.rpc.path)) await ads.sendRpc(req.rpc.path, req.rpc.body, { validateOnly: true });
    } else if (req.upload) await ads.upload(req.upload.method, req.upload.body, { validateOnly: true });
    else if (req.mutate?.operations.length) await ads.mutate(req.mutate.service, req.mutate.operations, { validateOnly: true });
    else if (req.ops?.length) await ads.mutateBatch(req.ops, { validateOnly: true });
  } catch (e) {
    if (e instanceof ToolError && REFUSALS.has(e.code)) {
      throw new ToolError(e.code, `Google refused this change when checking it, so it was not queued for approval: ${e.message}`, e.opts);
    }
    throw e;
  }
}

/** customers/{id}/{collection}/{id} */
export const rn = (ads: GoogleAdsClient, collection: string, id: string) => `customers/${ads.customerId}/${collection}/${id}`;
/** Temporary resource name for an object created in the same batch (negative ids are batch-local). */
export const temp = (ads: GoogleAdsClient, collection: string, n: number) => `customers/${ads.customerId}/${collection}/-${n}`;

/**
 * Downloads and checks images for a write. Returns their SHA-256 hashes, which belong in the state returned by `read`
 * (so the approved snapshot pins the exact bytes; a changed image is refused as drift at execution), and attaches the
 * base64 data to `state` as a non-enumerable property that is never stored or compared.
 */
export async function withImages<S extends object>(state: S, svc: GoogleServices, images: { url: string; field: ImageFieldType }[]): Promise<S & { image_sha256: Record<string, string> }> {
  const hashes: Record<string, string> = {};
  const data = new Map<string, { data: string; mime: string }>();
  for (const im of images) {
    const p = await prepareImage(svc.fetchImage, im.url, im.field);
    hashes[im.url] = p.info.sha256;
    data.set(im.url, { data: p.data, mime: p.info.mime });
  }
  const out = Object.assign(state, { image_sha256: hashes });
  Object.defineProperty(out, "__imageData", { value: data, enumerable: false });
  return out;
}
/** The downloaded image for a URL (after withImages). */
export function imageData(state: object, url: string): { data: string; mime: string } {
  const d = (state as { __imageData?: Map<string, { data: string; mime: string }> }).__imageData?.get(url);
  if (!d) throw new ToolError("internal", "image data missing");
  return d;
}

export { withHidden } from "../../core/hidden";
