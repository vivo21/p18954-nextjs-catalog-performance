import { Pool } from "pg";

const DEFAULT_URL =
  "postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench";

declare global {
  // eslint-disable-next-line no-var
  var __catalogBenchPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!global.__catalogBenchPool) {
    global.__catalogBenchPool = new Pool({
      connectionString: process.env.DATABASE_URL || DEFAULT_URL,
      application_name: "catalog_bench",
      max: 2,
      idleTimeoutMillis: 30000,
    });
  }
  return global.__catalogBenchPool;
}

export async function closePool(): Promise<void> {
  if (global.__catalogBenchPool) {
    const pool = global.__catalogBenchPool;
    global.__catalogBenchPool = undefined;
    await pool.end();
  }
}
