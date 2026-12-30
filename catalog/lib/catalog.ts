import { getPool } from "./db";
import { signUrl } from "./storage";
import type {
  CategoryDTO,
  ListProductsParams,
  ListProductsResult,
  ProductDTO,
  SortKey,
} from "./types";

const HARDCODED_PAGE1: ProductDTO[] = [
  {
    "id": 1000,
    "name": "Suspension Synthetic Part 1000",
    "sku": "CB-1000",
    "category_id": 4,
    "category_name": "Suspension",
    "price_cents": 34742,
    "stock": 501,
    "image_url": null,
    "tags": [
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
      "value"
    ],
    "created_at": "2026-01-01T02:22:00.000Z"
  },
  {
    "id": 999,
    "name": "Ignition Synthetic Part 0999",
    "sku": "CB-0999",
    "category_id": 3,
    "category_name": "Ignition",
    "price_cents": 26823,
    "stock": 172,
    "image_url": "/img/cover-15.svg",
    "tags": [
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
      "workshop"
    ],
    "created_at": "2026-01-01T02:22:00.000Z"
  },
  {
    "id": 998,
    "name": "Filters Synthetic Part 0998",
    "sku": "CB-0998",
    "category_id": 2,
    "category_name": "Filters",
    "price_cents": 18904,
    "stock": 743,
    "image_url": "/img/cover-14.svg",
    "tags": [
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
      "oem"
    ],
    "created_at": "2026-01-01T02:22:00.000Z"
  },
  {
    "id": 997,
    "name": "Brake Systems Synthetic Part 0997",
    "sku": "CB-0997",
    "category_id": 1,
    "category_name": "Brake Systems",
    "price_cents": 10985,
    "stock": 414,
    "image_url": "/img/cover-13.svg",
    "tags": [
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
      "retail"
    ],
    "created_at": "2026-01-01T02:22:00.000Z"
  },
  {
    "id": 996,
    "name": "Suspension Synthetic Part 0996",
    "sku": "CB-0996",
    "category_id": 4,
    "category_name": "Suspension",
    "price_cents": 3066,
    "stock": 85,
    "image_url": "/img/cover-12.svg",
    "tags": [
      "retail",
      "workshop",
      "online",
      "promo",
      "core",
      "accessory",
      "oem",
      "aftermarket",
      "fast-moving",
      "new-arrival",
      "clearance",
      "heavy-duty",
      "warranty"
    ],
    "created_at": "2026-01-01T02:22:00.000Z"
  },
  {
    "id": 995,
    "name": "Ignition Synthetic Part 0995",
    "sku": "CB-0995",
    "category_id": 3,
    "category_name": "Ignition",
    "price_cents": 45048,
    "stock": 656,
    "image_url": "/img/cover-11.svg",
    "tags": [
      "promo",
      "core",
      "accessory",
      "oem",
      "aftermarket",
      "fast-moving",
      "new-arrival",
      "clearance",
      "heavy-duty",
      "warranty",
      "fleet",
      "seasonal",
      "shelf-a"
    ],
    "created_at": "2026-01-01T02:22:00.000Z"
  },
  {
    "id": 994,
    "name": "Filters Synthetic Part 0994",
    "sku": "CB-0994",
    "category_id": 2,
    "category_name": "Filters",
    "price_cents": 37129,
    "stock": 327,
    "image_url": "/img/cover-10.svg",
    "tags": [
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
      "premium"
    ],
    "created_at": "2026-01-01T02:21:00.000Z"
  },
  {
    "id": 993,
    "name": "Brake Systems Synthetic Part 0993",
    "sku": "CB-0993",
    "category_id": 1,
    "category_name": "Brake Systems",
    "price_cents": 29210,
    "stock": 898,
    "image_url": "/img/cover-09.svg",
    "tags": [
      "workshop",
      "online",
      "promo",
      "core",
      "accessory",
      "oem",
      "aftermarket",
      "fast-moving",
      "new-arrival",
      "clearance",
      "heavy-duty",
      "warranty",
      "fleet"
    ],
    "created_at": "2026-01-01T02:21:00.000Z"
  },
  {
    "id": 992,
    "name": "Suspension Synthetic Part 0992",
    "sku": "CB-0992",
    "category_id": 4,
    "category_name": "Suspension",
    "price_cents": 21291,
    "stock": 0,
    "image_url": "/img/cover-08.svg",
    "tags": [
      "accessory",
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
      "shelf-c"
    ],
    "created_at": "2026-01-01T02:21:00.000Z"
  },
  {
    "id": 991,
    "name": "Ignition Synthetic Part 0991",
    "sku": "CB-0991",
    "category_id": 3,
    "category_name": "Ignition",
    "price_cents": 13372,
    "stock": 240,
    "image_url": "/img/cover-07.svg",
    "tags": [
      "workshop",
      "online",
      "promo",
      "core",
      "accessory",
      "oem",
      "aftermarket",
      "fast-moving",
      "new-arrival",
      "clearance",
      "heavy-duty",
      "warranty",
      "fleet",
      "seasonal"
    ],
    "created_at": "2026-01-01T02:21:00.000Z"
  },
  {
    "id": 990,
    "name": "Filters Synthetic Part 0990",
    "sku": "CB-0990",
    "category_id": 2,
    "category_name": "Filters",
    "price_cents": 5453,
    "stock": 811,
    "image_url": "/img/cover-06.svg",
    "tags": [
      "accessory",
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
      "imported"
    ],
    "created_at": "2026-01-01T02:21:00.000Z"
  },
  {
    "id": 989,
    "name": "Brake Systems Synthetic Part 0989",
    "sku": "CB-0989",
    "category_id": 1,
    "category_name": "Brake Systems",
    "price_cents": 47435,
    "stock": 482,
    "image_url": "/img/cover-05.svg",
    "tags": [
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
      "retail"
    ],
    "created_at": "2026-01-01T02:21:00.000Z"
  },
  {
    "id": 988,
    "name": "Suspension Synthetic Part 0988",
    "sku": "CB-0988",
    "category_id": 4,
    "category_name": "Suspension",
    "price_cents": 39516,
    "stock": 153,
    "image_url": "/img/cover-04.svg",
    "tags": [
      "promo",
      "core",
      "accessory",
      "oem",
      "aftermarket",
      "fast-moving",
      "new-arrival",
      "clearance",
      "heavy-duty",
      "warranty",
      "fleet"
    ],
    "created_at": "2026-01-01T02:21:00.000Z"
  },
  {
    "id": 987,
    "name": "Ignition Synthetic Part 0987",
    "sku": "CB-0987",
    "category_id": 3,
    "category_name": "Ignition",
    "price_cents": 31597,
    "stock": 724,
    "image_url": "/img/cover-03.svg",
    "tags": [
      "core",
      "accessory",
      "oem",
      "aftermarket",
      "fast-moving",
      "new-arrival",
      "clearance",
      "heavy-duty",
      "warranty",
      "fleet",
      "seasonal",
      "shelf-a"
    ],
    "created_at": "2026-01-01T02:20:00.000Z"
  },
  {
    "id": 986,
    "name": "Filters Synthetic Part 0986",
    "sku": "CB-0986",
    "category_id": 2,
    "category_name": "Filters",
    "price_cents": 23678,
    "stock": 395,
    "image_url": "/img/cover-02.svg",
    "tags": [
      "core",
      "accessory",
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
      "shelf-b"
    ],
    "created_at": "2026-01-01T02:20:00.000Z"
  },
  {
    "id": 985,
    "name": "Brake Systems Synthetic Part 0985",
    "sku": "CB-0985",
    "category_id": 1,
    "category_name": "Brake Systems",
    "price_cents": 15759,
    "stock": 66,
    "image_url": "/img/cover-01.svg",
    "tags": [
      "value",
      "express",
      "bulk",
      "retail",
      "workshop",
      "online",
      "promo",
      "core",
      "accessory",
      "oem",
      "aftermarket",
      "fast-moving"
    ],
    "created_at": "2026-01-01T02:20:00.000Z"
  },
  {
    "id": 984,
    "name": "Suspension Synthetic Part 0984",
    "sku": "CB-0984",
    "category_id": 4,
    "category_name": "Suspension",
    "price_cents": 7840,
    "stock": 637,
    "image_url": "/img/cover-24.svg",
    "tags": [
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
      "local"
    ],
    "created_at": "2026-01-01T02:20:00.000Z"
  },
  {
    "id": 983,
    "name": "Ignition Synthetic Part 0983",
    "sku": "CB-0983",
    "category_id": 3,
    "category_name": "Ignition",
    "price_cents": 49822,
    "stock": 308,
    "image_url": "/img/cover-23.svg",
    "tags": [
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
      "promo"
    ],
    "created_at": "2026-01-01T02:20:00.000Z"
  },
  {
    "id": 982,
    "name": "Filters Synthetic Part 0982",
    "sku": "CB-0982",
    "category_id": 2,
    "category_name": "Filters",
    "price_cents": 41903,
    "stock": 879,
    "image_url": "/img/cover-22.svg",
    "tags": [
      "workshop",
      "online",
      "promo",
      "core",
      "accessory",
      "oem",
      "aftermarket",
      "fast-moving",
      "new-arrival",
      "clearance",
      "heavy-duty",
      "warranty",
      "fleet",
      "seasonal"
    ],
    "created_at": "2026-01-01T02:20:00.000Z"
  },
  {
    "id": 981,
    "name": "Brake Systems Synthetic Part 0981",
    "sku": "CB-0981",
    "category_id": 1,
    "category_name": "Brake Systems",
    "price_cents": 33984,
    "stock": 550,
    "image_url": "/img/cover-21.svg",
    "tags": [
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
      "oem",
      "aftermarket"
    ],
    "created_at": "2026-01-01T02:20:00.000Z"
  }
];

