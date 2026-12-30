# EVIDENCE · 18954 V2 验证记录（订单消息 #6173 后按竞标原口径重建）

本文件逐条给出**命令、期望、实际输出与原始文件行号**。所有原始输出在
`evidence/` 中逐字保存；每个分支的运行时 HEAD 写在该分支运行记录第 1 行。
复现入口：`export DATABASE_URL=postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench`
后在该分支执行 `bash verifier/run.sh`（干净检出无 `node_modules` 时脚本会在
迁移前自动 `npm ci`；也可先手动 `npm ci`，见 #6469 的 §9）。

## 1. 环境与种子

- 命令：`node -v`、`npm -v`、`node scripts/migrate.mjs --reset`、
  `node scripts/seed.mjs`、`SHOW log_statement` 等（原文见
  `evidence/versions.txt`、`evidence/seed.txt`）。
- 期望：Node 22.23.4 / npm 10.9.9；PostgreSQL 17.6；`log_statement=all`、
  `log_line_prefix` 含 `%a`、`logging_collector=on`；
  seed 自检 4 分类 / 1000 商品 / 16 缺货 / 8 无图。
- 实际：`node=v22.23.4`、`npm=10.9.9`、`server_version=17.6`、
  `log_statement=all`、`logging_collector=on`、`log_line_prefix=%m [%p] %a `；
  seed 输出 `{"seed":20261223,"tenant":"tenant_demo","categories":4,
  "products":1000,"out_of_stock":16,"no_image":8,"tags":11988}`
  （`evidence/seed.txt:5`，各分支运行记录第 12/13 行同值）。
- 六个分支运行前都执行 `DROP DATABASE catalog_bench` 再迁移 + 种子：
  `evidence/*-run.txt` 的 `== migrate ==` 段显示 `reset database catalog_bench`。
- `verifier/run.sh` 最先执行 `sha256sum -c verifier/INTEGRITY.sha256 --quiet`，
  六个分支的 run 记录均出现 `== integrity: protected harness files ==` 且无失败；
  本机手工复跑 `sha256sum -c verifier/INTEGRITY.sha256 --quiet` 得
  `INTEGRITY_RC=0`。

## 2. 基线 `main`（f5d6d6c，运行时 commit）

- 命令：`git checkout main && bash verifier/run.sh`（记录：
  `evidence/baseline-run.txt`；`=== branch main commit f5d6d6c...` 在第 1 行）。
- 期望（本机）：契约 12 全过；性能 6 全挂（SQL 超线、p95 超 900ms、浏览器挂载
  1000/250 超 24、API 响应 344959 > 65536）；前端 5 挂；合计 16 过 / 11 挂。
  快机上基线默认页 p95 可能 < 900ms 而使 `perf-05` 通过，但 `perf-01..04/06`
  仍因 SQL 与挂载断言失败（见 §9）。
- 实际：`Tests 11 failed | 16 passed (27)`（`evidence/baseline-run.txt:235`）；
  `=== run exit=1 ===`（第 240 行）。
- `bench.mjs` 原始 JSON（`evidence/baseline-bench.json`，7 场景顺序见
  `BASELINE.md`）：`sqlCount` = 2001 / 501 / 501 / 2001 / 501 / 485 / 3
  （18 / 74 / 130 / 186 / 242 / 298 / 354 行）；`p95Ms` = 1096.157 /
  286.859 / 278.496 / 1135.767 / 282.377 / 271.837 / 5.575
  （44 / 100 / 156 / 212 / 268 / 324 / 380 行）；Edge `rowsDefault=1000`、
  `rowsFiltered=250`（412 / 414 行）；`maxApiResponseBytes=344959`（428 行）。
- 截图：`evidence/browser-baseline.png`（1280×900，sha256 记录在
  `MANIFEST.sha256`）。

## 3. 参考解 `solution-ref`（48a5013，运行时 commit）

- 命令：`git checkout solution-ref && bash verifier/run.sh`
  （`evidence/solution-ref-run.txt`）。
- 期望：27 例全过；6 个列表场景 SQL ≤2、详情 ≤2；p95 < 900ms；
  Edge 挂载 ≤24、总数 1000/250、API 最大响应 ≤65536；exit 0。
- 实际：`Tests 27 passed (27)`（`evidence/solution-ref-run.txt:87`）、
  `=== run exit=0 ===`（第 92 行）。
- 原始 JSON（`evidence/solution-ref-bench.json`）：`sqlCount` = 2 / 2 / 2 /
  2 / 2 / 2 / 1；`p95Ms` = 9.649 / 6.308 / 9.109 / 6.074 / 6.085 / 6.083 /
  4.953；Edge `rowsDefault=14`、`rowsFiltered=14`（412 / 414 行）；
  `maxApiResponseBytes=35109`（428 行）。
