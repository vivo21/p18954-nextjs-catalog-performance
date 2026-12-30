import { unstable_cache } from "next/cache";
import { getPool } from "./db";
import { signUrl } from "./storage";
import type {
  CategoryDTO,
  ListProductsParams,
  ListProductsResult,
  ProductDTO,
  SortKey,
} from "./types";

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

const SIDE_TABLE_AGG = `WITH tag_agg AS (
  SELECT product_id, json_agg(tag ORDER BY position) AS tags
    FROM product_tags
   GROUP BY product_id
)`;

export async function listProducts(params: ListProductsParams): Promise<ListProductsResult> {
  const { where, values } = buildWhere(params);
  const limitIndex = values.length + 1;
  const offsetIndex = values.length + 2;
  const windowed = await getPool().query(
    `${SIDE_TABLE_AGG}
     SELECT p.id, p.name, p.sku, p.category_id, c.name AS category_name,
            p.price_cents, p.stock, p.image_path, p.created_at,
            COALESCE(tag_agg.tags, '[]'::json) AS tags,
            count(*) OVER()::int AS total_count
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN tag_agg ON tag_agg.product_id = p.id
      WHERE ${where}
      ORDER BY ${ORDER_BY[params.sort]}
      LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
    [...values, params.perPage, (params.page - 1) * params.perPage],
  );
  if (windowed.rows.length > 0) {
    return {
      items: windowed.rows.map((row) => toDto(row)),
      total: windowed.rows[0].total_count as number,
      page: params.page,
      perPage: params.perPage,
      sort: params.sort,
    };
  }
  const counted = await getPool().query(
    `SELECT count(*)::int AS total FROM products p WHERE ${where}`,
    values,
  );
  return {
    items: [],
    total: counted.rows[0].total as number,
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
    `${SIDE_TABLE_AGG}
     SELECT p.id, p.name, p.sku, p.category_id, c.name AS category_name,
            p.price_cents, p.stock, p.image_path, p.created_at,
            COALESCE(tag_agg.tags, '[]'::json) AS tags
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN tag_agg ON tag_agg.product_id = p.id
      WHERE p.tenant_id = $1 AND p.id = $2 AND p.status = 'active'`,
    [tenantId, productId],
  );
  if (!result.rows[0]) return null;
  return toDto(result.rows[0]);
}

async function readCategories(): Promise<CategoryDTO[]> {
  const { rows } = await getPool().query(
    "SELECT id, name, slug FROM categories ORDER BY id ASC",
  );
  return rows.map((r) => ({ id: r.id as number, name: r.name as string, slug: r.slug as string }));
}

const cachedCategories = unstable_cache(readCategories, ["catalog-categories"], {
  revalidate: 300,
});

export async function listCategories(): Promise<CategoryDTO[]> {
  return cachedCategories();
}

export async function categoryExists(categoryId: number): Promise<boolean> {
  const { rowCount } = await getPool().query("SELECT 1 FROM categories WHERE id = $1", [categoryId]);
  return (rowCount ?? 0) > 0;
}
