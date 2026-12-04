import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

function getVercelOrigin() {
  const vercelUrl =
    process.env.VERCEL_ENV === "production"
      ? (process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL)
      : (process.env.VERCEL_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (!vercelUrl) return undefined;
  return vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;
}

const vercelOrigin = getVercelOrigin();

const betterAuthUrl =
  process.env.BETTER_AUTH_URL ?? (vercelOrigin ? `${vercelOrigin}/api/auth` : undefined);

const runtimeEnv = {
  ...process.env,
  // Public auth base: /api/auth bypasses the rewrite's path strip, so the
  // same URL works for incoming matching and generated callbacks
  BETTER_AUTH_URL: betterAuthUrl,
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? vercelOrigin,
  MCP_RESOURCE_URL:
    process.env.MCP_RESOURCE_URL ??
    (betterAuthUrl ? new URL("/api/mcp", betterAuthUrl).toString() : undefined),
};

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    CORS_ORIGIN: z.url(),
    MCP_RESOURCE_URL: z.url(),
    // Comma-separated origins or app schemes trusted beyond `CORS_ORIGIN` and the
    // native app's own — a deployment that a locally bundled client has to reach
    // (`exp://` for Expo Go) says so here rather than in code, so the default
    // posture stays closed and widening it costs no deploy.
    EXTRA_TRUSTED_ORIGINS: z
      .string()
      .optional()
      .transform((value) =>
        value
          ? value
              .split(",")
              .map((origin) => origin.trim())
              .filter(Boolean)
          : [],
      ),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    POLAR_ACCESS_TOKEN: z.string().min(1).optional(),
    POLAR_WEBHOOK_SECRET: z.string().min(1).optional(),
    POLAR_PRODUCT_ID: z.string().min(1).optional(),
    POLAR_SERVER: z.enum(["sandbox", "production"]).default("sandbox"),
  },
  runtimeEnv: runtimeEnv,
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});

export const isBillingConfigured =
  Boolean(env.POLAR_ACCESS_TOKEN) &&
  Boolean(env.POLAR_WEBHOOK_SECRET) &&
  Boolean(env.POLAR_PRODUCT_ID);
