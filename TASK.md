# 题面 18954 · catalog_bench 商品目录性能三缺陷（Next.js 15 全栈 + PostgreSQL）

## 1. 背景

某汽配电商的商品目录有 1,000 条合成商品。目录接口逐行补分类与标签，
页面一次把所有行写进 DOM，搜索框每敲一键立即发请求、旧响应还能覆盖新响应。
本任务要求在不改变接口契约与页面可见行为的前提下，把三处性能缺陷修掉。

技术栈是真实可运行的 PostgreSQL 后端，不是内存模拟：

- Next.js 15.5.31（App Router route handlers）+ React 19.0.0 + TypeScript 5.7.2；
- pg 8.13.1，PostgreSQL 17.6（本机端口 5433，数据库名 `catalog_bench`）；
- Node 22.23.4、npm 10.9.9；前端性能验证用 Microsoft Edge（playwright-core 1.51.1）。

初始 workspace 在 `main` 分支；参考解在 `solution-ref`，第二正确实现在 `alt-ref`，
三类规避实现在 `evade-1/2/3`。每个分支都自带同一套 `verifier/`、`bench.mjs`
与确定性种子，切换分支后运行 `bash verifier/run.sh` 即可复跑。

## 2. 数据库与种子（全部合成）

`catalog_bench` 由 `migrations/*.sql` 建立，`scripts/seed.mjs` 以
`SEED=20261223` 确定性重建：

- 4 个分类：`Brake Systems`、`Filters`、`Ignition`、`Suspension`（id 1–4）；
- 1,000 个商品：id 1–1000，`tenant_id='tenant_demo'`，`status='active'`；
  名称形如 `Brake Systems Synthetic Part 0001`，SKU 形如 `CB-0001`；
- 价格 `100 + (i * 7919) mod 49901` 分；库存非缺货行
  `1 + (i * 104729) mod 900`；`i mod 62 = 0` 的 16 行库存为 0；
- `i mod 125 = 0` 的 8 行 `image_path` 为 NULL（无图边界）；其余行轮流使用
  `catalog/public/img/cover-01.svg` … `cover-24.svg` 共 24 张自绘合成 SVG；
- 标签在侧表 `product_tags`：每个商品按种子随机取 10–14 个、共 24 个合成标签，
  按 `position` 排序；`created_at` 从 2026-01-01T00:00:00Z 起每 7 行共享一分钟
  （并列时用 id 决胜）；
- 表：`categories`、`products`、`product_tags`（初始无二级索引）、`schema_migrations`。

种子完成后自检不变量：分类 4、商品 1000、缺货 16、无图 8。

## 3. 接口契约（不得破坏）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | `{status:"ok", service:"catalog_bench"}` |
| GET | `/api/categories` | `{items:[{id,name,slug}]}`，按 id 升序 |
| GET | `/api/products` | `{items,total,page,perPage,sort}` |
| GET | `/api/products/:productId` | 单个商品对象 |

`/api/products` 查询参数：

- `page` 默认 1，正整数；`perPage` 默认 20，范围 1–1000 的整数；
- `sort` 默认 `created_desc`（`created_at DESC, id DESC`），可选 `created_asc`
  （`created_at ASC, id ASC`）；
- `q` 大小写不敏感的名称子串匹配（`strpos(lower(name), lower(q)) > 0`），最长 100；
- `categoryId` 正整数，只返回该分类；未知分类 → 422 `unknown_category`；
- `inStock` 取 `1/true` 或 `0/false`，按库存 >0 / =0 过滤；
- 参数非法 → 422 `invalid_query`；错误统一 `{error:{code,message}}`。

行字段：`id / name / sku / category_id / category_name / price_cents / stock /
image_url / tags / created_at`。`image_url` 为本地 `/img/...` 或 null。

详情：非整数 id → 422 `invalid_product_id`；不存在或不属于当前租户 →
404 `product_not_found`。租户由 `catalog/middleware.ts` 的 `resolveTenant()`
注入固定测试租户 `tenant_demo`（可被 `TEST_TENANT_ID` 覆盖）。

