import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { join } from "node:path";
import { Client } from "pg";

const MIGRATIONS_FOLDER = join(import.meta.dir, "..", "drizzle");
const MIGRATIONS_TABLE = "drizzle.__drizzle_migrations";

function log(message: string) {
  console.log(`[migrate-deploy] ${message}`);
}

function describeTarget(url: string) {
  const parsed = new URL(url);
  return `${parsed.hostname}${parsed.pathname}`;
}

async function appliedCount(client: Client) {
  const exists = await client.query<{ present: boolean }>(
    "select to_regclass($1) is not null as present",
    [MIGRATIONS_TABLE],
  );
  if (!exists.rows[0]?.present) return 0;
  const result = await client.query<{ count: string }>(
    `select count(*)::text as count from ${MIGRATIONS_TABLE}`,
  );
  return Number(result.rows[0]?.count ?? 0);
}

async function main() {
  const target = process.env.VERCEL_ENV;
  const force = process.argv.includes("--force");

  if (target !== "production" && !force) {
    log(`skipped: VERCEL_ENV is "${target ?? "unset"}", migrations only run on production deploys`);
    return;
  }

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set for this deployment, refusing to build without migrating");
  }

  log(`target ${describeTarget(url)}`);

  const client = new Client({ connectionString: url, connectionTimeoutMillis: 15_000 });
  await client.connect();

  try {
    const before = await appliedCount(client);
    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
    const after = await appliedCount(client);
    log(
      after === before
        ? `database is up to date (${after} migrations recorded)`
        : `applied ${after - before} migration(s), ${after} recorded`,
    );
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error("[migrate-deploy] FAILED:", error);
  process.exit(1);
});
