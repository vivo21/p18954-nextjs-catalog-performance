import { beforeEach, describe, expect, it } from "vitest";
import { categoriesGET_, catalogGET, detailGET_, jsonOf, resetDb } from "./helpers";

beforeEach(() => resetDb());

describe("接口契约", () => {
  it("c1 分类表返回 12 个登记分类（c01..c12）", async () => {
    const res = await categoriesGET_();
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.categories).toHaveLength(12);
    expect(body.categories[0]).toEqual({ category_id: "c01", name: "制动系统" });
    expect(body.categories[11].category_id).toBe("c12");
  });

  it("c2 目录全量 1000 行，total 与 items 长度一致", async () => {
    const res = await catalogGET();
    expect(res.status).toBe(200);
    const body = await jsonOf(res);
    expect(body.total).toBe(1000);
    expect(body.items).toHaveLength(1000);
    expect(body.ordering).toBe("name_asc,item_id_asc");
  });

  it("c3 行字段完整：part-0010 的联表字段与派生值正确", async () => {
    const res = await catalogGET({ q: "part-0010" });
    const body = await jsonOf(res);
    const row = body.items.find((r: any) => r.item_id === 4010);
    expect(row).toBeTruthy();
    expect(row.name).toBe("part-0010 brake kit");
    expect(row.category_id).toBe("c11");
    expect(row.category_name).toBe("灯具照明");
    expect(row.tags).toEqual(["aftermarket"]);
    expect(row.price_cents).toBe(29389);
    expect(row.stock).toBe(591);
  });

  it("c4 检索大小写不敏感：q=BRAKE 命中 100 行", async () => {
    const res = await catalogGET({ q: "BRAKE" });
    const body = await jsonOf(res);
    expect(body.total).toBe(100);
    for (const r of body.items) expect(r.name).toContain("brake kit");
  });

  it("c5 分类过滤可用；未知分类 422 unknown_category", async () => {
    const ok = await catalogGET({ category: "c01" });
    expect(ok.status).toBe(200);
    const okBody = await jsonOf(ok);
    expect(okBody.total).toBeGreaterThan(0);
    for (const r of okBody.items) expect(r.category_id).toBe("c01");

    const bad = await catalogGET({ category: "c99" });
    expect(bad.status).toBe(422);
    expect((await jsonOf(bad)).error.code).toBe("unknown_category");
  });

  it("c6 详情：已知零件 200 联表回显；不存在 404；非整数 id 422", async () => {
    const ok = await detailGET_("4010");
    expect(ok.status).toBe(200);
    const item = (await jsonOf(ok)).item;
    expect(item.name).toBe("part-0010 brake kit");
    expect(item.category_name).toBe("灯具照明");
    expect(item.tags).toEqual(["aftermarket"]);

    const nf = await detailGET_("999999");
    expect(nf.status).toBe(404);
    expect((await jsonOf(nf)).error.code).toBe("item_not_found");

    const bad = await detailGET_("abc");
    expect(bad.status).toBe(422);
    expect((await jsonOf(bad)).error.code).toBe("invalid_item_id");
  });
});
