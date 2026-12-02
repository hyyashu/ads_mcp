import { McpServer, ProtocolError, ProtocolErrorCode } from "@modelcontextprotocol/server";
import type { AuthContext } from "../auth/context";
import { recordExecution } from "../obs/executions";
import { logger } from "../obs/logger";
import { telemetry } from "../obs/telemetry";
import { recordUsage } from "../security/audit";
import { catalogInstructions, tenantCapabilities, visibleTools } from "./catalog";
import { type PipelineDeps, runTool } from "./pipeline";
import { type AnyTool, riskOf } from "./tool";

export const SERVER_INFO = { name: "ads-mcp", version: "0.1.0" } as const;

/**
 * One McpServer per request (stateless): the caller's identity is bound into every tool callback, and only the tools this
 * caller can use are registered (see catalog.ts). The server sends no tools/list_changed notifications (it keeps no
 * sessions); a client sees newly connected platforms when it lists tools again.
 */
export async function createMcpServer(deps: PipelineDeps, auth: AuthContext, requestId?: string): Promise<McpServer> {
  const caps = await tenantCapabilities(deps.db, auth.tenantId);
  const server = new McpServer(SERVER_INFO, { instructions: catalogInstructions(caps, auth) });
  const visible = visibleTools(deps.registry.list(), auth, caps);
  const visibleByName = new Map<string, AnyTool>(visible.map((t) => [t.name, t]));

  for (const tool of visible) {
    const risk = riskOf(tool);
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        // No outputSchema: with every tool's result envelope listed, tools/list for a fully connected workspace was
        // ~1.1 MB (83% output schemas) and ChatGPT failed "action discovery". Results are still validated by the
        // pipeline and returned as structuredContent; the schemas only cost clients context.
        annotations: {
          readOnlyHint: tool.hints?.readOnly ?? tool.kind === "read",
          destructiveHint: risk === "destructive",
          idempotentHint: tool.hints?.idempotent ?? tool.kind === "read",
          openWorldHint: tool.hints?.openWorld ?? true,
        },
      },
      async (args: Record<string, unknown>, ctx) => {
        const env = await runTool(deps, tool, args, auth, ctx.mcpReq.signal, requestId);
        return { content: [{ type: "text" as const, text: JSON.stringify(env) }], structuredContent: env as unknown as Record<string, unknown>, isError: !env.ok };
      },
    );
  }

  // Ensure tools capability exists even when a caller has 0 visible tools, and route every tools/call through runTool()
  // (so schema-invalid arguments produce structured errorEnvelopes and execution records) while recording unknown/hidden
  // tool invocations before returning the standard MCP InvalidParams error.
  if (!visible.length) {
    server.server.registerCapabilities({ tools: { listChanged: true } });
    server.server.setRequestHandler("tools/list", () => ({ tools: [] }));
  }
  server.server.setRequestHandler("tools/call", async (request, ctx) => {
    const rawName = request.params.name;
    const tool = visibleByName.get(rawName);
    if (!tool) {
      const name = rawName.slice(0, 128);
      const registered = deps.registry.get(rawName);
      const errorCode = !registered ? "invalid_tool" : !auth.scopes.includes(registered.permissions.scope) || registered.kind === "write" ? "permission_denied" : "not_found";
      const errorMessage = !registered ? `Tool "${name}" not found or not implemented.` : `Tool "${name}" is not available for this token or workspace connection.`;
      await Promise.allSettled([
        recordUsage(deps.db, auth.tenantId, name, true),
        recordExecution(deps.db, {
          tenantId: auth.tenantId,
          userId: auth.userId,
          tool: name,
          platform: registered?.platform ?? "unknown",
          accountId: null,
          requestId: requestId ?? null,
          operation: deps.registry.operationOf(rawName),
          outcome: "error",
          errorCode,
          errorMessage,
          durationMs: 0,
        }),
      ]);
      logger.warn("tool.invalid_or_unavailable", { requestId, tool: name, code: errorCode });
      telemetry.event("tool_failed", { userId: auth.userId, workspaceId: auth.tenantId, properties: { tool: name, platform: registered?.platform ?? "unknown", error_code: errorCode, invalid: true, error_message: errorMessage, request_id: requestId ?? null, duration_ms: 0 } });
      throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Tool ${rawName} not found`);
    }
    const env = await runTool(deps, tool, request.params.arguments, auth, ctx.mcpReq.signal, requestId);
    return { content: [{ type: "text" as const, text: JSON.stringify(env) }], structuredContent: env as unknown as Record<string, unknown>, isError: !env.ok };
  });

  return server;
}
