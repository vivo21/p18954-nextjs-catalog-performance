# 题面 18954 · 零件目录性能三缺陷：接口 N+1 / 全表挂载 / 无防抖无竞态（Next.js 全栈）

## 1. 背景

某汽配电商的零件目录（1000 行种子数据）从列表接口到页面一路变慢：
接口在数据层打出 2001 条语句、页面把全部行塞进 DOM、搜索框每敲一键发一次请求
且旧响应能覆盖新响应。Next.js 15（App Router route handlers）+ React 19，
数据层 `server/db.ts` 是进程内单例：**每个公开方法 = 生产环境里一条 SQL 语句**，
`queryCount()` 是语句计数器——判分看“访问模式”而不是毫秒数，
因为毫秒在 CI 上抖动，而“1000 行目录发了 2001 条语句”是可复现的硬事实。

初始 workspace 已可运行：`npm ci && npm run dev`（或 `npm run build && npm start`），
页面在 `/`。种子数据由 `SEED=20261224` 完全确定：1000 行零件
（`item_id` 4001–5000，名称 `part-0001`…`part-1000`，`brake kit` 挂 100 行、
`gasket set` 挂 40 行、兼有 20 行）、12 个分类（c01–c12）、6 组标签集合。
价格 `((i×7919) mod 49901)+100`、库存 `((i×104729) mod 900)+1`，全部当场可复算。

## 2. 接口契约（不得破坏）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/categories` | 12 个登记分类 |
| GET | `/api/catalog?q=&category=` | 目录列表，排序 `name_asc,item_id_asc`，回显 `total / ordering` |
| GET | `/api/items/:itemId` | 详情（同一联表视图回显） |

- `q` 大小写不敏感（按 `name` 做 `LIKE %needle%`，needle 已小写）；
- `category` 未知 → `422 unknown_category`；
- `itemId` 非整数 → `422 invalid_item_id`；不存在 → `404 item_not_found`；
- 错误统一 `{ error: { code, message } }`；
- 行字段：`item_id / name / category_id / category_name / price_cents / stock / tags`。

页面契约（verifier 前端用例依赖）：搜索框 `aria-label="搜索零件"`；
行容器 `div[data-row]`；总数在 `[data-total]`；空态在 `[data-empty]`（文案
「没有匹配的零件」）；错误提示在 `role="alert"`（按 code 映射中文）；
滚动容器 `[data-viewport]`，`data-row-height="36"`、`data-view-height="396"`。

## 3. 客户报障（要修的三处）

**P1 接口 N+1。** 目录接口对每行分别取分类与标签：全量 1000 行 =
`1 + 2×1000 = 2001` 条语句；检索 100 命中 = 201 条；详情 = 3 条。
要求：目录/检索类请求语句数 **≤ 12**（给批量 IN、联表、预联表视图留余量），
详情 **≤ 2**；连续第二次目录请求新增语句数同样 ≤ 12，且 `total` 不变
（不许用缓存改写结果，缓存只许少发语句）。

**P2 全表挂载。** 页面把接口返回的全部行写进 DOM（实测 1000 个 `div[data-row]`），
滚动卡顿。要求：只渲染可视窗口——视口 396px / 行高 36px = 11 行可视，
DOM 行数 **≤ 24**；滚到底部 `part-1000` 必须进入窗口，滚回顶部窗口起点回到
`part-0001`；窗口内行序必须与接口回显顺序一致，不得重排。

**P3 无防抖、无竞态守卫。** 搜索框每敲一键立即发请求；任何先回来的响应都可能
被后回来的旧响应覆盖。要求：首屏挂载**立即**发且只发一次请求；输入变化 **250ms**
防抖（连打三键只发最后一次输入）；旧查询的迟到响应不得覆盖新查询的结果。

## 4. 判分口径

`verifier/` 共 27 例：契约 6 + 回归 6 + 访问模式（语句数）5 + 前端 10。

- 初始 workspace：恰好 **8 failed / 19 passed**（挂 n1/n2/n3/n5 + w1/w2/w4/w6，
  正是三处报障对应案例；n4 是计数器自检，恒过）。
- 修复后：27/27。
- verifier 只依赖 route handler 签名、`db.reload()/queryCount()` 测试夹具、
  接口回显结构与页面契约属性；不依赖任何特定修复结构。
  **不得修改 verifier/ 与 server/db.ts 的计数器语义。**
- 反例口径：三类“假修复”各精确挂 1 例——
  只批量化浏览路径、检索仍逐行（挂 n3）；固定渲染前 24 行、滚动不翻页（挂 w2）；
  只加防抖、不做竞态守卫（挂 w6）。见 `evidence/evasion/`。
- 语句数口径以 `db.queryCount()` 为准，阈值见上文；毫秒与时延不参与判分。

## 5. 交付物与分支模型见 README.md；证据清单见 EVIDENCE.md。
