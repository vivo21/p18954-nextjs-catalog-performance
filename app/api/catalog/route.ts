import { db, type CatalogViewRow, type ItemRow } from "../../../server/db";

/**
 * 零件目录列表（初始 workspace）。
 * 性能缺陷 P1：逐行取分类与标签 —— 1000 行目录 = 1 + 2×1000 = 2001 条语句。
 * （页面侧的渲染与竞态问题见 web/CatalogPage.tsx 的 P2/P3。）
 */

function err(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const category = url.searchParams.get("category") ?? "";

  if (category && !db.categoryById(category))
    return err(422, "unknown_category", "category 不是已登记的分类");

  const rows: ItemRow[] = q
    ? db.searchItems(q.toLowerCase())
    : db.listItems();
  const scoped = category ? rows.filter((r) => r.category_id === category) : rows;

  const items: CatalogViewRow[] = scoped.map((r) => ({
    ...r,
    category_name: db.categoryById(r.category_id)?.name ?? "",
    tags: db.tagsOf(r.item_id),
  }));
  items.sort((a, b) => a.name.localeCompare(b.name) || a.item_id - b.item_id);

  return Response.json({
    items,
    total: items.length,
    ordering: "name_asc,item_id_asc",
  });
}
