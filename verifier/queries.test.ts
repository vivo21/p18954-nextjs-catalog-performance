import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../server/db";
import { catalogGET, detailGET_, resetDb } from "./helpers";

beforeEach(() => resetDb());

// 语句计数判分口径（TASK.md §5）：
// 数据层每个访问原语 = 生产环境一条 SQL。目录类请求允许 ≤ 12 条
// （给批量 IN、join、预联表留余量）；详情 ≤ 2 条。
// 初始 workspace 实测 2001 / 3 / 201 条，全部超线。

describe("访问模式（拦 N+1）", () => {
  it("n1 目录全量请求的语句数在常数级（≤12）", async () => {
    await catalogGET();
    const used = db.queryCount();
    expect(used).toBeGreaterThan(0);
    expect(used).toBeLessThanOrEqual(12);
  });

  it("n2 详情请求 ≤2 条语句", async () => {
    await detailGET_("4001");
    const used = db.queryCount();
    expect(used).toBeGreaterThan(0);
    expect(used).toBeLessThanOrEqual(2);
  });

  it("n3 检索请求（100 命中）同样常数级（≤12）", async () => {
    await catalogGET({ q: "brake" });
    const used = db.queryCount();
    expect(used).toBeGreaterThan(0);
    expect(used).toBeLessThanOrEqual(12);
  });

  it("n4 计数器真实有效：reload 清零，任何访问都会增长", async () => {
    expect(db.queryCount()).toBe(0);
    db.listCategories();
    expect(db.queryCount()).toBe(1);
    db.tagsOf(4001);
    db.tagsOf(4002);
    expect(db.queryCount()).toBe(3);
  });

  it("n5 连续两次目录请求：第二次的新增语句数同样 ≤12（缓存不得改变 total）", async () => {
    await catalogGET();
    const first = db.queryCount();
    const res2 = await catalogGET();
    const delta = db.queryCount() - first;
    expect(delta).toBeLessThanOrEqual(12);
    const body = await res2.json();
    expect(body.total).toBe(1000);
  });
});
