import { PostHog } from "posthog-node";
import { logger, scrub } from "./logger";

/**
 * Operator telemetry: failures and problem reports sent to PostHog, so we see errors across every workspace and can alert
 * on them. Only what is needed to debug: tool and platform names, error codes, redacted and bounded error messages,
 * internal ids and timings. Never tool arguments, results, report data or ad content (problem reports are the exception:
 * the user approved their text being sent to us). Off unless POSTHOG_API_KEY is set; sending never fails or slows a call.
 */
export interface Telemetry {
  event(name: string, o: { userId?: string | null; workspaceId?: string | null; properties: Record<string, unknown> }): void;
  exception(error: unknown, o: { userId?: string | null; workspaceId?: string | null; properties?: Record<string, unknown> }): void;
  shutdown(): Promise<void>;
}

const noop: Telemetry = { event() {}, exception() {}, shutdown: async () => {} };
let current: Telemetry = noop;

/** Longest error or report text sent: enough to debug, bounded so a runaway message cannot flood the project. */
export const MAX_TEXT = 2000;
const bound = (props: Record<string, unknown>) => {
  const out = scrub(props) as Record<string, unknown>;
  for (const [k, v] of Object.entries(out)) if (typeof v === "string" && v.length > MAX_TEXT) out[k] = `${v.slice(0, MAX_TEXT)}…`;
  return out;
};

class PostHogTelemetry implements Telemetry {
  constructor(
    private client: PostHog,
    private base: Record<string, unknown>,
  ) {}
  private ids(o: { userId?: string | null; workspaceId?: string | null }) {
    return {
      // Our own opaque user id; never an email. Without one, PostHog generates a personless id.
      ...(o.userId ? { distinctId: o.userId } : {}),
      ...(o.workspaceId ? { groups: { workspace: o.workspaceId } } : {}),
    };
  }
  event(name: string, o: { userId?: string | null; workspaceId?: string | null; properties: Record<string, unknown> }) {
    this.client.capture({ event: name, ...this.ids(o), properties: { ...this.base, ...bound(o.properties), ...(o.workspaceId ? { workspace_id: o.workspaceId } : {}) }, options: { process_person_profile: false } });
  }
  exception(error: unknown, o: { userId?: string | null; workspaceId?: string | null; properties?: Record<string, unknown> }) {
    this.client.captureException(error, { ...(o.userId ? { distinctId: o.userId } : {}), properties: { ...this.base, ...bound(o.properties ?? {}), ...(o.workspaceId ? { workspace_id: o.workspaceId } : {}) }, options: { process_person_profile: false } });
  }
  async shutdown() {
    await this.client.shutdown(5_000);
  }
}

/** Starts telemetry once at boot. Without an API key it stays off and says so outside production. */
export function initTelemetry(o: { apiKey?: string; host?: string; environment: string; release?: string }): Telemetry {
  if (o.apiKey && !o.apiKey.startsWith("phc_")) {
    // Only a project token (phc_) may capture. A personal API key (phx_) in the same variable, as some developer tools set
    // it, must never be used: warn and stay off.
    logger.warn("telemetry.disabled", { message: "POSTHOG_API_KEY is not a PostHog project token (phc_...): telemetry is off" });
    current = noop;
    return current;
  }
  if (!o.apiKey) {
    if (o.environment !== "production") logger.warn("telemetry.disabled", { message: "POSTHOG_API_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_API_KEY is configured" });
    else logger.info("telemetry.disabled", { message: "POSTHOG_API_KEY is not set: failures are not sent to PostHog" });
    current = noop;
    return current;
  }
  const client = new PostHog(o.apiKey, { host: o.host ?? "https://us.i.posthog.com", enableExceptionAutocapture: true, disableGeoip: true });
  client.on("error", (err: unknown) => logger.warn("telemetry.send_failed", { error: err }));
  current = new PostHogTelemetry(client, { service: "jackofads-server", environment: o.environment, ...(o.release ? { release: o.release } : {}) });
  logger.info("telemetry.enabled", { host: o.host ?? "https://us.i.posthog.com" });
  return current;
}

/** Test seam: replaces the sink and returns a function that restores the previous one. */
export function setTelemetry(t: Telemetry) {
  const prev = current;
  current = t;
  return () => {
    current = prev;
  };
}

/** Safe to call anywhere: a telemetry failure is logged, never thrown. */
export const telemetry = {
  event(name: string, o: { userId?: string | null; workspaceId?: string | null; properties: Record<string, unknown> }) {
    try {
      current.event(name, o);
    } catch (e) {
      logger.warn("telemetry.failed", { event: name, error: e });
    }
  },
  exception(error: unknown, o: { userId?: string | null; workspaceId?: string | null; properties?: Record<string, unknown> } = {}) {
    try {
      current.exception(error, o);
    } catch (e) {
      logger.warn("telemetry.failed", { event: "$exception", error: e });
    }
  },
  async shutdown() {
    try {
      await current.shutdown();
    } catch (e) {
      logger.warn("telemetry.failed", { event: "shutdown", error: e });
    }
  },
};
