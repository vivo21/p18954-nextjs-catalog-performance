import { db } from "../../../server/db";

/** 分类列表：一条语句。 */
export async function GET() {
  return Response.json({ categories: db.listCategories() });
}
