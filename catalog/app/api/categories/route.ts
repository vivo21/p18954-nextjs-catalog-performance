import { NextResponse } from "next/server";
import { listCategories } from "../../../lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ items: await listCategories() });
  } catch (err) {
    console.error("categories route failed", err);
    return NextResponse.json(
      { error: { code: "internal_error", message: "服务暂时不可用" } },
      { status: 500 },
    );
  }
}
