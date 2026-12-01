import { randomUUID } from "node:crypto";
import { type IncomingMessage, type Server, type ServerResponse, createServer } from "node:http";
import { logger } from "../obs/logger";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import type { AuthContext, Authenticator } from "../auth/context";
import type { AppConfig } from "../config";
import type { WebRoutes } from "../web/routes";
import { ToolError } from "./errors";
import type { PipelineDeps } from "./pipeline";
import { createMcpServer } from "./server";
import { getRequestListener } from "@hono/node-server";
import { createApp } from "../web/app";

export interface HttpOptions {
  config: Pick<AppConfig, "issuer" | "allowedOrigins">;
  maxBodyBytes?: number;
}

const json = (res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store", ...headers });
  res.end(JSON.stringify(body));
};

/** Reads a request body as text, refusing anything larger than `max` bytes. Shared by the MCP endpoint and the web routes. */
export async function readText(req: IncomingMessage, max: number): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > max) throw new ToolError("invalid_argument", "Request body too large.");
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function readBody(req: IncomingMessage, max: number): Promise<unknown> {
  const text = await readText(req, max);
  return text ? JSON.parse(text) : undefined;
}

/**
 * HTTP surface:
 *  - /mcp: the MCP resource server (Streamable HTTP, stateless). Requires an OAuth access token or API token.
 *  - /api: JSON for the dashboard (src/web/api.ts). Browser session cookie only; writes also need a same-origin JSON request.
 *  - OAuth discovery/registration/token/revoke for MCP clients, the sign-in form post, the platform connect callback and
 *    Meta's data deletion callback are handled by WebRoutes. Every page (including the OAuth consent page) is the web app's
 *    (apps/web), which uses /api.
 * Approvals are never reachable with a bearer token: only a human browser session (with CSRF protection) can decide.
 */
export function createHttpServer(deps: PipelineDeps, authn: Authenticator, opts: HttpOptions, web: WebRoutes): Server {
  const maxBody = opts.maxBodyBytes ?? 1_000_000;
  // One MCP handler for the process (SDK v2). It serves 2026-07-28 clients (per-request envelope, no handshake) and
  // 2025-era clients (stateless fallback) from the same per-request server factory. The caller has already been
  // authenticated below; who they are reaches the factory through authInfo.extra, never through request headers.
  const mcp = toNodeHandler(
    createMcpHandler(
      (ctx) => {
        const who = ctx.authInfo?.extra as { auth: AuthContext; requestId: string } | undefined;
        if (!who) throw new Error("unauthenticated request reached the MCP handler");
        return createMcpServer(deps, who.auth, who.requestId);
      },
      { responseMode: "json", maxRequestBodySize: maxBody, onerror: (error) => logger.warn("mcp.handler_error", { error }) },
    ),
    { maxRequestBodySize: maxBody, onerror: (error) => logger.error("mcp.adapter_error", { error }) },
  );
  const challenge = (scope = "ads:read ads:write") => `Bearer realm="ads-mcp", resource_metadata="${opts.config.issuer}/.well-known/oauth-protected-resource", scope="${scope}"`;

  /** The MCP endpoint on Node's raw request/response (the MCP SDK's Node adapter needs them). Unchanged behaviour. */
  async function handleMcp(req: IncomingMessage, res: ServerResponse, requestId: string): Promise<void> {
    try {
      const origin = req.headers.origin;
      if (origin && !opts.config.allowedOrigins.includes(origin)) return json(res, 403, { error: "origin not allowed" });
      const cors: Record<string, string> = origin
        ? { "access-control-allow-origin": origin, vary: "Origin", "access-control-allow-headers": "authorization, content-type, mcp-protocol-version, accept", "access-control-allow-methods": "POST, OPTIONS", "access-control-expose-headers": "www-authenticate" }
        : {};
      if (req.method === "OPTIONS") {
        res.writeHead(204, cors);
        return void res.end();
      }

      const auth = await authn.authenticate(req.headers);
      if (!auth) return json(res, 401, { error: "unauthorized" }, { "www-authenticate": challenge(), ...cors });

      if (req.method !== "POST") {
        return json(res, 405, { jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed. This server is stateless: use POST." }, id: null }, { allow: "POST", ...cors });
      }
      for (const [k, v] of Object.entries(cors)) res.setHeader(k, v);
      const body = await readBody(req, maxBody);
      const authInfo = { token: "", clientId: auth.tokenId ?? "", scopes: auth.scopes, extra: { auth, requestId } };
      return await mcp(Object.assign(req, { auth: authInfo }), res, body);
    } catch (e) {
      if (e instanceof ToolError) return json(res, 400, { error: e.message });
      if (e instanceof SyntaxError) return json(res, 400, { error: "invalid JSON" });
      logger.error("http.unhandled", { requestId, error: e });
      if (!res.headersSent) json(res, 500, { error: "internal error" });
    }
  }

  // Hono routes everything: /healthz, /mcp (above), the dashboard's JSON /api, and every other path to the existing
  // WebRoutes (OAuth for MCP clients, sign-in, connect callbacks and the server-rendered pages).
  const app = createApp({ web, mcp: handleMcp, maxBodyBytes: maxBody });
  // Node's own Request/Response stay global (the MCP SDK uses them), and request bodies are left for the handlers that read
  // the raw stream (WebRoutes, the MCP adapter).
  return createServer(getRequestListener(app.fetch, { overrideGlobalObjects: false, autoCleanupIncoming: false }));
}
