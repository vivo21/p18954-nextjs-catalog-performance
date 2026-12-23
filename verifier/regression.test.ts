import { beforeEach, describe, expect, it } from "vitest";
import { catalogGET, detailGET_, jsonOf, resetDb } from "./helpers";

beforeEach(() => resetDb());

describe("既有功能回归", () => {
  it("r1 排序：名称升序、同前缀按 item_id；首尾行确定", async () => {
    const body = await jsonOf(await catalogGET());
    expect(body.items[0].name).toBe("part-0001");
    expect(body.items[0].item_id).toBe(4001);
    expect(body.items[999].item_id).toBe(5000);
    expect(body.items[999].name).toBe("part-1000 brake kit gasket set");
    for (let i = 1; i < body.items.length; i++) {
      const a = body.items[i - 1];
      const b = body.items[i];
      expect(a.name.localeCompare(b.name) || a.item_id - b.item_id).toBeLessThan(0);
    }
  });

  it("r2 检索 gasket 命中 40 行（含兼有关键词的行不重复）", async () => {
    const body = await jsonOf(await catalogGET({ q: "gasket" }));
    expect(body.total).toBe(40);
    const ids = new Set(body.items.map((r: any) => r.item_id));
    expect(ids.size).toBe(40);
  });

  it("r3 关键词与分类过滤组合：brake × c11 命中 17 行", async () => {
    const body = await jsonOf(await catalogGET({ q: "brake", category: "c11" }));
    expect(body.total).toBe(17);
    for (const r of body.items) {
      expect(r.category_id).toBe("c11");
      expect(r.name).toContain("brake kit");
    }
  });

  it("r4 空结果结构正确：total 0、items 空数组，仍是 200", async () => {
    const res = await catalogGET({ q: "no-such-token-zzz" });
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.total).toBe(0);
    expect(body.items).toEqual([]);
  });

  it("r5 价格与库存边界：price 100..50000，stock ≥ 1，全为整数", async () => {
    const body = await jsonOf(await catalogGET());
    for (const r of body.items) {
      expect(Number.isInteger(r.price_cents)).toBe(true);
      expect(r.price_cents).toBeGreaterThanOrEqual(100);
      expect(r.price_cents).toBeLessThanOrEqual(50000);
      expect(Number.isInteger(r.stock)).toBe(true);
      expect(r.stock).toBeGreaterThanOrEqual(1);
    }
  });

  it("r6 详情与列表对同一零件的回显一致（联表字段同源）", async () => {
    const list = await jsonOf(await catalogGET({ q: "part-0025" }));
    const row = list.items.find((r: any) => r.item_id === 4025);
    const detail = (await jsonOf(await detailGET_("4025"))).item;
    expect(detail.name).toBe(row.name);
    expect(detail.category_name).toBe(row.category_name);
    expect(detail.tags).toEqual(row.tags);
    expect(detail.price_cents).toBe(row.price_cents);
  });
});
