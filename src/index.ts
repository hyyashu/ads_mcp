import { ApiTokenAuthenticator } from "./auth/api-token";
import { CompositeAuthenticator } from "./auth/oauth-server";
import { loadConfig } from "./config";
import { JobQueue } from "./jobs/queue";
import { registerSystemJobs } from "./jobs/system";
import { createHttpServer } from "./mcp/http";
import { createVerifier } from "./mcp/pipeline";
import { logger } from "./obs/logger";
import { initTelemetry, telemetry } from "./obs/telemetry";
import { buildRuntime } from "./runtime";
import { WebRoutes } from "./web/routes";

function main() {
  const config = loadConfig();
  initTelemetry({ apiKey: config.posthog?.apiKey, host: config.posthog?.host, environment: process.env.NODE_ENV ?? "development", release: process.env.RELEASE ?? process.env.SOURCE_COMMIT });
  const { db, approvals, oauth, platform, deps, limiter } = buildRuntime(config);

  const web = new WebRoutes({
    db,
    config,
    oauth,
    platform,
    approvals,
    pipeline: deps,
    limiters: { login: limiter("login", 5, 0.05), loginAccount: limiter("login-account", 20, 20 / 3600), register: limiter("register", 20, 0.01), token: limiter("token", 60, 1) },
  });

  const server = createHttpServer(deps, new CompositeAuthenticator(oauth, new ApiTokenAuthenticator(db)), { config }, web);
  server.listen(config.port, () => logger.info("startup.listening", { resource: config.resource, issuer: config.issuer }));
  // Background work runs as Postgres jobs (M6): one instance runs each recurring job at a time, and work survives restarts.
  // Set JOBS_ENABLED=false on instances that should only serve requests.
  const worker = process.env.JOBS_ENABLED !== "false" ? registerSystemJobs(new JobQueue(db), { db, approvals, verifier: createVerifier(deps) }).start() : null;
  // On shutdown: stop the job worker, then send the telemetry still queued.
  const stop = () => void Promise.allSettled([worker?.stop()]).then(() => telemetry.shutdown()).finally(() => process.exit(0));
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
}

main();
