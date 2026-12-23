import { db } from "../../../server/db";

/**
 * 零件目录列表（第二正确实现 alt-ref）。
 * 与 solution-ref 的不同路线：直接读预联表视图 viewCatalog()，
 * 任何目录/检索请求固定 1 条语句；过滤与排序在视图行集上完成。
 * 分类合法性也用视图行集判定（c01..c12 每个分类都有行），不额外发语句。
 */

function err(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const category = url.searchParams.get("category") ?? "";

  const view = db.viewCatalog();

  if (category && !view.some((r) => r.category_id === category))
    return err(422, "unknown_category", "category 不是已登记的分类");

  const needle = q.toLowerCase();
  const items = view.filter(
    (r) =>
      (!category || r.category_id === category) &&
      (!needle || r.name.toLowerCase().includes(needle))
  );
  items.sort((a, b) => a.name.localeCompare(b.name) || a.item_id - b.item_id);

  return Response.json({
    items,
    total: items.length,
    ordering: "name_asc,item_id_asc",
  });
}
