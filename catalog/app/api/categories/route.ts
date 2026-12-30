import { NextResponse } from "next/server";
import { listCategories } from "../../../lib/catalog";
import { jsonError } from "../../../lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ items: await listCategories() });
  } catch (err) {
    console.error("categories route failed", err);
    return jsonError(500, "internal_error", "服务暂时不可用");
  }
}
