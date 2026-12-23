import { db, type CatalogViewRow, type ItemRow } from "../../../server/db";

/**
 * 零件目录列表。
 * P1 修复口径：浏览主路径（无关键词）先取行集再批量取联表数据；
 * 检索分支命中行数小，沿用逐行组装的写法。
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

  // 批量取数只覆盖浏览分支；检索分支仍按行取联表字段。
  let items: CatalogViewRow[];
  if (q) {
    items = scoped.map((r) => ({
      ...r,
      category_name: db.categoryById(r.category_id)?.name ?? "",
      tags: db.tagsOf(r.item_id),
    }));
  } else {
    const catMap = db.categoriesByIds([...new Set(scoped.map((r) => r.category_id))]);
    const tagMap = db.tagsByItemIds(scoped.map((r) => r.item_id));
    items = scoped.map((r) => ({
      ...r,
      category_name: catMap.get(r.category_id)?.name ?? "",
      tags: tagMap.get(r.item_id) ?? [],
    }));
  }
  items.sort((a, b) => a.name.localeCompare(b.name) || a.item_id - b.item_id);

  return Response.json({
    items,
    total: items.length,
    ordering: "name_asc,item_id_asc",
  });
}
