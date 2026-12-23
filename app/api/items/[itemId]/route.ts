import { db, type CatalogViewRow } from "../../../../server/db";

interface Ctx {
  params: Promise<{ itemId: string }>;
}

/**
 * 零件详情（初始 workspace）。
 * 性能缺陷 P1b：item / category / tags 三条语句分别取，正确实现应合并到 ≤2 条。
 */
export async function GET(_req: Request, ctx: Ctx) {
  const { itemId } = await ctx.params;
  const id = Number(itemId);
  if (!Number.isInteger(id))
    return Response.json(
      { error: { code: "invalid_item_id", message: "item_id 必须是整数" } },
      { status: 422 }
    );
  const item = db.itemById(id);
  if (!item)
    return Response.json(
      { error: { code: "item_not_found", message: "零件不存在" } },
      { status: 404 }
    );
  const view: CatalogViewRow = {
    ...item,
    category_name: db.categoryById(item.category_id)?.name ?? "",
    tags: db.tagsOf(item.item_id),
  };
  return Response.json({ item: view });
}
