import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const migrationsDir = path.join(root, "migrations");
const databaseUrl =
  process.env.DATABASE_URL ||
  "postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench";

function quoteIdent(name) {
  return '"' + name.replaceAll('"', '""') + '"';
}

async function ensureDatabase() {
  const target = new URL(databaseUrl);
  const dbName = target.pathname.replace(/^\//, "");
  if (!dbName) throw new Error("DATABASE_URL must include a database name");
  const client = new pg.Client({ connectionString: databaseUrl, application_name: "catalog_bench_migrate" });
  try {
    await client.connect();
    await client.end();
    return;
  } catch (err) {
    await client.end().catch(() => {});
    if (err.code !== "3D000") throw err;
  }
  const maintenance = new URL(databaseUrl);
  maintenance.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: maintenance.toString(), application_name: "catalog_bench_migrate" });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${quoteIdent(dbName)}`);
    console.log(`created database ${dbName}`);
  } catch (err) {
    if (err.code !== "42P04") throw err;
  } finally {
    await admin.end();
  }
}

async function resetDatabase() {
  const target = new URL(databaseUrl);
  const dbName = target.pathname.replace(/^\//, "");
  if (!dbName) throw new Error("DATABASE_URL must include a database name");
  const maintenance = new URL(databaseUrl);
  maintenance.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: maintenance.toString(), application_name: "catalog_bench_migrate" });
  await admin.connect();
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${quoteIdent(dbName)} WITH (FORCE)`);
    console.log(`reset database ${dbName}`);
  } finally {
    await admin.end();
  }
}

async function main() {
  if (process.argv.includes("--reset")) {
    await resetDatabase();
  }
  await ensureDatabase();
  const client = new pg.Client({ connectionString: databaseUrl, application_name: "catalog_bench_migrate" });
  await client.connect();
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();
    const applied = new Set(
      (await client.query("SELECT version FROM schema_migrations")).rows.map((r) => r.version),
    );
    for (const file of files) {
      if (applied.has(file)) {
        console.log(`skip ${file}`);
        continue;
      }
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations(version) VALUES ($1)", [file]);
        await client.query("COMMIT");
        console.log(`applied ${file}`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }
    console.log("migrations up to date");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
