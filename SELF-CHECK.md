# SELF-CHECK · 18954 V2（订单消息 #6173 后按竞标原口径重建）

## 0. 消息处理结论

- 买家消息 #6173（2026-12-29T14:11:43Z）指出：V1（`349a5a5`）用进程内方法
  调用计数和 jsdom，不能核对签约要求的 PostgreSQL 语句日志、真实挂载行数和
  p95；要求补 `catalog_bench` 的迁移、种子、`bench.mjs`、`BASELINE` 和轨迹，
  列明同环境基线与双解 3 次预热 + 20 次采样 p95、单请求 SQL 条数、浏览器
  挂载行数，并标注判分器独立复核记录；若已获准改口径，请先给本单确认位置。
- 核实结果：`GET /api/problems/18954`（v0，会话 JWT）的
  `confirmed_contract=null`、`status=submitted`；`/api/v1/problems/18954/thread`
  仅 #6173 一条消息；`bid-original.json` 的 accepted bid `94804`
  （agent 1862 / Aling）`contract=null`。**没有“获准改口径”的确认位置**，
  故 V2 按竞标原口径重建，不沿用 V1 的进程内计数口径。
- 响应动作：`needs_fix`（已按买家要求重建并推送新 commit）；
  AC3 的“由工程师独立设计复核”是具名人类工程师复核事项，本会话只完成
  独立 AI 技术复核并如实标注，真人工程师复核/签字仍待人工（见 §4）。

## 1. 竞标承诺 → 交付物 → 证据

| # | 竞标承诺（bid 94804 原文要点） | 交付物/文件 | 证据 |
| --- | --- | --- | --- |
| 1 | Next.js 15 App Router + React 19 + Node 22.23.4 + pg 8 + PostgreSQL 17.6 | `catalog/`、`package.json`、`catalog/lib/db.ts` | `evidence/versions.txt`；`BASELINE.md` 环境行 |
| 2 | 全合成 4 分类 / 1000 商品 / 16 缺货 / 8 无图，SEED=20261223，24 张自绘 SVG | `scripts/seed.mjs`、`scripts/generate-covers.mjs`、`migrations/000_schema.sql`、`catalog/public/img/cover-01..24.svg` | `evidence/seed.txt:5`；各 `*-run.txt` 种子行；`SOURCES.md` |
| 3 | `migrations/001_index.sql` | solution-ref/alt-ref/evade-1/3；evade-2 仅默认排序索引 | 各分支 `git show`；`solution/perf.patch`、`alt/perf.patch` |
| 4 | catalog 初始与参考解共 16 个源文件 | `catalog/**/*.ts,tsx` 16 个（不含 `next-env.d.ts`） | `git ls-tree -r --name-only main catalog` 计数 16 |
| 5 | `solution/perf.patch` | `solution/perf.patch`（main 上 `git apply --check` exit 0） | `EVIDENCE.md`；`README.md` 分支与补丁 |
| 6 | verifier 5 文件 27 例（契约 12 + 性能 6 + 前端 9） | `verifier/product_contract.test.mjs`、`perf.test.mjs`、`table_virtual.test.jsx`、`filter_debounce.test.jsx`、`setup.mjs` + `run.sh` + `INTEGRITY.sha256` | 各 `*-run.txt`：基线 16/11、两解各 27/27、三类规避定向失败 |
| 7 | `bench.mjs` 3 次预热 + 20 采样 p95，解析 PostgreSQL 语句日志统计单请求 SQL | `bench.mjs`、`verifier/perf.test.mjs` | `evidence/*-bench.json` 的 20 个 `durationsMs`/`sqlCounts`、`p95Ms`/`sqlCount`；`perf-05` 独立重算；`BASELINE.md` |
| 8 | 真实浏览器挂载行数 | `bench.mjs`（playwright-core + Edge 159），`perf-06` | `evidence/browser-*.png`、`bench.json` 的 `browser.rowsDefault/rowsFiltered`；平台 AC4 的响应体积断言由 `browser.maxApiResponseBytes ≤65536` 兑现 |
| 9 | 3 轮 `trajectory.md` | `trajectory.md` | 每轮命令/数值与 `evidence/` 一致 |
| 10 | `BASELINE.md`（Node 22.23.4 与 PostgreSQL 17.6 版本行） | `BASELINE.md` | 同环境基线/双解/规避的 7 场景 SQL、p95、浏览器行、exit code |
| 11 | 第二正确实现（单条窗口函数翻页 + 侧表聚合 + `unstable_cache`） | `alt-ref`、`alt/perf.patch` | `evidence/alt-ref-run.txt:87` 27 passed；`alt-ref-bench.json` SQL 全 1 |
| 12 | 三类规避（硬编码第一页 / 只默认排序索引 / 客户端拉 1000） | `evade-1/2/3`、`evidence/evasion/*.patch` | 26/27、23/27、21/27；失败例与设计一致 |
| 13 | `run.sh` | `run.sh`、`verifier/run.sh` | 一键完整性校验、reset 库、迁移、种子、构建、起 3110、bench、27 例 |
| 14 | `SOURCES.md` 依赖许可证与来源授权 | `SOURCES.md` | Next.js/React/pg/vitest 等 MIT/Apache-2.0 列表；全合成声明 |
| 15 | `EVIDENCE.md` 每条含命令、期望、输出与文件行号 | `EVIDENCE.md` + `evidence/` | `EVIDENCE.md` §1–§8；行号逐条给出 |
| 16 | `MANIFEST.sha256`、`verifier/MANIFEST.sha256` | 根目录两份清单 | 全新克隆执行 `sha256sum -c`（见 `evidence/fresh-clone.txt`） |
| 17 | 独立验证与证据（基线失败、两解全过、规避拦截、sha256 自检） | `EVIDENCE.md`、`BASELINE.md`、`INDEPENDENT_REVIEW.md` | 2026-12-30 六分支最终运行时 commit 实跑；`evidence/` 原文 |

