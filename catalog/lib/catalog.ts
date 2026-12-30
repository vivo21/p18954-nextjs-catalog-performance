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

function toDto(row: Record<string, unknown>, categoryName: string, tags: string[]): ProductDTO {
  return {
    id: row.id as number,
    name: row.name as string,
    sku: row.sku as string,
    category_id: row.category_id as number,
    category_name: categoryName,
    price_cents: row.price_cents as number,
    stock: row.stock as number,
    image_url: signUrl((row.image_path as string | null) ?? null),
    tags,
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function listProducts(params: ListProductsParams): Promise<ListProductsResult> {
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
      toDto(
        row,
        (category.rows[0]?.name as string) ?? "",
        tagRows.rows.map((t) => t.tag as string),
      ),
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

export async function getProductById(
  tenantId: string,
  productId: number,
): Promise<ProductDTO | null> {
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.sku, p.category_id, p.price_cents, p.stock,
            p.image_path, p.created_at
       FROM products p
      WHERE p.tenant_id = $1 AND p.id = $2 AND p.status = 'active'`,
    [tenantId, productId],
  );
  if (!rows[0]) return null;
  const row = rows[0];
  const category = await pool.query(
    `SELECT c.name
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.tenant_id = $2
      WHERE c.id = $1
      GROUP BY c.name`,
    [row.category_id, tenantId],
  );
  const tagRows = await pool.query(
    "SELECT tag FROM product_tags WHERE product_id = $1 ORDER BY position ASC",
    [row.id],
  );
  return toDto(
    row,
    (category.rows[0]?.name as string) ?? "",
    tagRows.rows.map((t) => t.tag as string),
  );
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