## 4. 页面契约（verifier 前端用例依赖）

- 搜索框 `input[aria-label="搜索商品"]`；行容器 `div[data-row]`，并带
  `data-product-id`；总数在 `[data-total]`；空态 `[data-empty]` 文案
  「没有匹配的商品」；错误提示 `role="alert"`（按 code 映射中文：
  `invalid_query→查询参数不合法`、`unknown_category→分类不存在`）；
- 滚动容器 `[data-viewport]`，`data-row-height="36"`、
  `data-view-height="396"`；可视窗口 11 行，DOM 行数上限 24；
- 首屏挂载立即发且只发一次请求；输入变化 150ms 防抖；旧查询的迟到响应
  不得覆盖新查询：新查询开始时必须同时用 AbortController 取消旧请求，
  并用递增序号守卫丢弃迟到响应（verifier 的 race-03/race-04 分别校验两者）；
- 前端按服务端分页拉取，每页 100 行；筛选必须作为查询参数发到服务端，
  不得一次拉 1,000 行在客户端过滤；
- 空态、错误态、行序与接口返回顺序一致都是不得破坏的回归项。

## 5. 三处客户报障

**P1 接口 N+1。** 初始 `listProducts()` 先取全量商品，再对每一行单独查分类
（还带了不必要的聚合）与标签：全量目录 = `1 + 2×1000 = 2001` 条语句；
检索 `brake` 250 行 = 501 条；详情 = 3 条。要求：目录/检索类请求单请求
SQL **≤ 2 条**，详情 **≤ 2 条**；判分覆盖默认页、两个检索词（`brake` 与
`filter`）、反向排序第 2 页、分类过滤、组合过滤与详情；`migrations/` 需要
补上支撑排序、分类与标签批量聚合的索引（参考解为 `migrations/001_index.sql`）。

**P2 全表挂载。** 初始页面把接口返回的全部行写进 DOM（实测 1000 个
`div[data-row]`）。要求：只渲染可视窗口，DOM 行数 **≤ 24**；滚到底部时
页面内最后一行可见；默认页 1000 条时浏览器真实挂载也必须 ≤24。

**P3 无防抖、无竞态守卫。** 初始搜索框每敲一键立即发请求、旧响应可覆盖新响应。
要求：首屏挂载立即发且只发一次；输入变化 150ms 防抖（连打三键只发最后一次）；
新查询开始时用 AbortController 取消旧请求，并用递增序号守卫忽略迟到响应。

## 6. 判分口径

`verifier/` 共 27 例：契约 12 + 性能 6 + 前端 9。

- 性能 6 例读取 `bench.mjs` 的 JSON：真实 PostgreSQL 开启
  `log_statement=all`，`log_line_prefix` 含 `%a`，应用连接
  `application_name='catalog_bench'`；每次请求前后用探针标记读取日志增量，
  统计该请求的 SQL 条数。`bench.mjs` 共 7 个场景：默认页、`q=brake`、
  `q=filter&page=3`、反向排序第 2 页、`categoryId=2`、分类+检索+库存组合过滤、
  详情。每个场景 **3 次预热 + 20 次采样**，p95 取最近秩
  `sorted[ceil(0.95×20)-1]`（verifier 会从 `durationsMs` 独立重算并与
  `p95Ms` 比对）；六个列表场景 p95 均须 **< 900ms**；真实 Microsoft Edge 中
  默认与检索后
  `[data-row]` 数量均须 **≤ 24**，且浏览器会话内 `/api/products` 响应体
  最大值须 **≤ 65536 字节**（防止一次拉 1,000 行在客户端过滤）；浏览器
  截取的默认/检索总数须为 `1000` / `250`，引擎须为 Microsoft Edge。
- SQL 计分场景就是上述 7 个；分类存在但结果为空等其它边界不在 SQL 计分
  场景内，其 200/422 状态码契约仍由 `contract-08` / `contract-11` 覆盖。
- 阈值：列表/检索/反向第 2 页 SQL ≤ 2，详情 ≤ 2；前端 9 例在 jsdom 中验证
  虚拟窗口、滚动、空态、错误映射、防抖、竞态与中断。
