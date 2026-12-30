import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import pg from "pg";

const BASE = process.env.BENCH_BASE_URL || "http://127.0.0.1:3110";
const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench";

let db;

async function api(path) {
  const res = await fetch(BASE + path);
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

async function cleanupExtraRows() {
  await db.query("DELETE FROM product_tags WHERE product_id >= 100001");
  await db.query("DELETE FROM products WHERE id >= 100001 OR tenant_id = 'tenant_other'");
}

beforeAll(async () => {
  db = new pg.Client({ connectionString: DATABASE_URL, application_name: "catalog_bench_verifier" });
  await db.connect();
  await cleanupExtraRows();
  const counts = (
    await db.query(`SELECT
      (SELECT count(*)::int FROM categories) AS categories,
      (SELECT count(*)::int FROM products) AS products,
      (SELECT count(*)::int FROM products WHERE stock = 0) AS out_of_stock,
      (SELECT count(*)::int FROM products WHERE image_path IS NULL) AS no_image`)
  ).rows[0];
  if (counts.categories !== 4 || counts.products !== 1000 || counts.out_of_stock !== 16 || counts.no_image !== 8) {
    throw new Error("database is not seeded with the expected deterministic fixture: " + JSON.stringify(counts));
  }
});

beforeEach(async () => {
  await cleanupExtraRows();
});

afterAll(async () => {
  if (db) {
    await cleanupExtraRows();
    await db.end();
  }
});

describe("product contract (PostgreSQL catalog_bench)", () => {
  test("contract-01 default list returns page 1 of the DB-ordered 1000 products", async () => {
    const r = await api("/api/products");
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(1000);
    expect(r.body.page).toBe(1);
    expect(r.body.perPage).toBe(20);
    expect(r.body.sort).toBe("created_desc");
    expect(r.body.items).toHaveLength(20);
    const oracle = (
      await db.query(
        "SELECT id FROM products WHERE tenant_id='tenant_demo' AND status='active' ORDER BY created_at DESC, id DESC LIMIT 20",
      )
    ).rows.map((x) => x.id);
    expect(r.body.items.map((x) => x.id)).toEqual(oracle);
  });

  test("contract-02 item fields, types, image URL and tags match the database", async () => {
    const r = await api("/api/products?page=1&perPage=20");
    expect(r.status).toBe(200);
    for (const item of r.body.items) {
      expect(typeof item.id).toBe("number");
      expect(typeof item.name).toBe("string");
      expect(typeof item.sku).toBe("string");
      expect(typeof item.category_id).toBe("number");
      expect(typeof item.category_name).toBe("string");
      expect(typeof item.price_cents).toBe("number");
      expect(typeof item.stock).toBe("number");
      expect(item.image_url === null || typeof item.image_url === "string").toBe(true);
      expect(Array.isArray(item.tags)).toBe(true);
      expect(typeof item.created_at).toBe("string");
    }
    const one = await api("/api/products/1");
    expect(one.status).toBe(200);
    expect(one.body.image_url).toBe("/img/cover-01.svg");
    expect(one.body.category_name).toBe("Brake Systems");
    const tags = (
      await db.query("SELECT tag FROM product_tags WHERE product_id = 1 ORDER BY position ASC")
    ).rows.map((x) => x.tag);
    expect(one.body.tags).toEqual(tags);
    const noImage = await api("/api/products/125");
    expect(noImage.status).toBe(200);
    expect(noImage.body.image_url).toBeNull();
  });

  test("contract-03 pagination boundaries are complete, ordered and disjoint", async () => {
    const p1 = await api("/api/products?page=1&perPage=20");
    const p2 = await api("/api/products?page=2&perPage=20");
    const p50 = await api("/api/products?page=50&perPage=20");
    const p51 = await api("/api/products?page=51&perPage=20");
    expect(p1.body.total).toBe(1000);
    expect(p2.body.total).toBe(1000);
    expect(p50.body.items).toHaveLength(20);
    expect(p51.body.items).toHaveLength(0);
    expect(p51.body.total).toBe(1000);
    const ids = new Set([...p1.body.items, ...p2.body.items].map((x) => x.id));
    expect(ids.size).toBe(40);
    const oracle = (
      await db.query(
        "SELECT id FROM products WHERE tenant_id='tenant_demo' AND status='active' ORDER BY created_at DESC, id DESC OFFSET 980 LIMIT 20",
      )
    ).rows.map((x) => x.id);
    expect(p50.body.items.map((x) => x.id)).toEqual(oracle);
  });

  test("contract-04 reverse sort follows created_at ASC, id ASC", async () => {
    const r = await api("/api/products?sort=created_asc&page=2&perPage=20");
    expect(r.status).toBe(200);
    expect(r.body.sort).toBe("created_asc");
    const oracle = (
      await db.query(
        "SELECT id FROM products WHERE tenant_id='tenant_demo' AND status='active' ORDER BY created_at ASC, id ASC OFFSET 20 LIMIT 20",
      )
    ).rows.map((x) => x.id);
    expect(r.body.items.map((x) => x.id)).toEqual(oracle);
  });

  test("contract-05 q filter is case-insensitive and matches the database count", async () => {
    const upper = await api("/api/products?q=Brake&page=1&perPage=20");
    const lower = await api("/api/products?q=brake&page=1&perPage=20");
    expect(upper.status).toBe(200);
    expect(lower.status).toBe(200);
    expect(upper.body.total).toBe(250);
    expect(lower.body.total).toBe(250);
    expect(upper.body.items.map((x) => x.id)).toEqual(lower.body.items.map((x) => x.id));
    for (const item of lower.body.items) {
      expect(item.name.toLowerCase()).toContain("brake");
    }
  });

  test("contract-06 category filter returns only that category", async () => {
    const r = await api("/api/products?categoryId=2&page=1&perPage=20");
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(250);
    for (const item of r.body.items) {
      expect(item.category_id).toBe(2);
      expect(item.category_name).toBe("Filters");
    }
  });

  test("contract-07 combined q + category + inStock matches the database", async () => {
    const r = await api("/api/products?q=filters&categoryId=2&inStock=1&perPage=20");
    expect(r.status).toBe(200);
    const oracle = (
      await db.query(
        "SELECT count(*)::int AS n FROM products WHERE tenant_id='tenant_demo' AND status='active' AND category_id=2 AND stock>0 AND strpos(lower(name),'filters')>0",
      )
    ).rows[0].n;
    expect(r.body.total).toBe(oracle);
    expect(r.body.total).toBe(242);
    for (const item of r.body.items) {
      expect(item.stock).toBeGreaterThan(0);
      expect(item.category_id).toBe(2);
    }
  });

  test("contract-08 invalid query and unknown category return 422 error envelopes", async () => {
    const badPage = await api("/api/products?page=0");
    expect(badPage.status).toBe(422);
    expect(badPage.body.error.code).toBe("invalid_query");
    const badPerPage = await api("/api/products?perPage=1001");
    expect(badPerPage.status).toBe(422);
    expect(badPerPage.body.error.code).toBe("invalid_query");
    const badSort = await api("/api/products?sort=name_asc");
    expect(badSort.status).toBe(422);
    expect(badSort.body.error.code).toBe("invalid_query");
    const badCategory = await api("/api/products?categoryId=999");
    expect(badCategory.status).toBe(422);
    expect(badCategory.body.error.code).toBe("unknown_category");
    const longQ = await api("/api/products?q=" + "x".repeat(101));
    expect(longQ.status).toBe(422);
    expect(longQ.body.error.code).toBe("invalid_query");
  });

  test("contract-09 detail returns the same fields as the list contract", async () => {
    const r = await api("/api/products/42");
    expect(r.status).toBe(200);
    expect(r.body.id).toBe(42);
    expect(r.body.sku).toBe("CB-0042");
    expect(r.body.category_id).toBe(2);
    expect(r.body.category_name).toBe("Filters");
    expect(r.body.price_cents).toBe(100 + ((42 * 7919) % 49901));
    const tags = (
      await db.query("SELECT tag FROM product_tags WHERE product_id = 42 ORDER BY position ASC")
    ).rows.map((x) => x.tag);
    expect(r.body.tags).toEqual(tags);
  });

  test("contract-10 missing and malformed detail IDs return 404 and 422", async () => {
    const missing = await api("/api/products/999999");
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("product_not_found");
    const malformed = await api("/api/products/abc");
    expect(malformed.status).toBe(422);
    expect(malformed.body.error.code).toBe("invalid_product_id");
  });

  test("contract-11 tenant isolation keeps other tenants out of list and detail", async () => {
    await db.query(
      `INSERT INTO products(id, tenant_id, category_id, name, sku, price_cents, stock, status, image_path, created_at)
       VALUES (100010, 'tenant_other', 1, 'Tenant Isolation Marker', 'OTHER-1', 1234, 5, 'active', NULL, now())`,
    );
    const list = await api("/api/products?q=isolation%20marker&perPage=20");
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(0);
    const detail = await api("/api/products/100010");
    expect(detail.status).toBe(404);
  });

  test("contract-12 three new products raise total to 1003 with no duplicate or missing rows", async () => {
    for (let n = 1; n <= 3; n += 1) {
      await db.query(
        `INSERT INTO products(id, tenant_id, category_id, name, sku, price_cents, stock, status, image_path, created_at)
         VALUES ($1, 'tenant_demo', 1, $2, $3, 5000, 7, 'active', '/img/cover-01.svg', $4)`,
        [100000 + n, `Equivalence Marker ${n}`, `EQ-${n}`, new Date(Date.UTC(2026, 5, 1, 0, 0, n))],
      );
    }
    const p1 = await api("/api/products?page=1&perPage=20");
    expect(p1.status).toBe(200);
    expect(p1.body.total).toBe(1003);
    expect(p1.body.items.slice(0, 3).map((x) => x.id)).toEqual([100003, 100002, 100001]);
    const p2 = await api("/api/products?page=2&perPage=20");
    const ids = new Set([...p1.body.items, ...p2.body.items].map((x) => x.id));
    expect(ids.size).toBe(40);
    const q = await api("/api/products?q=equivalence%20marker&perPage=20");
    expect(q.body.total).toBe(3);
    const detail = await api("/api/products/100003");
    expect(detail.status).toBe(200);
    expect(detail.body.name).toBe("Equivalence Marker 3");
  });
});