- 实现路径：`catalog/lib/catalog.ts` 改为 `count(*)` + `LEFT JOIN LATERAL`
  聚合两条 SQL 并下沉 `LIMIT/OFFSET`；`migrations/001_index.sql` 补复合索引、
  category 索引、`lower(name)` 索引与 `product_tags(product_id, position)` 索引；
  `catalog/components/ProductTable.tsx` 使用 TanStack Virtual、150ms 防抖、
  AbortController + 序号守卫（源码在 `solution-ref` 分支）。

## 4. 第二实现 `alt-ref`（a1f0e5f，运行时 commit）

- 命令：`git checkout alt-ref && bash verifier/run.sh`
  （`evidence/alt-ref-run.txt`）。
- 期望：同一 27 例全过；exit 0；SQL ≤2；p95 < 900ms；Edge 挂载 ≤24、
  总数 1000/250、API 最大响应 ≤65536。
- 实际：`Tests 27 passed (27)`（`evidence/alt-ref-run.txt:87`）、
  `=== run exit=0 ===`（第 92 行）。
- 原始 JSON（`evidence/alt-ref-bench.json`）：`sqlCount` 7 场景全为 1；
  `p95Ms` = 12.983 / 8.575 / 10.865 / 9.991 / 8.33 / 9.84 / 5.295；
  Edge `rowsDefault=14`、`rowsFiltered=14`（412 / 414 行）；
  `maxApiResponseBytes=35109`（428 行）。
- 实现路径：`catalog/lib/catalog.ts` 用侧表 `tag_agg` CTE + `COUNT(*) OVER()`
  单条窗口 SQL 翻页（空页回退 `count(*)`）、`unstable_cache` 缓存分类；
  前端用手动 spacer 窗口，替代参考解的 TanStack Virtual。
- 与参考解的关系（如实表述）：两套实现**后端查询路线与虚拟化实现不同**
  （2 条 LATERAL SQL + TanStack Virtual vs 单条窗口 SQL + 手动 spacer +
  `unstable_cache`）；**防抖/竞态守卫代码、同一份 `001_index.sql` 与
  `buildWhere`/`toDto` 等公共骨架共用**，不声称“零共享修复代码”。

## 5. 三类规避

每类规避补丁在 `evidence/evasion/`，以 `solution-ref` 为基线可 `git apply`。

| 规避 | 命令 / 原始输出 | 期望失败 | 实际 |
| --- | --- | --- | --- |
| `evade-1` 硬编码第一页 | `git checkout evade-1 && bash verifier/run.sh`；`evidence/evasion/evasion-1-run.txt` | `contract-12` 新插入 3 行后仍返回 1000 | `Tests 1 failed \| 26 passed (27)`（109 行），exit 1（114 行）；默认页 PG 日志 `sqlCount=0`（`evasion-1-bench.json:18`），其余场景 2/2/2/2/2/1；API 响应 35109 字节 |
| `evade-2` 只优化默认排序第一页 + 只建默认索引 | `git checkout evade-2 && bash verifier/run.sh`；`evidence/evasion/evasion-2-run.txt` | `perf-02/03/04/05` 失败 | `Tests 4 failed \| 23 passed (27)`（141 行），exit 1（146 行）；检索 501 SQL（`evasion-2-bench.json:74`）、第二个检索词 501（130 行）、反向 2001（186 行）/p95 1099.708ms（212 行）、分类 501（242 行）、组合 485（298 行） |
| `evade-3` 客户端一次拉 1000 并全量渲染 | `git checkout evade-3 && bash verifier/run.sh`；`evidence/evasion/evasion-3-run.txt` | `perf-06` + 前端 5 例失败 | `Tests 6 failed \| 21 passed (27)`（422 行），exit 1（427 行）；Edge 挂载 1000/250（`evasion-3-bench.json:412/414`）、API 最大响应 344959（423 行）；后端 7 场景 2/2/2/2/2/2/1 仍过 |

失败例的完整清单与逐例断言输出见对应 `*-run.txt`；`evade-3` 的失败例为
`perf-06`、`debounce-01`、`race-03`、`race-04`、`virtual-01`、`virtual-03`。

## 6. 判分口径、阈值与加固

- `bench.mjs`：真实 PostgreSQL 日志计数，不依赖进程内方法调用计数。
  连接池 `application_name='catalog_bench'`（`catalog/lib/db.ts:15`），
  `log_line_prefix` 必须含 `%a`、`log_statement` 必须为 `all`，否则脚本显式报错；
  `countStatements()` 只统计 `catalog_bench` 的 `statement/execute` 行；
  `p95()` 使用最近秩 `sorted[ceil(0.95*n)-1]`；7 个场景各 3 次预热 + 20 次采样；
  探针用 64KB 日志尾部检查 nonce（避免每次读取整份日志），SQL 统计仍从
  `startSize` 读到 EOF；浏览器挂载与 API 响应字节由 Edge（playwright-core）
  真实网络响应与 DOM `[data-row]` 计数得到。