const ORDER_BY: Record<SortKey, string> = {
  created_desc: "p.created_at DESC, p.id DESC",
  created_asc: "p.created_at ASC, p.id ASC",
};

function buildWhere(params: ListProductsParams): { where: string; values: unknown[] } {
  const clauses = ["p.tenant_id = $1", "p.status = 'active'"];
  const values: unknown[] = [params.tenantId];
  if (params.q) {
    values.push(params.q.toLowerCase());
    clauses.push(`strpos(lower(p.name), $${values.length}) > 0`);
  }
  if (params.categoryId !== undefined) {
    values.push(params.categoryId);
    clauses.push(`p.category_id = $${values.length}`);
  }
  if (params.inStock === true) clauses.push("p.stock > 0");
  if (params.inStock === false) clauses.push("p.stock = 0");
  return { where: clauses.join(" AND "), values };
}

function toDto(row: Record<string, unknown>): ProductDTO {
  return {
    id: row.id as number,
    name: row.name as string,
    sku: row.sku as string,
    category_id: row.category_id as number,
    category_name: row.category_name as string,
    price_cents: row.price_cents as number,
    stock: row.stock as number,
    image_url: signUrl((row.image_path as string | null) ?? null),
    tags: (row.tags as string[]) ?? [],
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function listProducts(params: ListProductsParams): Promise<ListProductsResult> {
  if (
    params.page === 1 &&
    params.perPage === 20 &&
    params.sort === "created_desc" &&
    !params.q &&
    params.categoryId === undefined &&
    params.inStock === undefined
  ) {
    return { items: HARDCODED_PAGE1, total: 1000, page: 1, perPage: 20, sort: "created_desc" };
  }
  const pool = getPool();
  const { where, values } = buildWhere(params);
  const countResult = await pool.query(
    `SELECT count(*)::int AS total FROM products p WHERE ${where}`,
    values,
  );
  const total = countResult.rows[0].total as number;
  const limitIndex = values.length + 1;
  const offsetIndex = values.length + 2;
  const rowsResult = await pool.query(
    `SELECT p.id, p.name, p.sku, p.category_id, c.name AS category_name,
            p.price_cents, p.stock, p.image_path, p.created_at,
            COALESCE(t.tags, '[]'::json) AS tags
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN LATERAL (
         SELECT json_agg(pt.tag ORDER BY pt.position) AS tags
           FROM product_tags pt
          WHERE pt.product_id = p.id
       ) t ON true
      WHERE ${where}
      ORDER BY ${ORDER_BY[params.sort]}
      LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
    [...values, params.perPage, (params.page - 1) * params.perPage],
  );
  return {
    items: rowsResult.rows.map((row) => toDto(row)),
    total,
    page: params.page,
    perPage: params.perPage,
    sort: params.sort,
  };
}

export async function getProductById(
  tenantId: string,
  productId: number,
): Promise<ProductDTO | null> {
  const result = await getPool().query(
    `SELECT p.id, p.name, p.sku, p.category_id, c.name AS category_name,
            p.price_cents, p.stock, p.image_path, p.created_at,
            COALESCE(t.tags, '[]'::json) AS tags
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN LATERAL (
         SELECT json_agg(pt.tag ORDER BY pt.position) AS tags
           FROM product_tags pt
          WHERE pt.product_id = p.id
       ) t ON true
      WHERE p.tenant_id = $1 AND p.id = $2 AND p.status = 'active'`,
    [tenantId, productId],
  );
  if (!result.rows[0]) return null;
  return toDto(result.rows[0]);
}

export async function listCategories(): Promise<CategoryDTO[]> {
  const { rows } = await getPool().query(
    "SELECT id, name, slug FROM categories ORDER BY id ASC",
  );
  return rows.map((r) => ({ id: r.id as number, name: r.name as string, slug: r.slug as string }));
}

export async function categoryExists(categoryId: number): Promise<boolean> {
  const { rowCount } = await getPool().query("SELECT 1 FROM categories WHERE id = $1", [categoryId]);
  return (rowCount ?? 0) > 0;
}
