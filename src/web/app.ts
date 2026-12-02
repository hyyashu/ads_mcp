import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Hono } from "hono";
import type { HttpBindings } from "@hono/node-server";
import { RESPONSE_ALREADY_SENT } from "@hono/node-server/utils/response";
import { ToolError } from "../mcp/errors";
import { logger } from "../obs/logger";
import { createApi } from "./api";
import type { WebRoutes } from "./routes";
import { telemetry } from "../obs/telemetry";

export type AppEnv = { Bindings: HttpBindings; Variables: { requestId: string } };

export interface AppOptions {
  web: WebRoutes;
  /** The MCP endpoint, on Node's raw request/response. */
  mcp: (req: IncomingMessage, res: ServerResponse, requestId: string) => Promise<void>;
  maxBodyBytes: number;
}

/**
 * The whole HTTP surface as one Hono app:
 *  - GET /healthz
 *  - /mcp: the MCP endpoint (unchanged, on the raw Node request)
 *  - /api/*: JSON for the dashboard
 *  - everything else: WebRoutes (OAuth endpoints for MCP clients, the sign-in form post, the connect callback and Meta's data
 *    deletion callback), on the raw Node request. The server renders no pages: the web app (apps/web) does.
 */
export function createApp(o: AppOptions) {
  const app = new Hono<AppEnv>();

  // Correlation id: accept a well-formed inbound one (from a proxy), otherwise mint one. Returned on every response.
  app.use(async (c, next) => {
    const inbound = c.req.header("x-request-id");
    const requestId = inbound && /^[A-Za-z0-9._-]{8,64}$/.test(inbound) ? inbound : randomUUID();
    c.set("requestId", requestId);
    c.env.outgoing.setHeader("x-request-id", requestId);
    await next();
  });

  app.get("/healthz", (c) => c.json({ ok: true }));

  app.all("/mcp", async (c) => {
    await o.mcp(c.env.incoming, c.env.outgoing, c.get("requestId"));
    return RESPONSE_ALREADY_SENT;
  });

  app.route("/api", createApi(o.web.deps, { maxBodyBytes: Math.min(o.maxBodyBytes, 100_000) }));

  app.all("*", async (c) => {
    const { incoming, outgoing } = c.env;
    try {
      if (await o.web.handle(incoming, outgoing, new URL(incoming.url ?? "/", "http://localhost"))) return RESPONSE_ALREADY_SENT;
    } catch (e) {
      // The same mapping the server had before Hono: a refused request is a 400, never a 500.
      if (outgoing.headersSent) return RESPONSE_ALREADY_SENT;
      if (e instanceof ToolError) return c.json({ error: e.message }, 400, { "cache-control": "no-store" });
      if (e instanceof SyntaxError) return c.json({ error: "invalid JSON" }, 400, { "cache-control": "no-store" });
      throw e;
    }
    return c.json({ error: "not found" }, 404, { "cache-control": "no-store" });
  });

  app.onError((err, c) => {
    logger.error("http.unhandled", { requestId: c.get("requestId"), error: err });
    telemetry.exception(err, { properties: { request_id: c.get("requestId") ?? null, path: c.req.path, method: c.req.method } });
    if (c.env.outgoing.headersSent) return RESPONSE_ALREADY_SENT;
    return c.json({ error: "internal error" }, 500);
  });

  return app;
}
