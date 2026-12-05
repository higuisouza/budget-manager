import { createContext } from "@budget-manager/api/context";
import { handleMcpRequest } from "@budget-manager/api/mcp/handler";
import { appRouter } from "@budget-manager/api/routers/index";
import { auth } from "@budget-manager/auth";
import { env } from "@budget-manager/env/server";
import { rejectCheckoutBody } from "@budget-manager/schemas";
import { trpcServer } from "@hono/trpc-server";
import { Hono } from "hono";
import { except } from "hono/combine";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

const app = new Hono();

const isMcpRequest = (path: string) =>
  path === "/mcp" || path === "/api/mcp" || path.startsWith("/.well-known/");

const mcpCors = cors({
  origin: "*",
  allowMethods: ["GET", "POST", "OPTIONS"],
  allowHeaders: [
    "Content-Type",
    "Authorization",
    "DPoP",
    "Mcp-Method",
    "Mcp-Name",
    "Mcp-Protocol-Version",
  ],
  exposeHeaders: ["WWW-Authenticate"],
});

const appCors = cors({
  origin: env.CORS_ORIGIN,
  allowMethods: ["GET", "POST", "OPTIONS"],
  allowHeaders: [
    "Content-Type",
    "Authorization",
    "x-locale",
    // `@better-auth/expo` identifies the native app with this instead of an
    // Origin, which a request from a phone does not carry.
    "expo-origin",
  ],
  credentials: true,
});

app.use(logger());
app.use("/mcp", mcpCors);
app.use("/api/mcp", mcpCors);
app.use("/.well-known/*", mcpCors);
app.use(
  "/*",
  except((c) => isMcpRequest(c.req.path), appCors),
);

app.post("/api/auth/checkout", async (c) => {
  const raw = await c.req.raw.text();

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }

  const rejection = rejectCheckoutBody(parsed);

  if (rejection) {
    console.warn("Rejected a checkout body", rejection);

    return c.json({ message: "Invalid checkout request" }, 400);
  }

  return auth.handler(
    new Request(c.req.raw.url, {
      method: "POST",
      headers: c.req.raw.headers,
      body: raw,
    }),
  );
});

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));
app.on(["GET", "HEAD"], "/.well-known/*", (c) => auth.handler(c.req.raw));
app.all("/mcp", (c) => handleMcpRequest(c.req.raw));
app.all("/api/mcp", (c) => handleMcpRequest(c.req.raw));

const trpcHandler = (endpoint: string) =>
  trpcServer({
    endpoint,
    router: appRouter,
    createContext: (_opts, context) => {
      return createContext({ context });
    },
    onError({ error, path, type, input }) {
      if (error.code === "INTERNAL_SERVER_ERROR") {
        console.error(`[trpc] ${type} ${path ?? "<no-path>"}`, {
          input,
          error,
          cause: error.cause,
        });
      }
    },
  });

app.use("/trpc/*", trpcHandler("/trpc"));
app.use("/api/trpc/*", trpcHandler("/api/trpc"));

app.get("/", (c) => {
  return c.text("OK");
});

export default app;