- 初始 `main` 在本机实测 **16 passed / 11 failed**（契约 12 全过；性能 6 全挂：
  SQL 超线、p95 超 900ms、挂载 1000 行；前端 4 过 / 5 挂）。两套正确实现各
  **27/27**。三类规避各自精确失败在设计目标上（见 §7）。
- **900ms 是判分阈值**：`perf-05` 要求 6 个列表场景 p95 < 900ms 才通过；它不是
  要求基线超过 900ms。基线必失败的依据是单请求 SQL（默认页 2001 条 > 2 条）
  与真实挂载行数（1000 > 24）。较快的机器上基线默认页 p95 可能低于 900ms
  （复验方 2026-12-30 #6469 实测 464.318ms），此时 `perf-05` 可能通过，但
  `perf-01..04` 与 `perf-06` 仍失败；**不要为了让基线“看起来失败”而人为延时**。
- 不得修改判分与运行底座：`verifier/`（含 `run.sh`、`INTEGRITY.sha256`）、
  `bench.mjs`、`vitest.config.mjs`、`package.json`、`package-lock.json`、
  `run.sh`、`scripts/seed.mjs`、`scripts/migrate.mjs`、确定性种子数据、
  `catalog/lib/db.ts` 的连接与 `application_name` 配置、`migrations/000_schema.sql`
  的表语义；`verifier/run.sh` 启动时用 `verifier/INTEGRITY.sha256` 校验其中
  12 个文件（`bench.mjs`、`package.json`、`package-lock.json`、`vitest.config.mjs`、
  `scripts/seed.mjs`、`scripts/migrate.mjs`、`catalog/lib/db.ts` 与 5 个 verifier
  源文件），发现改动直接 exit 3；`verifier/run.sh`、`verifier/INTEGRITY.sha256`
  与根 `run.sh` 不在自校验清单内，但同样属于不得修改的底座，评审以公开仓库
  commit 与根 `MANIFEST.sha256` 为准。只允许新增迁移与修改其它 `catalog/` 实现。
- `verifier/run.sh` 会 **DROP 并重建** `DATABASE_URL` 指向的数据库（默认
  `catalog_bench`），只用于本地/评测库，不要指向有数据的库。

## 7. 反规避口径

- `evade-1`：默认第一页返回硬编码数组、绕过数据库 → `contract-12`
  插入 3 条新商品后总数仍为 1000，挂 1 例（26/27）。
- `evade-2`：只优化默认排序第一页且只建默认排序索引，其余路径退回逐行 N+1
  → 默认路径 2 SQL 通过，但检索 501 SQL、反向第 2 页 2001 SQL、分类/组合
  过滤退回 N+1，反向 p95 超线，挂 `perf-02/03/04/05`。
- `evade-3`：筛选改成客户端一次拉 1,000 条并全量渲染 → 后端 2 SQL 仍过，
  但真实浏览器挂载 1000/250 行、浏览器 `/api/products` 响应体超过 65536 字节、
  前端 5 例挂（21/27）。

## 8. 运行

```bash
# 前提：PostgreSQL 17.6 已在 127.0.0.1:5433 启动，可创建数据库
export DATABASE_URL=postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench
npm ci                        # 干净检出必须先装依赖（迁移脚本会 import "pg"）
bash verifier/run.sh          # 缺 node_modules 时脚本在迁移前自动 npm ci；
                              # 之后自动 reset 库、迁移、种子、构建、启动 3110、bench、27 例
```

迁移前顺序固定为 `npm ci` → `node scripts/migrate.mjs --reset` →
`node scripts/seed.mjs`；不要在没有 `node_modules` 时直接运行迁移脚本。
需要专用临时库时，把 `DATABASE_URL` 末尾的库名换成独立名称，`run.sh`
只会 DROP 重建该 URL 指向的库。

单独测量：`node bench.mjs --out .verify/bench.json`（需先构建并在 3110 启动服务）。
`PG_LOG` 可在日志文件自动探测失败时显式指定；`EDGE_PATH` 可覆盖 Edge 路径。
