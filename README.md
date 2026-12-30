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
| 校验清单 | `MANIFEST.sha256`、`verifier/MANIFEST.sha256` |

## 快速跑通

```bash
export DATABASE_URL=postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench
bash verifier/run.sh
```

`verifier/run.sh` 会重置 `catalog_bench`、应用当前分支迁移、重灌种子、
清空 Next 缓存后构建、在 3110 启动、运行 `bench.mjs`（3 预热 + 20 采样）
再跑 27 例 vitest。基线预期 exit 1（16 过 / 11 挂），`solution-ref` 与
`alt-ref` 预期 exit 0（27/27）。

## 分支与补丁

- `main`：三缺陷都在；`bash verifier/run.sh` = 16 passed / 11 failed。
- `solution-ref`：2 条 SQL（count + LEFT JOIN LATERAL 聚合）、加索引、
  TanStack Virtual + 150ms 防抖 + 序号守卫；27/27。
- `alt-ref`：单条窗口函数 `COUNT(*) OVER()` 翻页 + 侧表 `tag_agg` CTE +
  `unstable_cache` 分类缓存；手动 spacer 窗口 + AbortController；27/27。
- `evade-1/2/3`：硬编码第一页 / 只优化默认路径 / 客户端拉全量，分别
  1、3、6 例失败。

补丁以 `main` 为基线生成（`git diff main..solution-ref -- catalog migrations`），
在 `main` 上 `git apply solution/perf.patch` 或 `alt/perf.patch` 可复现判分账。
evasion 补丁以 `solution-ref` 为基线。

## 诚实边界

- jsdom 只承担前端 9 例的功能/交互断言；**浏览器挂载行数、p95 与 SQL 条数**
  全部由 `bench.mjs` 在真实 Edge + 真实 PostgreSQL 17.6 上测量。
- 本机 `D:/pgsql` 实例已开启 `log_statement=all` 且 `log_line_prefix` 含 `%a`；
  这是 bench 读日志的前提，`TASK.md §6` 与 `BASELINE.md` 写明复现步骤。
- 判分器独立复核记录见 `INDEPENDENT_REVIEW.md`；它是独立 AI 复核，不是人类
  工程师签字；若验收要求具名人类工程师独立复核，仍需真人执行。