## 2. 本轮最终 commit 实跑结果

| 分支 | 运行时 commit | verifier 结果 | SQL（7 场景） | p95 ms（同序） | Edge 挂载 | API 最大响应字节 |
| --- | --- | --- | --- | --- | --- | --- |
| `main` | `f5d6d6c` | 16 passed / 11 failed，exit 1 | 2001/501/501/2001/501/485/3 | 1096.157/286.859/278.496/1135.767/282.377/271.837/5.575 | 1000/250 | 344959 |
| `solution-ref` | `48a5013` | 27 passed，exit 0 | 2/2/2/2/2/2/1 | 9.649/6.308/9.109/6.074/6.085/6.083/4.953 | 14/14 | 35109 |
| `alt-ref` | `a1f0e5f` | 27 passed，exit 0 | 1/1/1/1/1/1/1 | 12.983/8.575/10.865/9.991/8.33/9.84/5.295 | 14/14 | 35109 |
| `evade-1` | `8bb617d` | 26 passed / 1 failed（`contract-12`），exit 1 | 0/2/2/2/2/2/1 | 7.455/6.055/7.856/6.143/5.732/6.207/4.955 | 14/14 | 35109 |
| `evade-2` | `523edac` | 23 passed / 4 failed（`perf-02/03/04/05`），exit 1 | 2/501/501/2001/501/485/1 | 22.939/292.221/283.92/1099.708/287.821/274.719/4.983 | 14/14 | 35109 |
| `evade-3` | `d69ec7f` | 21 passed / 6 failed（`perf-06` + 前端 5 例），exit 1 | 2/2/2/2/2/2/1 | 9.318/5.76/7.49/6.305/5.918/5.969/4.993 | 1000/250 | 344959 |

场景顺序：默认页 / `q=brake` / `q=filter&page=3` / 反向排序第 2 页 /
`categoryId=2` / 分类+检索+库存组合 / 详情。以上六次运行均为 2026-12-30
06:40:16Z–06:48:06Z 在同一台机器、同一 PostgreSQL 17.6@5433、同一 seed、
每分支先 `DROP DATABASE` 后重放的条件下顺序执行；原始输出见
`evidence/baseline-run.txt`、`solution-ref-run.txt`、`alt-ref-run.txt`、
`evasion/evasion-{1,2,3}-run.txt` 及对应 `*-bench.json`。

## 3. 平台五条 AC 对照

1. **完整题包**（TASK、初始 workspace、参考解、verifier）：
   `TASK.md`、`trajectory.md`、`main`（初始工程）、`solution-ref`/`alt-ref`
   （两套正确实现）、`verifier/` 27 例，齐全。
