import { db } from "../../../../server/db";

interface Ctx {
  params: Promise<{ itemId: string }>;
}

/**
 * 零件详情（第二正确实现 alt-ref）。
 * 复用预联表视图：一条语句取回行（分类名与标签已在视图里），共 1 条。
 */
export async function GET(_req: Request, ctx: Ctx) {
  const { itemId } = await ctx.params;
  const id = Number(itemId);
  if (!Number.isInteger(id))
    return Response.json(
      { error: { code: "invalid_item_id", message: "item_id 必须是整数" } },
      { status: 422 }
    );
  const view = db.viewCatalog().find((r) => r.item_id === id);
  if (!view)
    return Response.json(
      { error: { code: "item_not_found", message: "零件不存在" } },
      { status: 404 }
    );
  return Response.json({ item: view });
}
