import { auth } from "@budget-manager/auth";
import {
  MCP_READ_SCOPE,
  MCP_SCOPES,
} from "@budget-manager/auth/mcp-scopes";
import { env } from "@budget-manager/env/server";
import { translate } from "@budget-manager/i18n";
import { requireMcpAuth } from "@better-auth/mcp";
import {
  bearerAuthChallengeResponse,
  createMcpHandler,
  createRequestStateCodec,
  getOAuthProtectedResourceMetadataUrl,
  McpServer,
  OAuthError,
  OAuthErrorCode,
  type AuthInfo,
} from "@modelcontextprotocol/server";
import { z } from "zod";
import { mcpAccessRepository } from "../containers";
import { createTokenContext } from "../context";
import { createCaller, type ConfirmationState, type ToolEnv } from "./tool";
import { KIVO_INSTRUCTIONS, KIVO_TOOLS } from "./tools";

const SERVER_INFO = { name: "kivo", title: "Kivo", version: "1.0.0" };

const resourceMetadataUrl = getOAuthProtectedResourceMetadataUrl(
  new URL(env.MCP_RESOURCE_URL),
);

const TokenClaimsSchema = z.object({
  sub: z.uuid(),
  azp: z.string().min(1),
  scope: z.string().default(""),
  exp: z.number(),
});

class KivoGrant {
  constructor(readonly toolEnv: Omit<ToolEnv, "confirmations">) {}
}

function grantOf(authInfo: AuthInfo | undefined) {
  const grant = authInfo?.extra?.grant;

  return grant instanceof KivoGrant ? grant : null;
}

const confirmations = createRequestStateCodec<ConfirmationState>({
  key: env.BETTER_AUTH_SECRET,
  ttlSeconds: 600,
  bind: (ctx) => {
    const authInfo = ctx.http?.authInfo;

    const userId = authInfo?.extra?.userId;

    return `${authInfo?.clientId ?? ""}\0${typeof userId === "string" ? userId : ""}`;
  },
});

const mcpHandler = createMcpHandler(
  ({ authInfo }) => {
    const server = new McpServer(SERVER_INFO, {
      instructions: KIVO_INSTRUCTIONS,
      requestState: { verify: (state, ctx) => confirmations.verify(state, ctx) },
    });
    const grant = grantOf(authInfo);

    if (grant) {
      const toolEnv: ToolEnv = { ...grant.toolEnv, confirmations };

      for (const tool of KIVO_TOOLS) {
        tool.register(server, toolEnv);
      }
    }

    return server;
  },
  {
    legacy: "reject",
    onerror: (error) => {
      console.error("[mcp]", error);
    },
  },
);

function invalidToken(description: string) {
  return bearerAuthChallengeResponse(
    new OAuthError(OAuthErrorCode.InvalidToken, description),
    { resourceMetadataUrl },
  );
}

export const handleMcpRequest = requireMcpAuth(
  auth,
  async (request, accessTokenClaims) => {
    const claims = TokenClaimsSchema.safeParse(accessTokenClaims);

    if (!claims.success) {
      return invalidToken("Token has no user");
    }

    const { sub: userId, azp: clientId, scope, exp } = claims.data;
    const [user, grant] = await Promise.all([
      mcpAccessRepository.findUser(userId),
      mcpAccessRepository.findGrant({ userId, clientId }),
    ]);

    if (!user || !grant || grant.clientDisabled) {
      return invalidToken("Access was revoked");
    }

    const context = createTokenContext({
      user,
      grantId: grant.consentId,
      expiresAt: new Date(exp * 1000),
    });
    const scopes = scope.split(" ").filter(Boolean);
    const kivoGrant = new KivoGrant({
      caller: createCaller(context),
      locale: context.locale,
      clientName: grant.clientName ?? translate(context.locale, "mcp.unknownClient"),
      scopes: new Set(scopes),
    });

    return mcpHandler.fetch(request, {
      authInfo: {
        token: "",
        clientId,
        scopes,
        expiresAt: exp,
        resource: new URL(env.MCP_RESOURCE_URL),
        resourceMetadataUrl,
        extra: { userId, grant: kivoGrant },
      },
    });
  },
  {
    resource: env.MCP_RESOURCE_URL,
    requiredScopes: [MCP_READ_SCOPE],
    challengeScopes: MCP_SCOPES,
  },
);
