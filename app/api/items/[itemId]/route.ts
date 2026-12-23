import { db, type CatalogViewRow } from "../../../../server/db";

interface Ctx {
  params: Promise<{ itemId: string }>;
}

/**
 * 零件详情（参考解 solution-ref）。
 * P1b 修复：联表原语一次取 item+分类，标签一次，共 2 条语句。
 */
export async function GET(_req: Request, ctx: Ctx) {
  const { itemId } = await ctx.params;
  const id = Number(itemId);
  if (!Number.isInteger(id))
    return Response.json(
      { error: { code: "invalid_item_id", message: "item_id 必须是整数" } },
      { status: 422 }
    );
  const withCat = db.itemWithCategory(id);
  if (!withCat)
    return Response.json(
      { error: { code: "item_not_found", message: "零件不存在" } },
      { status: 404 }
    );
  const view: CatalogViewRow = {
    ...withCat,
    tags: db.tagsOf(id),
  };
  return Response.json({ item: view });
}
