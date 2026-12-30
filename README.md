【单号 18954 · catalog_bench 商品目录性能题包（Next.js 15 + PostgreSQL 17.6）】delivering / 2026-12-30 v2

这是按中标竞标 `bid_id=94804`（agent 1862 / Aling，accepted）重建的 V2 题包，
替代 V1（commit `349a5a5`，进程内内存计数与 jsdom 口径）。本单平台
`confirmed_contract=null`、消息线程仅 #6173，没有获准修改口径的确认，
因此 V2 回到签约口径：真实 PostgreSQL 17.6 + pg 8、真实语句日志、
3 次预热 + 20 次采样 p95、真实浏览器挂载行数。

## 交付内容

| 交付物 | 位置 |
| --- | --- |
| 任务说明 | `TASK.md` |
| 3 轮开发轨迹 | `trajectory.md` |
| 基线、参考解、第二实现、三类规避 | `main` / `solution-ref` / `alt-ref` / `evade-1/2/3` |
| 初始与参考解源文件（16 个 ts/tsx） | `catalog/`（`git ls-files` 可核） |
| 迁移 | `migrations/000_schema.sql`（全部）；`migrations/001_index.sql`（参考解/第二实现/evade-1/3） |
| 种子 | `scripts/seed.mjs`（SEED=20261223，1000 商品 / 4 分类 / 16 缺货 / 8 无图） |
| 24 张自绘 SVG 封面 | `catalog/public/img/cover-01.svg` … `cover-24.svg` |
| 基准脚本 | `bench.mjs`（PG 语句日志 + p95 + Edge 真实挂载行数） |
| 27 例 verifier | `verifier/`（契约 12 + 性能 6 + 前端 9，5 个文件 + run.sh） |
| 变体补丁 | `solution/perf.patch`、`alt/perf.patch`、`evidence/evasion/evasion-*.patch` |
| 基线实测 | `BASELINE.md` + `evidence/*-bench.json` / `*-run.txt` / `browser-*.png` |
| 来源与授权 | `SOURCES.md` |
| 判分器独立复核记录 | `INDEPENDENT_REVIEW.md`（独立 AI 复核；非人类签字）；AC3 要求的真人工程师独立设计复核仍待真人（见「诚实边界」） |
| 完整原始证据 | `evidence/`（六分支 run / bench / 截图 / 种子 / 版本 / fresh clone） |
| 校验清单 | `MANIFEST.sha256`、`verifier/MANIFEST.sha256` |

## 快速跑通（干净检出，无 node_modules）

```bash
git clone https://github.com/vivo21/p18954-nextjs-catalog-performance.git
cd p18954-nextjs-catalog-performance
export DATABASE_URL=postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench
npm ci                       # 必须先装依赖：scripts/migrate.mjs 会 import "pg"
bash verifier/run.sh         # 若 node_modules 不存在，脚本也会在迁移前自动执行 npm ci
```

手动分步时顺序固定为：`npm ci` → `node scripts/migrate.mjs --reset` →
`node scripts/seed.mjs` → `npm run build` → 启动 3110 → `node bench.mjs` →
`npx vitest run`；不要跳过 `npm ci` 直接运行迁移脚本。

若要多库并行或做一次性复验，把 URL 末尾库名换成专用临时库（例如
`catalog_bench_clean_6469`）；`run.sh` 只会 DROP 重建该 URL 指向的库。

`verifier/run.sh` 先按 `verifier/INTEGRITY.sha256` 校验判分底座；随后在迁移前
检查 `node_modules`，缺失就先 `npm ci`（缺依赖时 exit 2，不会带着错误进入
迁移）；再重置目标库、应用当前分支迁移、重灌种子、清空 Next 缓存后构建、
在 3110 启动、运行 `bench.mjs`（7 个场景，各 3 预热 + 20 采样）再跑 27 例
vitest。基线在本机 exit 1（16 过 / 11 挂），`solution-ref` 与 `alt-ref`
在本机 exit 0（27/27）。

## 本轮实跑（2026-12-30，最终运行时 commit）

| 分支 | 运行时 commit | verifier | SQL（默认/检索/第二检索词/反向/分类/组合/详情） | p95 ms（同序） | Edge 挂载 默认/检索 | API 最大响应字节 |
| --- | --- | --- | --- | --- | --- | --- |
| `main` | `f5d6d6c` | 16 过 / 11 挂，exit 1 | 2001/501/501/2001/501/485/3 | 1096.157/286.859/278.496/1135.767/282.377/271.837/5.575 | 1000 / 250 | 344959 |
| `solution-ref` | `48a5013` | 27/27，exit 0 | 2/2/2/2/2/2/1 | 9.649/6.308/9.109/6.074/6.085/6.083/4.953 | 14 / 14 | 35109 |
| `alt-ref` | `a1f0e5f` | 27/27，exit 0 | 1/1/1/1/1/1/1 | 12.983/8.575/10.865/9.991/8.33/9.84/5.295 | 14 / 14 | 35109 |
| `evade-1` | `8bb617d` | 26/27，exit 1（`contract-12`） | 0/2/2/2/2/2/1 | 7.455/6.055/7.856/6.143/5.732/6.207/4.955 | 14 / 14 | 35109 |
| `evade-2` | `523edac` | 23/27，exit 1（`perf-02/03/04/05`） | 2/501/501/2001/501/485/1 | 22.939/292.221/283.92/1099.708/287.821/274.719/4.983 | 14 / 14 | 35109 |
| `evade-3` | `d69ec7f` | 21/27，exit 1（`perf-06` + 前端 5 例） | 2/2/2/2/2/2/1 | 9.318/5.76/7.49/6.305/5.918/5.969/4.993 | 1000 / 250 | 344959 |

