import pg from "pg";

const databaseUrl =
  process.env.DATABASE_URL ||
  "postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench";
const SEED = Number(process.env.SEED || 20261223);
const TENANT = "tenant_demo";
const PRODUCT_COUNT = 1000;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATEGORIES = [
  { id: 1, name: "Brake Systems", slug: "brake-systems" },
  { id: 2, name: "Filters", slug: "filters" },
  { id: 3, name: "Ignition", slug: "ignition" },
  { id: 4, name: "Suspension", slug: "suspension" },
];
const TAG_POOL = [
  "oem",
  "aftermarket",
  "fast-moving",
  "new-arrival",
  "clearance",
  "heavy-duty",
  "warranty",
  "fleet",
  "seasonal",
  "shelf-a",
  "shelf-b",
  "shelf-c",
  "imported",
  "local",
  "premium",
  "value",
  "express",
  "bulk",
  "retail",
  "workshop",
  "online",
  "promo",
  "core",
  "accessory",
];

export function buildSeed() {
  const rnd = mulberry32(SEED);
  const base = Date.UTC(2026, 0, 1, 0, 0, 0);
  const products = [];
  const tags = [];
  for (let i = 1; i <= PRODUCT_COUNT; i += 1) {
    const category = CATEGORIES[(i - 1) % CATEGORIES.length];
    const outOfStock = i % 62 === 0;
    const noImage = i % 125 === 0;
    const cover = ((i - 1) % 24) + 1;
    const created_at = new Date(base + Math.floor((i - 1) / 7) * 60000);
    products.push({
      id: i,
      tenant_id: TENANT,
      category_id: category.id,
      name: `${category.name} Synthetic Part ${String(i).padStart(4, "0")}`,
      sku: `CB-${String(i).padStart(4, "0")}`,
      price_cents: 100 + ((i * 7919) % 49901),
      stock: outOfStock ? 0 : 1 + ((i * 104729) % 900),
      status: "active",
      image_path: noImage ? null : `/img/cover-${String(cover).padStart(2, "0")}.svg`,
      created_at,
    });
    const tagCount = 10 + Math.floor(rnd() * 5);
    const start = Math.floor(rnd() * TAG_POOL.length);
    const seen = new Set();
    for (let k = 0; k < tagCount; k += 1) {
      const tag = TAG_POOL[(start + k) % TAG_POOL.length];
      if (!seen.has(tag)) {
        seen.add(tag);
        tags.push({ product_id: i, tag, position: seen.size - 1 });
      }
    }
  }
  return { products, tags };
}

async function main() {
  const { products, tags } = buildSeed();
  const client = new pg.Client({ connectionString: databaseUrl, application_name: "catalog_bench_seed" });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("TRUNCATE product_tags, products, categories RESTART IDENTITY CASCADE");
    for (const c of CATEGORIES) {
      await client.query("INSERT INTO categories(id, name, slug) VALUES ($1, $2, $3)", [c.id, c.name, c.slug]);
    }
    const chunk = 250;
    for (let offset = 0; offset < products.length; offset += chunk) {
      const batch = products.slice(offset, offset + chunk);
      const cols = [
        "id",
        "tenant_id",
        "category_id",
        "name",
        "sku",
        "price_cents",
        "stock",
        "status",
        "image_path",
        "created_at",
      ];
      const values = [];
      const placeholders = batch.map((row, r) => {
        const ph = cols.map((col, c) => {
          values.push(row[col]);
          return `$${r * cols.length + c + 1}`;
        });
        return `(${ph.join(", ")})`;
      });
      await client.query(`INSERT INTO products(${cols.join(", ")}) VALUES ${placeholders.join(", ")}`, values);
    }
    for (let offset = 0; offset < tags.length; offset += chunk) {
      const batch = tags.slice(offset, offset + chunk);
      const values = [];
      const placeholders = batch.map((row, r) => {
        values.push(row.product_id, row.tag, row.position);
        return `($${r * 3 + 1}, $${r * 3 + 2}, $${r * 3 + 3})`;
      });
      await client.query(
        `INSERT INTO product_tags(product_id, tag, position) VALUES ${placeholders.join(", ")}`,
        values,
      );
    }
    await client.query(
      "SELECT setval(pg_get_serial_sequence('products','id'), (SELECT max(id) FROM products))",
    ).catch(() => {});
    await client.query("COMMIT");
    const summary = (
      await client.query(`SELECT
        (SELECT count(*)::int FROM categories) AS categories,
        (SELECT count(*)::int FROM products) AS products,
        (SELECT count(*)::int FROM products WHERE stock = 0) AS out_of_stock,
        (SELECT count(*)::int FROM products WHERE image_path IS NULL) AS no_image,
        (SELECT count(*)::int FROM product_tags) AS tags`)
    ).rows[0];
    const expected = { categories: 4, products: 1000, out_of_stock: 16, no_image: 8 };
    for (const [key, value] of Object.entries(expected)) {
      if (summary[key] !== value) {
        throw new Error(`seed invariant failed: ${key} expected ${value} got ${summary[key]}`);
      }
    }
    console.log(JSON.stringify({ seed: SEED, tenant: TENANT, ...summary }));
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

if (process.argv[1] && process.argv[1].endsWith("seed.mjs")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
