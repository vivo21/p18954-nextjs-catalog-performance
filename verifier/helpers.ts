import { db, type CatalogViewRow } from "../server/db";
import { GET as catalogGETHandler } from "../app/api/catalog/route";
import { GET as categoriesGET } from "../app/api/categories/route";
import { GET as detailGET } from "../app/api/items/[itemId]/route";

export const BASE = "http://catalog.test";

export function resetDb(): void {
  db.reload();
}

export async function catalogGET(params: Record<string, string> = {}): Promise<Response> {
  const url = new URL("/api/catalog", BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return catalogGETHandler(new Request(url.toString()));
}

export function categoriesGET_(): Promise<Response> {
  return categoriesGET();
}

export function detailGET_(itemId: string): Promise<Response> {
  const url = new URL(`/api/items/${itemId}`, BASE);
  return detailGET(new Request(url.toString()), {
    params: Promise.resolve({ itemId }),
  });
}

export async function jsonOf<T = any>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

/**
 * 给前端用例造一份与接口同构的响应体：
 * 直接取 db 的预联表视图再按接口排序规则排序，与 route 无关，
 * 这样前端用例只考“页面怎么渲染”，不掺后端行为。
 */
export function fullCatalogBody(): { items: CatalogViewRow[]; total: number; ordering: string } {
  const items = [...db.viewCatalog()];
  items.sort((a, b) => a.name.localeCompare(b.name) || a.item_id - b.item_id);
  return { items, total: items.length, ordering: "name_asc,item_id_asc" };
}

export function bodyForNames(names: string[]): { items: CatalogViewRow[]; total: number; ordering: string } {
  const all = new Map(db.viewCatalog().map((r) => [r.name, r]));
  const items = names.map((n) => all.get(n)!).filter(Boolean);
  return { items, total: items.length, ordering: "name_asc,item_id_asc" };
}