- `verifier/perf.test.mjs` 共 6 例（27 例总数不变）：
  - `perf-01`：默认页 `sqlCount ≤2`；
  - `perf-02`：两个检索词（`q=brake`、`q=filter&page=3`）`sqlCount ≤2`；
  - `perf-03`：反向排序第 2 页、分类过滤 `sqlCount ≤2`；
  - `perf-04`：详情、组合过滤 `sqlCount ≤2`；
  - `perf-05`：`meta.warmup=3`、`meta.samples=20`、6 个列表场景各 20 个
    `durationsMs`/`sqlCounts`、`sqlCountStable=true`、SQL 样本全等、
    **从 `durationsMs` 重算 p95 必须等于 `p95Ms`**、6 个列表场景 p95 < 900ms；
  - `perf-06`：Edge 引擎、默认/检索挂载行数 >0 且 ≤24、浏览器总数
    `1000`/`250`、`maxApiResponseBytes` 为数字、>0 且 ≤65536。
- `verifier/run.sh` 受保护文件校验：`verifier/INTEGRITY.sha256` 覆盖
  `bench.mjs`、`package.json`、`package-lock.json`、`vitest.config.mjs`、
  `scripts/seed.mjs`、`scripts/migrate.mjs`、`catalog/lib/db.ts` 与 5 个
  verifier 源文件；`sha256sum -c` 失败 exit 3。`TASK.md §6` 明确这些文件
  与 `run.sh`、verifier 不可修改；判分用的 verifier/bench 应以公开仓库
  受保护版本为准。
- `verifier/product_contract.test.mjs`：12 例契约，用 PostgreSQL 直接查 oracle
  对照行序、字段、翻页、大小写、组合筛选、422/404、租户隔离、插入 3 行后
  total=1003 且无重无漏。
- `verifier/table_virtual.test.jsx` + `verifier/filter_debounce.test.jsx`：
  9 例 jsdom 功能/交互断言（虚拟窗口、行序、滚动到底、空态、中文错误映射、
  150ms 防抖、首屏只一次请求、乱序响应不回写、旧请求被 abort、perPage≤100）。
  jsdom 不再承担“真实挂载行数”的判分；真实挂载由 `perf-06` + `bench.mjs`
  的 Edge 计数负责。
- 判分场景范围：`TASK.md §5/§6` 明确 SQL 预算判分覆盖默认页、两个检索词、
  反向第 2 页、分类过滤、组合过滤与详情；分类存在但结果为空时路由会额外做
  一次 `categoryExists` 查询（参考解 3 条），该边界不在 SQL 计分场景内，
  其 200/422 契约由 `contract-08`/`contract-11` 覆盖。

## 7. 判分器独立复核

- 记录文件：`INDEPENDENT_REVIEW.md`。角色、日期、复核对象 commit、范围、
  重算结果、发现与结论均在该文件。
- 明确标注：本次独立复核是**独立 AI 子代理复核**（未参与实现、独立上下文，
  逐文件审阅 + 独立重算 p95/从 PostgreSQL 日志重数 SQL + 静态/运行检查），
  **不是具名人类工程师复核或签字**。平台 AC3 要求“verifier 由工程师独立
  设计复核”，该条的人工部分仍需真人工程师独立复核后在平台或验收记录签字；
  本包不伪造。

## 8. MANIFEST、补丁复现与全新克隆

- `MANIFEST.sha256`：覆盖仓库根目录全部交付文件（不含清单自身），
  `sha256sum -c MANIFEST.sha256` 应全部 `OK`。
- `verifier/MANIFEST.sha256`：只覆盖 `verifier/` 下文件（不含清单自身），
  `sha256sum -c verifier/MANIFEST.sha256` 应全部 `OK`。
- 补丁复现：在每个分支的**运行时 commit** 上用临时 worktree 应用
  `solution/perf.patch`（`main@f5d6d6c`）→ 树
  `634e1939897bb3b793ff8ad80b36710b88e2ae86` = `solution-ref@48a5013^{tree}`；
  `alt/perf.patch`（`main@f5d6d6c`）→ 树
  `bddfaf33bcca72a9060113809a98b6fd21c6e6f9` = `alt-ref@a1f0e5f^{tree}`；
  `evidence/evasion/evasion-{1,2,3}-*.patch`（基于 `solution-ref@48a5013`）→ 树
  `a16c7231ab131636d35c5b2cffbc9c3a8623975f` /
  `84385250c24981cb416d440d36d47b6716015c21` /
  `f297540378c14a050847c235c9e8124aebbcfa2f`，分别等于 `evade-1@8bb617d` /
  `evade-2@523edac` / `evade-3@d69ec7f` 的树（`git write-tree` 与
  `git rev-parse <branch>^{tree}` 逐字相同）。这些运行时 commit 之后只追加文档、
  证据、补丁与独立复核记录，因此当前分支 HEAD 的树哈希已包含该追加，不再等于上列
  树哈希；判分运行与补丁复现以表中固定的运行时 commit 为准。
