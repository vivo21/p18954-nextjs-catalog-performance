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
   - `q=brake` 250 行 = 501 条；反向第 2 页 = 2001 条；详情 = 3 条。
3. 开启 `log_statement=all`、`log_line_prefix` 含 `%a` 后，用
   `bench.mjs` 的探针记录每次请求前后日志增量：
   - 基线 p95：默认 1150.478ms、检索 276.043ms、反向第 2 页 1079.263ms、
     详情 5.996ms（3 预热 + 20 采样，最近秩 p95）；
   - 基线 Edge 真实挂载：默认 1000 行、检索后 250 行。
4. 结果：契约 12 全过、性能 6 全挂、前端 5 挂，合计 **16 passed / 11 failed**
   （`evidence/baseline-run.txt`）。

## 第 2 轮 · 补索引与分页，SQL 压到常量级

目标：在不破坏 12 条契约的前提下，把列表/检索/反向分页与详情压到 ≤2 条 SQL。

1. 参考解新增 `migrations/001_index.sql`：
   `(tenant_id,status,created_at DESC,id DESC)` 复合索引、
   `(tenant_id,status,category_id,created_at DESC,id DESC)`、
   `products(category_id)`、`lower(name)`、`product_tags(product_id,position)`。
2. `solution-ref` 把 `listProducts()` 改成固定 2 条 SQL：
   `count(*)` + `LEFT JOIN LATERAL (SELECT json_agg(tag ORDER BY position))`，
   `LIMIT/OFFSET` 由数据库完成；详情一条 SQL。
   - 实测：默认/检索/反向均 **2 条**，详情 **1 条**；
     p95 11.303 / 6.249 / 6.083 / 5.250ms。
3. `alt-ref` 走另一条正确路径：侧表 `tag_agg` CTE 预聚合、
   `COUNT(*) OVER()` 单条窗口函数翻页（空页补一条 `count(*)`）、
   `unstable_cache` 缓存分类表。
   - 实测：默认/检索/反向/详情均 **1 条**；
     p95 13.978 / 9.407 / 9.875 / 5.474ms。
4. 新增商品等价性：契约例插入 3 条新商品后期望 `total=1003`、第一页按
   `created_at DESC,id DESC` 出现新行、翻页无重无漏；两套正确实现都通过。

## 第 3 轮 · 挂载行数达标且筛选/竞态不丢结果

目标：把 1000 行 DOM 降到可视窗口，并让搜索防抖、取消与竞态正确。

1. `solution-ref` 前端换 `@tanstack/react-virtual`：视口 396px、行高 36px、
   overscan 3，首屏只发一次 `/api/products?...&perPage=100`；
   输入 150ms 防抖；`AbortController` + 递增序号守卫丢弃迟到响应。
2. `alt-ref` 前端用手动 spacer 窗口 + `scrollTop` 状态，同样 150ms 防抖 +
   `AbortController`，与参考解不共享修复代码。
3. 真实 Edge 挂载（`bench.mjs`）：两解默认/检索后均 **14/14 行**
   （基线 1000/250）；p95 仍 < 900ms；后端 SQL 不变。
4. 前端 9 例（jsdom 功能断言）：虚拟窗口、行序、滚动到底、空态、错误映射、
   防抖、首屏一次、乱序响应不回写、旧请求中断；两解 **9/9**。
5. 三类规避定向验证：
   - `evade-1` 硬编码默认第一页 → `contract-12` 失败（26/27）；
   - `evade-2` 只有默认路径优化 + 只有默认索引 → 检索 501 SQL、
     反向 2001 SQL/p95 超线，挂 `perf-02/03/05`（24/27）；
   - `evade-3` 客户端拉 1000 并全量渲染 → 浏览器 1000/250 行，挂 6 例（21/27）。
6. 最终两套正确实现均 **27 passed**，证据见 `evidence/` 与 `BASELINE.md`。

## 关键决策

- 不保留 V1 的“每方法计一条语句”内存口径：平台没有改口径确认，
  且买家 #6173 明确要求 PG 语句日志、真实挂载行数与 p95。
- 标签侧表初始不建二级索引，是基线除 N+1 之外的真实慢因；
  参考解在 `001_index.sql` 一并补上，evade-2 只建默认排序索引来验证区分度。
- p95 只看墙体耗时、SQL 只看 PostgreSQL 日志，两者与浏览器挂载行数分别独立记录。