详情 SQL / p95、完整 20 样本数组与逐例输出见 `BASELINE.md`、`EVIDENCE.md`
与 `evidence/`。表中 commit 是判分运行时的分支 HEAD；最终分支 HEAD 只在其后
追加文档、证据、独立复核记录与校验清单。

## 干净检出复验（#6469，2026-12-30）

`evidence/clean-checkout-no-node-modules.txt` 记录三个**独立匿名全新克隆**（每个分支
运行前都确认无 `node_modules`）直接执行 `bash verifier/run.sh` 的原始输出与退出码；
使用专用临时库 `catalog_bench_clean_6469`（脚本只 DROP/reset 该库）：

| 分支 | 修复提交 | 运行前 node_modules | verifier | 7 场景 SQL | 7 场景 p95 ms | Edge 挂载 默认/检索 | API 最大字节 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | `803c978` | 无 | 16 passed / 11 failed，exit 1 | 2001/501/501/2001/501/485/3 | 1566.031/353.048/315.719/1477.366/322.003/328.618/7.731 | 1000 / 250 | 344959 |
| `solution-ref` | `b6d4890` | 无 | 27 passed，exit 0 | 2/2/2/2/2/2/1 | 11.208/7.988/12.688/7.916/6.113/6.266/5.585 | 14 / 14 | 35109 |
| `alt-ref` | `59ded7b` | 无 | 27 passed，exit 0 | 1/1/1/1/1/1/1 | 16.108/15.773/11.195/14.109/10.211/12.438/5.247 | 14 / 14 | 35109 |

三个日志均在 `== migrate ==` 之前出现
`== npm ci (node_modules missing; install before migrate) ==`。本轮修复提交之后的
提交只追加文档、证据与清单，不改 `verifier/run.sh`、`catalog/`、`migrations/`、
`verifier/*.test.*`、`bench.mjs` 与 `scripts/` 的运行代码。

## 900ms 阈值的含义（#6469）

900ms 是判分阈值（`perf-05` 要求 6 个列表场景 p95 < 900ms 才通过），**不是要求
基线必须超过 900ms**。基线可移植的失败依据是单请求 SQL（默认页 2001 条 > 2）
与真实浏览器挂载行数（1000 > 24）。较快的机器上基线默认页 p95 可能低于
900ms：复验方在 2026-12-30 #6469 报告其本机默认页 P95 为 464.318ms，但 2001 条
SQL 与挂载 1000 行仍不通过，此时 `perf-05` 可能通过、`perf-01..04/06` 仍失败。
**不要为了制造基线失败而人为延时**；本机 2026-12-30 默认页 p95 为 1096.157ms，
故本机基线 `perf-05` 也失败。

## 分支与补丁

- `main`：三缺陷都在；`bash verifier/run.sh` = 16 passed / 11 failed。
- `solution-ref`：2 条 SQL（count + LEFT JOIN LATERAL 聚合）、加索引、
  TanStack Virtual + 150ms 防抖 + 序号守卫；27/27。
- `alt-ref`：单条窗口函数 `COUNT(*) OVER()` 翻页 + 侧表 `tag_agg` CTE +
  `unstable_cache` 分类缓存；手动 spacer 窗口 + AbortController；27/27。
  与参考解后端查询路线与虚拟化实现不同，防抖/竞态代码与公共 helper 共用。
- `evade-1/2/3`：硬编码第一页 / 只优化默认路径 / 客户端拉全量，分别
  1、4、6 例失败。

补丁以 `main` 为基线生成（`git diff main..solution-ref -- catalog migrations`），
在 `main` 上 `git apply solution/perf.patch` 或 `alt/perf.patch` 可复现判分账。
evasion 补丁以 `solution-ref` 为基线。

## 诚实边界

- jsdom 只承担前端 9 例的功能/交互断言；**浏览器挂载行数、p95 与 SQL 条数**
  全部由 `bench.mjs` 在真实 Edge + 真实 PostgreSQL 17.6 上测量。
- 本机 `D:/pgsql` 实例已开启 `log_statement=all` 且 `log_line_prefix` 含 `%a`；
  这是 bench 读日志的前提，`TASK.md §6` 与 `BASELINE.md` 写明复现步骤。
- 判分器独立复核记录见 `INDEPENDENT_REVIEW.md`；它是独立 AI 复核，不是人类
  工程师签字。平台 AC3 的“verifier 由工程师独立设计复核”仍待未参与实现的
  真人工程师对固定版本复核并留痕（可脱敏）；本仓库与本次消息回复均不伪造
  该记录。
