import { NextResponse, type NextRequest } from "next/server";
import { categoryExists, listProducts } from "../../../lib/catalog";
import { resolveTenantFromRequest } from "../../../lib/tenant";
import type { SortKey } from "../../../lib/types";

export const dynamic = "force-dynamic";

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const pageRaw = sp.get("page");
    const perPageRaw = sp.get("perPage");
    const sortRaw = sp.get("sort");
    const categoryRaw = sp.get("categoryId");
    const qRaw = sp.get("q");
    const inStockRaw = sp.get("inStock");

    const page = pageRaw === null ? 1 : Number(pageRaw);
    if (!Number.isInteger(page) || page < 1) {
      return errorResponse(422, "invalid_query", "page 必须是正整数");
    }
    const perPage = perPageRaw === null ? 20 : Number(perPageRaw);
    if (!Number.isInteger(perPage) || perPage < 1 || perPage > 1000) {
      return errorResponse(422, "invalid_query", "perPage 必须是 1 到 1000 的整数");
    }
    const sort = (sortRaw ?? "created_desc") as SortKey;
    if (sort !== "created_desc" && sort !== "created_asc") {
      return errorResponse(422, "invalid_query", "sort 只支持 created_desc 或 created_asc");
    }
    let categoryId: number | undefined;
    if (categoryRaw !== null) {
      categoryId = Number(categoryRaw);
      if (!Number.isInteger(categoryId) || categoryId < 1) {
        return errorResponse(422, "invalid_query", "categoryId 必须是正整数");
      }
    }
    let q: string | undefined;
    if (qRaw !== null) {
      const trimmed = qRaw.trim();
      if (trimmed.length > 100) {
        return errorResponse(422, "invalid_query", "q 最长 100 个字符");
      }
      if (trimmed.length > 0) q = trimmed;
    }
    let inStock: boolean | undefined;
    if (inStockRaw !== null && inStockRaw !== "") {
      if (inStockRaw === "1" || inStockRaw === "true") inStock = true;
      else if (inStockRaw === "0" || inStockRaw === "false") inStock = false;
      else return errorResponse(422, "invalid_query", "inStock 只支持 0 或 1");
    }

    const result = await listProducts({
      tenantId: resolveTenantFromRequest(request),
      page,
      perPage,
      sort,
      q,
      categoryId,
      inStock,
    });
    if (categoryId !== undefined && result.total === 0 && !(await categoryExists(categoryId))) {
      return errorResponse(422, "unknown_category", "分类不存在");
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("products route failed", err);
    return errorResponse(500, "internal_error", "服务暂时不可用");
  }
}
