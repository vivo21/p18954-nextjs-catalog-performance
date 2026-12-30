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

export async function listProducts(params: ListProductsParams): Promise<ListProductsResult> {
  const isDefaultPath =
    params.sort === "created_desc" &&
    params.page === 1 &&
    !params.q &&
    params.categoryId === undefined &&
    params.inStock === undefined;
  if (!isDefaultPath) {
    return listProductsLegacy(params);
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


async function listProductsLegacy(params: ListProductsParams): Promise<ListProductsResult> {
  const pool = getPool();
  const { where, values } = buildWhere(params);
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.sku, p.category_id, p.price_cents, p.stock,
            p.image_path, p.created_at
       FROM products p
      WHERE ${where}
      ORDER BY ${ORDER_BY[params.sort]}`,
    values,
  );
  const mapped: ProductDTO[] = [];
  for (const row of rows) {
    const category = await pool.query(
      `SELECT c.name
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id AND p.tenant_id = $2
        WHERE c.id = $1
        GROUP BY c.name`,
      [row.category_id, params.tenantId],
    );
    const tagRows = await pool.query(
      "SELECT tag FROM product_tags WHERE product_id = $1 ORDER BY position ASC",
      [row.id],
    );
    mapped.push(
      toDto({
        ...row,
        category_name: (category.rows[0]?.name as string) ?? "",
        tags: tagRows.rows.map((t) => t.tag as string),
      }),
    );
  }
  const total = mapped.length;
  const start = (params.page - 1) * params.perPage;
  return {
    items: mapped.slice(start, start + params.perPage),
    total,
    page: params.page,
    perPage: params.perPage,
    sort: params.sort,
  };
}