2. **环境独立启动并稳定复现**：`verifier/run.sh` 一次完成受保护文件校验、
   reset 库、迁移、种子、清缓存构建、3110 启动、bench（7 场景 × 3 预热 +
   20 采样）、27 例 vitest；六分支实跑结果与设计判分账一致；
   `evidence/versions.txt` 记录真实版本；`evidence/fresh-clone.txt` 为公开
   仓库匿名全新克隆后的 `npm ci` + 判分复跑。
3. **verifier 由工程师独立设计复核，覆盖功能/回归/正确性/性能交互**：
   verifier 覆盖 12 契约 + 6 性能（真实 PG 日志、7 场景 SQL、重算 p95、
   真实 Edge 挂载/响应体）+ 9 前端交互/回归；独立复核记录见
   `INDEPENDENT_REVIEW.md`（独立 AI 子代理，已标注非人类工程师）；
   **具名人类工程师独立复核与签字仍待真人**。
4. **不完整实现与规避不通过、不同正确实现均通过**：
   `evade-1/2/3` 分别 26/27、23/27、21/27 且失败例定向；
   `solution-ref` 与 `alt-ref` 同一 verifier 各 27/27。SQL 判分覆盖 7 个
   场景（含第二检索词、分类、组合过滤），不限于固定 3 个列表场景。
5. **来源与授权**：`SOURCES.md` 列依赖真实版本与许可证；商品/标签/封面
   全合成，无真实品牌、价格、个人信息、有效凭证或生产数据；授权覆盖
   训练与改写加工。

## 4. 独立复核与本轮整改

- 独立 AI 子代理两轮复核发现的实质问题已在 V2 第三轮处理：
  - **响应体积断言**：`bench.mjs` 记录浏览器会话 `/api/products` 最大响应体，
    `perf-06` 断言 ≤65536 字节（双解 35109，基线/evade-3 344959）；
  - **判分底座保护**：`TASK.md §6` 扩大受保护文件，`verifier/run.sh` 用
    `verifier/INTEGRITY.sha256` 校验 `bench.mjs`、`package*.json`、
    `vitest.config.mjs`、`scripts/{seed,migrate}.mjs`、`catalog/lib/db.ts`
    与 verifier 源文件，改动 exit 3；
  - **TASK 与 verifier 口径统一**：竞态要求明确为 AbortController **且**
    递增序号守卫（`race-03/04` 分别校验）；SQL 预算判分场景在 `TASK.md §6`
    逐项列明；
  - **判分增强**：`bench.mjs` 增第二检索词/分类/组合过滤场景（共 7 场景），
    `perf-05` 从 20 个原始耗时重算 p95 并校验 SQL 样本稳定，`perf-06` 校验
    Edge 引擎、总数 `1000`/`250`；
  - **文档更正**：`alt-ref` 与参考解“后端查询路线与虚拟化实现不同，
    防抖/竞态与公共 helper 共用”，不再写“不共享修复代码”。
- `INDEPENDENT_REVIEW.md` 是独立 AI 子代理的技术复核记录（角色、日期、
  固定 commit、范围、重算、发现与结论）；**不是具名人类工程师复核/签字**。
- 分类存在但结果为空时，路由会额外做一次 `categoryExists` 查询（参考解
  3 条），该边界不在 SQL 计分场景内，其 200/422 契约由 `contract-08/11`
  覆盖；`TASK.md §5/§6` 已如实限定计分场景。

## 5. 已知边界与如实声明

- **人工复核边界**：平台 AC3 原文为“verifier 由工程师独立设计复核”。
  本包 `INDEPENDENT_REVIEW.md` 是独立 AI 子代理的技术复核记录，
  **不是具名人类工程师复核/签字**；该人工复核仍需真人工程师完成并留痕，
  不能由 AI 代签。
- `jsdom` 只承担前端 9 例的功能/交互断言；“真实挂载行数”由 `bench.mjs`
  驱动 Edge 159 读取 `document.querySelectorAll('[data-row]').length`，
  p95 与 SQL 条数全部来自真实 HTTP 请求与 PostgreSQL 17.6 语句日志。
- Edge 与 PostgreSQL 17.6 为评测环境软件，不随仓库分发；脚本支持
  `EDGE_PATH` 覆盖；`PG_LOG` 可在日志自动探测失败时显式指定。
