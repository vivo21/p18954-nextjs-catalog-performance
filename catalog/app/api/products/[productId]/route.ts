import { NextResponse, type NextRequest } from "next/server";
import { getProductById } from "../../../../lib/catalog";
import { resolveTenantFromRequest } from "../../../../lib/tenant";

export const dynamic = "force-dynamic";

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> },
) {
  try {
    const { productId: raw } = await context.params;
    if (!/^\d+$/.test(raw)) {
      return errorResponse(422, "invalid_product_id", "商品 ID 必须是正整数");
    }
    const productId = Number(raw);
    if (!Number.isSafeInteger(productId) || productId < 1) {
      return errorResponse(422, "invalid_product_id", "商品 ID 必须是正整数");
    }
    const item = await getProductById(resolveTenantFromRequest(request), productId);
    if (!item) return errorResponse(404, "product_not_found", "商品不存在");
    return NextResponse.json(item);
  } catch (err) {
    console.error("product detail route failed", err);
    return errorResponse(500, "internal_error", "服务暂时不可用");
  }
}
