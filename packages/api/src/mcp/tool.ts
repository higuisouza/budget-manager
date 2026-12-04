import { MCP_READ_SCOPE, MCP_WRITE_SCOPE } from "@budget-manager/auth/mcp-scopes";
import { translate, type Locale } from "@budget-manager/i18n";
import {
  CLIENT_CAPABILITIES_META_KEY,
  acceptedContent,
  inputRequired,
  inputResponse,
  requireScopes,
  type CallToolResult,
  type InputRequiredResult,
  type McpServer,
  type RequestStateCodec,
  type ServerContext,
  type StandardSchemaWithJSON,
} from "@modelcontextprotocol/server";
import { TRPCError } from "@trpc/server";
import { createHash } from "node:crypto";
import { z, ZodError } from "zod";
import { createCallerFactory } from "../index";
import { appRouter } from "../routers/index";

export const createCaller = createCallerFactory(appRouter);

export type Caller = ReturnType<typeof createCaller>;

export type ToolEnv = {
  caller: Caller;
  locale: Locale;
  clientName: string;
  scopes: ReadonlySet<string>;
  confirmations: RequestStateCodec<ConfirmationState>;
};

export type ConfirmationState = { tool: string; digest: string };

type ToolAccess = "read" | "write" | "delete";

type ToolSpec<S extends z.ZodType> = {
  name: string;
  title: string;
  description: string;
  access: ToolAccess;
  input: S;
  run: (env: ToolEnv, input: z.output<S>) => Promise<unknown>;
  confirm?: (env: ToolEnv, input: z.output<S>) => Promise<string>;
};

export type KivoTool = {
  name: string;
  access: ToolAccess;
  register: (server: McpServer, env: ToolEnv) => void;
};

const CONFIRM_KEY = "confirm";

function jsonResult(value: unknown): CallToolResult {
  const data: unknown = JSON.parse(JSON.stringify(value ?? null));

  return {
    content: [{ type: "text", text: JSON.stringify(data) }],
    structuredContent: data,
  };
}

function errorResult(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

function messageForError(error: unknown, locale: Locale) {
  if (error instanceof TRPCError) {
    if (error.cause instanceof ZodError) {
      return JSON.stringify(z.flattenError(error.cause));
    }

    if (error.code !== "INTERNAL_SERVER_ERROR") {
      return error.message;
    }
  }

  if (error instanceof ZodError) {
    return JSON.stringify(z.flattenError(error));
  }

  console.error("[mcp] tool failed", error);

  return translate(locale, "error.client.generic");
}

function digestOf(tool: string, input: unknown) {
  return createHash("sha256")
    .update(`${tool}\0${JSON.stringify(input)}`)
    .digest("base64url");
}

const ClientCapabilitiesSchema = z.looseObject({
  elicitation: z.unknown().optional(),
});

function supportsElicitation(ctx: ServerContext) {
  const envelope: Record<string, unknown> = ctx.mcpReq.envelope ?? {};
  const parsed = ClientCapabilitiesSchema.safeParse(
    envelope[CLIENT_CAPABILITIES_META_KEY],
  );

  return parsed.success && parsed.data.elicitation !== undefined;
}

const ConfirmationSchema = z.object({ confirm: z.boolean() });

async function confirmDelete<S extends z.ZodType>(
  spec: ToolSpec<S>,
  env: ToolEnv,
  input: z.output<S>,
  ctx: ServerContext,
): Promise<CallToolResult | InputRequiredResult | "confirmed"> {
  const digest = digestOf(spec.name, input);
  const state = ctx.mcpReq.requestState<ConfirmationState>();
  const answered =
    state !== undefined && state.tool === spec.name && state.digest === digest;

  if (answered) {
    const accepted = acceptedContent(
      ctx.mcpReq.inputResponses,
      CONFIRM_KEY,
      ConfirmationSchema,
    );

    if (accepted?.confirm === true) {
      return "confirmed";
    }

    if (inputResponse(ctx.mcpReq.inputResponses, CONFIRM_KEY).kind !== "missing") {
      return { content: [{ type: "text", text: translate(env.locale, "mcp.result.cancelled") }] };
    }
  }

  if (!supportsElicitation(ctx)) {
    return errorResult(translate(env.locale, "mcp.result.confirmationUnsupported"));
  }

  const message = spec.confirm
    ? await spec.confirm(env, input)
    : translate(env.locale, "mcp.result.cancelled");

  return inputRequired({
    requestState: await env.confirmations.mint({ tool: spec.name, digest }, ctx),
    inputRequests: {
      [CONFIRM_KEY]: inputRequired.elicit({
        message,
        requestedSchema: {
          type: "object",
          properties: {
            confirm: {
              type: "boolean",
              title: translate(env.locale, "mcp.confirm.field"),
              default: false,
            },
          },
          required: ["confirm"],
        },
      }),
    },
  });
}

const WRITE_CHALLENGE = requireScopes(MCP_READ_SCOPE, MCP_WRITE_SCOPE);

export function defineTool<S extends z.ZodType>(spec: ToolSpec<S>): KivoTool {
  return {
    name: spec.name,
    access: spec.access,
    register(server, env) {
      const writes = spec.access !== "read";
      const inputSchema: StandardSchemaWithJSON = spec.input;

      server.registerTool(
        spec.name,
        {
          title: spec.title,
          description: spec.description,
          inputSchema,
          annotations: {
            title: spec.title,
            readOnlyHint: !writes,
            destructiveHint: spec.access === "delete",
            idempotentHint: spec.access === "read",
            openWorldHint: false,
          },
          ...(writes && { scopeChallenge: WRITE_CHALLENGE }),
        },
        async (args, ctx) => {
          if (writes && !env.scopes.has(MCP_WRITE_SCOPE)) {
            return errorResult(translate(env.locale, "mcp.result.writeScopeRequired"));
          }

          try {
            const input = spec.input.parse(args);

            if (spec.access === "delete") {
              const outcome = await confirmDelete(spec, env, input, ctx);

              if (outcome !== "confirmed") {
                return outcome;
              }
            }

            return jsonResult(await spec.run(env, input));
          } catch (error) {
            return errorResult(messageForError(error, env.locale));
          }
        },
      );
    },
  };
}
