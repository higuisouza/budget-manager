import { db as sharedDb, type Db } from "@budget-manager/db";
import * as schema from "@budget-manager/db/schema/auth";
import { env } from "@budget-manager/env/server";
import { USER_ADDITIONAL_FIELDS } from "@budget-manager/schemas";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { expo } from "@better-auth/expo";
import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { jwt } from "better-auth/plugins";
import { MCP_SCOPES } from "./mcp-scopes";

import { polarPlugin } from "./polar";

/**
 * The native app has no browser origin: `@better-auth/expo` identifies itself
 * with an `expo-origin` header carrying the app's scheme, which has to be
 * trusted the same way `CORS_ORIGIN` is.
 */
const NATIVE_SCHEME = "kivo://";

/**
 * Expo Go cannot register a custom scheme, so `Linking.createURL` there ignores
 * `kivo` and reports the bundler instead (`exp://127.0.0.1:8081`) — which is the
 * origin the plugin then sends, and an untrusted one is a `403 Invalid origin` on
 * the sign-in request itself. `@better-auth/expo` trusts this scheme on its own,
 * but only when `process.env.NODE_ENV` is literally `"development"`, and nothing
 * in this repo sets it; `packages/env` only *defaults* its own `NODE_ENV` to that
 * value. Trusted here instead so the allowance keys off the validated env rather
 * than a variable the dev scripts would have to remember to export.
 *
 * A deployed server does *not* get it for free: pointing Expo Go at production is
 * a deliberate act, so it is `EXTRA_TRUSTED_ORIGINS` that says so. Widening the
 * list costs little against a browser — `Origin` is a forbidden header name, so no
 * page can claim a scheme of its own — but it should still be a choice on record.
 */
const EXPO_GO_SCHEME = "exp://";

const SESSION_COOKIE_CACHE_SECONDS = 5 * 60;

function trustedOrigins() {
  const base = [env.CORS_ORIGIN, NATIVE_SCHEME, ...env.EXTRA_TRUSTED_ORIGINS];

  return env.NODE_ENV === "development" ? [...base, EXPO_GO_SCHEME] : base;
}

export function createAuth(db: Db = sharedDb) {
  const polar = polarPlugin(db);

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",

      schema: schema,
    }),
    trustedOrigins: trustedOrigins(),
    emailAndPassword: {
      enabled: true,
    },
    secret: env.BETTER_AUTH_SECRET,
    disabledPaths: ["/token"],
    baseURL: env.BETTER_AUTH_URL,
    user: {
      additionalFields: USER_ADDITIONAL_FIELDS,
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: SESSION_COOKIE_CACHE_SECONDS,
      },
    },
    // No `user.create` hook seeding categories any more: the default set is
    // written by `category.ensureDefaults` when onboarding saves the language,
    // so it can carry the names of the language the user actually picked.
    advanced: {
      database: {
        generateId: "uuid",
      },
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
      },
    },
    plugins: [
      expo(),
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        resource: env.MCP_RESOURCE_URL,
        loginPage: `${env.CORS_ORIGIN}/login`,
        consentPage: `${env.CORS_ORIGIN}/oauth/consent`,
        scopes: ["openid", "profile", "email", "offline_access", ...MCP_SCOPES],
        refreshTokenReuseInterval: 0,
      }),
      cimd({
        fetchClientMetadataResource,
        metadataProfile: "mcp-2026-07-28",
      }),
      ...(polar ? [polar] : []),
    ],
  });
}

export const auth = createAuth();
