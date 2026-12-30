# SELF-CHECK · 18954 V2（订单消息 #6173 后重建）

## 0. 消息处理结论

- 买家消息 #6173 指出 V1（`349a5a5`）用进程内方法计数和 jsdom，不能核对签约的
  PostgreSQL 语句日志、真实挂载行数与 p95，要求补 `catalog_bench` 迁移、种子、
  `bench.mjs`、`BASELINE`、轨迹、两解 3 预热 + 20 采样 p95、单请求 SQL 条数、
  浏览器挂载行数，并标注判分器独立复核记录。
- 已核实 `GET /api/problems/18954`（v0 会话接口）的 `confirmed_contract=null`，
  `/api/v1/problems/18954/thread` 仅 #6173 一条消息；没有“获准改口径”的确认位置。
  因此 V2 按中标竞标 `bid_id=94804` 原口径重建，未沿用 V1 改后的口径。
- 响应动作：`needs_fix`，已修改并推送新 commit（见 `BASELINE.md`/回复）。

## 1. 竞标承诺 → 交付物 → 证据

| 竞标承诺 | 交付物/文件 | 证据 |
| --- | --- | --- |
| Next.js 15 App Router + React 19 + Node 22.23.4 + pg 8 + PG 17.6 | `catalog/`、`package.json`、`catalog/lib/db.ts` | `BASELINE.md` 环境行、`evidence/versions.txt` |
| 4 分类 / 1000 商品 / 16 缺货 / 8 无图 / SEED=20261223 | `scripts/seed.mjs`、`migrations/000_schema.sql` | seed 输出 `{"categories":4,"products":1000,"out_of_stock":16,"no_image":8,...}` |
| 24 张自绘 SVG 封面 | `catalog/public/img/cover-01..24.svg`、`scripts/generate-covers.mjs` | 文件清单 + `SOURCES.md` |
| 迁移 `migrations/001_index.sql` | solution-ref/alt-ref/evade-1/3 分支；`solution/perf.patch` | 各分支 `git show`；evade-2 只留默认排序索引 |
| 初始与参考解 16 个源文件 | `catalog/**/*.ts,tsx`（16 个，不含自动生成的 next-env） | `git ls-files` 计数 |
| verifier 5 文件 27 例 | `verifier/product_contract.test.mjs`、`perf.test.mjs`、`table_virtual.test.jsx`、`filter_debounce.test.jsx`、`setup.mjs` + `run.sh` | `evidence/*-run.txt`：基线 16/11、两解 27/27 |
| `bench.mjs` 3 预热 + 20 采样 p95、PG 语句日志 SQL 条数 | `bench.mjs`、`verifier/perf.test.mjs` | `BASELINE.md` 表、`evidence/*-bench.json` |
| 浏览器真实挂载行数 | `bench.mjs`（playwright-core + Edge）、`evidence/browser-*.png` | 基线 1000/250，两解 14/14 |
| 3 轮 trajectory | `trajectory.md` | 每轮命令/数值与 `evidence/` 对得上 |
| BASELINE | `BASELINE.md` | 同环境基线/双解 p95、SQL、浏览器行、判分账 |
| 三类规避：硬编码第一页 / 只默认排序索引 / 客户端拉 1000 | `evade-1/2/3`、`evidence/evasion/*.patch` | 26/27、24/27、21/27 定向失败 |
| 第二正确实现 | `alt-ref`（单 SQL 窗口函数 + 侧表 CTE + unstable_cache + AbortController/spacer） | 27/27、SQL 1/1/1/1 |
| SOURCES/许可证 | `SOURCES.md` | 合成数据声明、依赖版本与许可证 |
| MANIFEST | `MANIFEST.sha256`、`verifier/MANIFEST.sha256` | `sha256sum -c` 输出 |

## 2. 平台五条 AC 对照

1. 完整题包（任务说明、初始 workspace、参考解、verifier）：`TASK.md`、`main`、
   `solution-ref`/`alt-ref`、`verifier/` 齐。
2. 环境独立启动稳定复现：`verifier/run.sh` 重置 `catalog_bench`、迁移、种子、
   清缓存构建、启动 3110、bench、27 例；基线/两解三跑结果稳定。
3. verifier 覆盖功能与回归/正确性/性能交互：27 例映射见 `TASK.md §6`；
   独立 AI 复核见 `INDEPENDENT_REVIEW.md`；**人类工程师签字待真人**。
4. 规避不通过、不同正确实现均通过：evade 1/3/6 挂；两解 27/27。
5. 来源与授权：`SOURCES.md`，全部合成数据、无真实品牌/个人信息/有效凭证。

## 3. 本轮实际运行（原始输出见 evidence/）

- `node scripts/migrate.mjs --reset` + `node scripts/seed.mjs`：每次重建 4 分类/
  1000 商品/16 缺货/8 无图；基线分支只应用 `000_schema.sql`（无参考解索引）。
- `bash verifier/run.sh` 基线：exit 1，`Tests 16 passed | 11 failed (27)`；
  SQL 2001/501/2001/3；p95 1150.478/276.043/1079.263/5.996ms；
  Edge 1000/250。
- `bash verifier/run.sh` solution-ref：exit 0，`Tests 27 passed (27)`；
  SQL 2/2/2/1；p95 11.303/6.249/6.083/5.250ms；Edge 14/14。
- `bash verifier/run.sh` alt-ref：exit 0，`Tests 27 passed (27)`；
  SQL 1/1/1/1；p95 13.978/9.407/9.875/5.474ms；Edge 14/14。
- `evade-1/2/3`：分别 26/27、24/27、21/27，失败例与设计一致。
- `git apply --check`：`solution/perf.patch`、`alt/perf.patch` 在 main 上干净；
  evasion 补丁在 solution-ref 上干净。
- `sha256sum -c MANIFEST.sha256`、`sha256sum -c verifier/MANIFEST.sha256` 全 OK。

## 4. 已知边界与如实声明

- 判分器独立复核能由 AI 完成并展示证据；AC3 写“由工程师独立设计复核”，
  具名人类工程师签字/复核本会话无法伪造，`INDEPENDENT_REVIEW.md` 明确标注
  本次独立复核是 AI，不是人类签字；如买家要求真人工程师签核，需真人补做。
- Edge 测量依赖本机 Edge 可执行文件与 `playwright-core`；脚本支持
  `EDGE_PATH` 覆盖。PostgreSQL 日志需开启 `log_statement=all` 且前缀含 `%a`，
  否则 `bench.mjs` 会显式报错而不是退化为进程内计数。
- p95 是单机同环境多次采样的墙体耗时；不是跨机器 SLA。两种正确实现与基线
  在同一台机器、同一 PG 实例上顺序跑，每轮重置数据库并重灌相同种子。
- V1 的旧证据与旧分支提交保留在 git 历史与标签 `v1-inmemory-*` 中；
  没有 force push，没有重写历史。
