# 18954 · catalog_bench 三轮轨迹（真实 PostgreSQL + 真实浏览器）

> 本文件记录 V2 题包从初始工程到两套正确实现与三类规避的实际构建过程。
> 命令、数值都出自本仓库 `evidence/` 的原始输出；同环境复跑入口是
> `bash verifier/run.sh`。

## 第 1 轮 · 定位 N+1 并建立真实语句日志基线

目标：把 V1 的内存计数换成签约要求的 PostgreSQL 17.6 真实语句日志。

1. `migrations/000_schema.sql` 建 `categories`、`products`、`product_tags`、
   `schema_migrations`；`scripts/seed.mjs` 固定 `SEED=20261223` 生成 4 分类、
   1000 商品、16 缺货、8 无图、24 张自绘 SVG 与侧表标签（初始无二级索引）。
2. 初始 `catalog/lib/catalog.ts` 的 `listProducts()` 先取全量商品，再逐行
   `SELECT` 分类（带多余聚合）与标签，并在 JS 内存里切页：
   - 全量默认页 = `1 + 2×1000 = 2001` 条（日志实测 2001，20 次采样一致）；
   - `q=brake` 250 行 = 501 条；`q=filter&page=3` 250 行 = 501 条；
     分类过滤 250 行 = 501 条；组合过滤 242 行 = 485 条；
     反向第 2 页 = 2001 条；详情 = 3 条。
3. 开启 `log_statement=all`、`log_line_prefix` 含 `%a` 后，用
   `bench.mjs` 的探针记录每次请求前后日志增量：
   - 基线 p95：默认 1096.157ms、`q=brake` 286.859ms、`q=filter&page=3`
     278.496ms、反向第 2 页 1135.767ms、分类 282.377ms、组合 271.837ms、
     详情 5.575ms（3 预热 + 20 采样，最近秩 p95）；
   - 基线 Edge 真实挂载：默认 1000 行、检索后 250 行；浏览器 API 最大响应
     344959 字节。
4. 结果：契约 12 全过、性能 6 全挂、前端 5 挂，合计 **16 passed / 11 failed**
   （`evidence/baseline-run.txt`；运行时 commit `f5d6d6c`，exit 1）。

## 第 2 轮 · 补索引与分页，SQL 压到常量级

目标：在不破坏 12 条契约的前提下，把列表/检索/反向分页与详情压到 ≤2 条 SQL。

1. 参考解新增 `migrations/001_index.sql`：
   `(tenant_id,status,created_at DESC,id DESC)` 复合索引、
   `(tenant_id,status,category_id,created_at DESC,id DESC)`、
   `products(category_id)`、`lower(name)`、`product_tags(product_id,position)`。
2. `solution-ref` 把 `listProducts()` 改成固定 2 条 SQL：
   `count(*)` + `LEFT JOIN LATERAL (SELECT json_agg(tag ORDER BY position))`，
   `LIMIT/OFFSET` 由数据库完成；详情一条 SQL。
   - 实测：7 场景 SQL 2/2/2/2/2/2/1；p95 9.649 / 6.308 / 9.109 /
     6.074 / 6.085 / 6.083 / 4.953ms。
3. `alt-ref` 走另一条正确路径：侧表 `tag_agg` CTE 预聚合、
   `COUNT(*) OVER()` 单条窗口函数翻页（空页补一条 `count(*)`）、
   `unstable_cache` 缓存分类表。
   - 实测：7 场景 SQL 均 **1 条**；p95 12.983 / 8.575 / 10.865 /
     9.991 / 8.33 / 9.84 / 5.295ms。
4. 新增商品等价性：契约例插入 3 条新商品后期望 `total=1003`、第一页按
   `created_at DESC,id DESC` 出现新行、翻页无重无漏；两套正确实现都通过。

## 第 3 轮 · 挂载行数达标且筛选/竞态不丢结果

目标：把 1000 行 DOM 降到可视窗口，并让搜索防抖、取消与竞态正确。

1. `solution-ref` 前端换 `@tanstack/react-virtual`：视口 396px、行高 36px、
   overscan 3，首屏只发一次 `/api/products?...&perPage=100`；
   输入 150ms 防抖；`AbortController` + 递增序号守卫丢弃迟到响应。
2. `alt-ref` 前端用手动 spacer 窗口 + `scrollTop` 状态，同样 150ms 防抖 +
   `AbortController` + 序号守卫。两解的后端查询路线与虚拟化实现不同
   （窗口 SQL/侧表 CTE/`unstable_cache`/手动 spacer vs 2 条 LATERAL SQL/
   TanStack Virtual）；防抖/竞态代码、`001_index.sql` 与公共 helper 共用，
   不宣称“零共享修复代码”。
3. 真实 Edge 挂载（`bench.mjs`）：两解默认/检索后均 **14/14 行**
   （基线 1000/250），两解 API 最大响应均 35109 字节；p95 仍 < 900ms；
   后端 SQL 不变。运行时 commit 上 `solution-ref`（`48a5013`）与
   `alt-ref`（`a1f0e5f`）同环境实跑均为 27/27、exit 0，原始 JSON 为
   `evidence/solution-ref-bench.json` 与 `evidence/alt-ref-bench.json`。
4. 前端 9 例（jsdom 功能断言）：虚拟窗口、行序、滚动到底、空态、错误映射、
   防抖、首屏一次、乱序响应不回写、旧请求中断；两解 **9/9**。
5. 三类规避定向验证（最终 commit 实跑，各自 exit 1）：
   - `evade-1`（`8bb617d`）硬编码默认第一页 → `contract-12` 失败（26/27），
      默认页 PG 日志 0 SQL；
   - `evade-2`（`523edac`）只有默认路径优化 + 只有默认索引 → 两个检索词各
     501 SQL、反向 2001 SQL/p95 1099.708ms、分类 501 SQL、组合 485 SQL，
     挂 `perf-02/03/04/05`（23/27）；
   - `evade-3`（`d69ec7f`）客户端拉 1000 并全量渲染 → 浏览器 1000/250 行、
     API 最大响应 344959 字节，挂 `perf-06` 与前端 5 例（21/27）。
6. 最终两套正确实现均 **27 passed**，证据见 `evidence/` 与 `BASELINE.md`。
   本文件数值均取 2026-12-30 在最终运行时 commit 上的同一轮实跑
   （06:40:16Z–06:48:06Z），原始输出与行号见 `EVIDENCE.md`。
7. 第三轮加固（订单消息 #6173 后复核反哺）：`bench.mjs` 增加第二个检索词、
   分类过滤、组合过滤三个 SQL 场景；`perf.test.mjs` 从 `durationsMs` 重算
   p95、校验 SQL 样本稳定、浏览器响应体与总数/引擎，并加
   `verifier/INTEGRITY.sha256` 保护判分底座；`TASK.md` 同步明确竞态需
   AbortController + 序号守卫、SQL 预算场景与受保护文件。

## 关键决策

- 不保留 V1 的“每方法计一条语句”内存口径：平台没有改口径确认，
  且买家 #6173 明确要求 PG 语句日志、真实挂载行数与 p95。
- 标签侧表初始不建二级索引，是基线除 N+1 之外的真实慢因；
  参考解在 `001_index.sql` 一并补上，evade-2 只建默认排序索引来验证区分度。
- p95 只看墙体耗时、SQL 只看 PostgreSQL 日志，两者与浏览器挂载行数分别独立记录。
