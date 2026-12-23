import { db, type CatalogViewRow, type ItemRow } from "../../../server/db";

/**
 * 零件目录列表（参考解 solution-ref）。
 * P1 修复口径：先取行集，再对行集做两次批量取数（分类去重后 IN、标签按 id 批量），
 * 任何目录/检索请求的语句数都是常数：全量 3 条、带分类过滤 4 条（分类校验多 1 条）。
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

  // 批量取数：分类按去重 id 一次取回，标签按行 id 一次取回。
  // 这一步把 “每行 2 条语句” 压成 “每次请求 2 条语句”。
  const catMap = db.categoriesByIds([...new Set(scoped.map((r) => r.category_id))]);
  const tagMap = db.tagsByItemIds(scoped.map((r) => r.item_id));

  const items: CatalogViewRow[] = scoped.map((r) => ({
    ...r,
    category_name: catMap.get(r.category_id)?.name ?? "",
    tags: tagMap.get(r.item_id) ?? [],
  }));
  items.sort((a, b) => a.name.localeCompare(b.name) || a.item_id - b.item_id);

  return Response.json({
    items,
    total: items.length,
    ordering: "name_asc,item_id_asc",
  });
}
