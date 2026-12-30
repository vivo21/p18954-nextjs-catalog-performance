import { NextResponse } from "next/server";
import { getPool } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getPool().query("SELECT 1 AS ok");
    return NextResponse.json({ status: "ok", service: "catalog_bench" });
  } catch {
    return NextResponse.json(
      { status: "error", service: "catalog_bench" },
      { status: 503 },
    );
  }
}