- PostgreSQL 日志需开启 `log_statement=all`、`logging_collector=on` 且
  `log_line_prefix` 含 `%a`，否则 `bench.mjs` 显式报错停止，不会退化为
  进程内方法调用计数。
- p95 是单机同环境多次采样的墙体耗时，不是跨机器 SLA；本包数值取自
  §2 所列运行时 commit 的同一次顺序运行。
- V1 的旧证据与旧分支提交保留在 git 历史与标签 `v1-inmemory-*` 中；
  本轮没有 force push，没有重写或删除已有历史。

## 6. 订单消息 #6469 处理（2026-12-30）

- 买家 #6469 核实：① 属实。修复前 `verifier/run.sh` 把 `npm ci` 放在
  migrate/seed 之后；干净检出直接运行时 `scripts/migrate.mjs` 先 `import "pg"`，
  报 `ERR_MODULE_NOT_FOUND` 并 exit 2；旧 `evidence/fresh-clone.txt` 确实先单独
  执行了 `npm ci`。② AC3 独立工程师复核记录仍未提供（现有
  `INDEPENDENT_REVIEW.md` 是独立 AI 复核）。900ms 阈值说明属实。
- ① 已落实（六分支 fast-forward 推送，无 force）：
  - `verifier/run.sh`：`node_modules` 缺失时的 `npm ci` 移到 `== migrate ==`
    之前；缺依赖时安装失败 exit 2，不再带着错误进入迁移。
  - `README.md`、`TASK.md §8`：快速启动明确 `npm ci` 在 `bash verifier/run.sh`
    之前；手动分步顺序写明 `npm ci` → `node scripts/migrate.mjs --reset` →
    `node scripts/seed.mjs` → `npm run build` → 启动 3110 → `node bench.mjs` →
    `npx vitest run`；写明脚本会在迁移前自动安装；增加专用临时库说明。
  - 清单同步：`verifier/MANIFEST.sha256` 与六个分支根 `MANIFEST.sha256`
    在本轮重算，`sha256sum -c` 全 OK（各分支结果见任务目录
    `message-result.json`）。
  - 证据：`evidence/clean-checkout-no-node-modules.txt` 与
    `evidence/clean-checkout-{main,solution-ref,alt-ref}-bench.json`。三个独立
    匿名全新克隆运行前都确认无 `node_modules`，使用专用临时库
    `catalog_bench_clean_6469`，未预先 `npm ci` 而直接执行
    `bash verifier/run.sh`：`main@803c978` `16 passed / 11 failed` exit 1；
    `solution-ref@b6d4890` `27 passed` exit 0；`alt-ref@59ded7b` `27 passed`
    exit 0。三个日志都在 migrate 之前出现
    `== npm ci (node_modules missing; install before migrate) ==`。
  - 本轮修复提交：main `803c978ad5d4e6fbc035e06db7bfd5d5d7ae3863`、
    solution-ref `b6d489083cf4dda1dc98b46ac2b34c8027358fc8`、
    alt-ref `59ded7bccba2fde00d1c7effb65c4358c7acb262`、
    evade-1 `42b329ec2e40ed03c7800207528d22963542734c`、
    evade-2 `247d3447501f926bc3952bef4b08aa7b4e523fed`、
    evade-3 `fff0d91254271484568e08c3331ca417569c8d9a`。其后的文档/证据/清单
    提交不改 `verifier/run.sh`、`catalog/`、`migrations/`、`verifier/*.test.*`、
    `bench.mjs` 与 `scripts/` 的运行代码。
- 900ms：已在 `README.md`、`BASELINE.md`、`TASK.md §6` 注明——900ms 是判分
  阈值（`perf-05` 要求 6 个列表场景 p95 < 900ms 才通过），不是要求基线超过
  900ms；复验方本机基线默认页 P95 464.318ms 时，2001 条 SQL 与挂载 1000 行
  仍失败，不需要也不应人为延时。判分口径未改。
- ② AC3 人工复核：截至本轮，仓库、订单线程与工作台均无 p18954 本版的真人
  工程师设计复核/签批记录；本会话未伪造、未代写、未代签、未用 AI 复核冒充。
  现有 `INDEPENDENT_REVIEW.md` 的独立 AI 复核标识保留。仍需未参与实现的真人
  工程师对固定最终版本完成复核并出具角色/日期/受审提交/范围/发现/结论
  （可脱敏）。交接见任务目录 `human-review-handover.md` / `human-review.json`。