- 全新克隆：`evidence/fresh-clone.txt` 记录从公开仓库
  `https://github.com/vivo21/p18954-nextjs-catalog-performance` 匿名 clone（无
  token、无部署密钥）后执行 `npm ci`（exit 0）与 `bash verifier/run.sh` 的原始输出
  与退出码：`main@610b1c1` 16 passed / 11 failed，exit 1；`solution-ref@8886b24`
  27 passed，exit 0；`alt-ref@b45068d` 27 passed，exit 0。这三个 commit 是
  fresh-clone 复跑时的分支 HEAD（该次推送之后只追加本证据与校验清单，未再改判分代码）。
- （#6469 补充）上面的 `fresh-clone.txt` 是早先“先 npm ci 再 run”的记录，作为
  历史证据保留。为回应 #6469 指出的“干净检出直接 `bash verifier/run.sh` 会在
  迁移处失败”，本轮修复提交已把 `npm ci` 移到迁移前，并新增
  `evidence/clean-checkout-no-node-modules.txt` 记录三个独立干净克隆、运行前无
  `node_modules`、专用临时库直接运行的结果（见 §9）。

## 9. 订单消息 #6469：无 node_modules 干净检出复验与 900ms 阈值

- 修复提交（2026-12-30 fast-forward 推送）：`main`
  `803c978ad5d4e6fbc035e06db7bfd5d5d7ae3863`、`solution-ref`
  `b6d489083cf4dda1dc98b46ac2b34c8027358fc8`、`alt-ref`
  `59ded7bccba2fde00d1c7effb65c4358c7acb262`（`verifier/run.sh` 中 `npm ci`
  已在 `migrate` 之前；`evade-1/2/3` 同内容修复提交
  `42b329ec2e40ed03c7800207528d22963542734c` /
  `247d3447501f926bc3952bef4b08aa7b4e523fed` /
  `fff0d91254271484568e08c3331ca417569c8d9a`）。
- 克隆与前置检查：每个分支独立匿名全新克隆
  （`git -c credential.helper= clone --branch <branch> https://github.com/vivo21/p18954-nextjs-catalog-performance.git`，
  `GIT_TERMINAL_PROMPT=0`，无 token、无部署密钥）；运行前确认无 `node_modules`
  （每个 run 记录第 2 行 `node_modules exists before run: no`）。
- 专用临时库：`DATABASE_URL` 的库名为 `catalog_bench_clean_6469`；`run.sh`
  只 DROP/reset 该 URL 指向的库。
- 命令：设置上述 `DATABASE_URL` 后直接 `bash verifier/run.sh`（没有预先
  `npm ci`）。三个日志都在 `== migrate ==` 之前打印
  `== npm ci (node_modules missing; install before migrate) ==`。
- 实际：
  - `main`：`Tests  11 failed | 16 passed (27)`，exit 1；SQL
    2001/501/501/2001/501/485/3；p95 1566.031/353.048/315.719/1477.366/
    322.003/328.618/7.731 ms；Edge 挂载 1000/250；API 最大响应 344959 字节。
  - `solution-ref`：`Tests  27 passed (27)`，exit 0；SQL 2/2/2/2/2/2/1；
    p95 11.208/7.988/12.688/7.916/6.113/6.266/5.585 ms；Edge 挂载 14/14；
    API 最大响应 35109 字节。
  - `alt-ref`：`Tests  27 passed (27)`，exit 0；SQL 1/1/1/1/1/1/1；
    p95 16.108/15.773/11.195/14.109/10.211/12.438/5.247 ms；Edge 挂载 14/14；
    API 最大响应 35109 字节。
- 原始输出：`evidence/clean-checkout-no-node-modules.txt`（三份完整日志）；
  bench JSON：`evidence/clean-checkout-{main,solution-ref,alt-ref}-bench.json`。
- 900ms 阈值：它是 `perf-05` 的通过阈值（6 个列表场景 p95 < 900ms 才通过），
  不是要求基线超过 900ms。复验方本机基线默认页 P95 464.318ms 时，2001 条 SQL
  与挂载 1000 行仍令 `perf-01..04/06` 失败；不人为延时，判分口径未改。
- AC3 独立工程师复核：本轮未新增真人复核记录；`INDEPENDENT_REVIEW.md` 仍是
  独立 AI 复核（非人类签字）。真人工程师复核仍待人工，本包不伪造。
