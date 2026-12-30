# BASELINE · 同环境基线与双解实测（catalog_bench）

## 环境（同一台机器、同一 PostgreSQL 实例、同一轮种子）

- 日期：2026-12-30（UTC+8）
- Node v22.23.4 / npm 10.9.9；Next.js 15.5.31；React 19.0.0；pg 8.13.1；
  TypeScript 5.7.2；vitest 2.1.8；jsdom 26.0.0；playwright-core 1.51.1
- PostgreSQL 17.6，`127.0.0.1:5433`，数据库 `catalog_bench`；
  `log_statement=all`，`log_line_prefix='%m [%p] %a '`，
  `logging_collector=on`，`log_filename='postgresql.log'`
- 浏览器：Microsoft Edge（`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`），
  headless，视口 1280×900
- 每个分支跑 `bash verifier/run.sh` 前都会 `DROP DATABASE catalog_bench` 并重放
  该分支的迁移 + 种子（`scripts/migrate.mjs --reset`），保证基线没有参考解的索引。

## 指标（3 次预热 + 20 次采样）

p95 口径：对 20 个样本升序排序后取 `sorted[ceil(0.95×20)-1]`（第 19 个）。
SQL 条数：解析 PostgreSQL 语句日志中 `application_name=catalog_bench` 的
`statement/execute` 行（探针连接 `catalog_bench_probe` 不计）。
浏览器挂载行数：Edge 中 `document.querySelectorAll('[data-row]').length`，
默认页与输入 `brake` 后各计一次。

| 分支 | 代码 commit | 默认页 SQL / p95 | 检索 `q=brake` SQL / p95 | 反向排序第 2 页 SQL / p95 | 详情 SQL / p95 | 浏览器挂载 默认/检索 | verifier |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 基线 `main` | `53f82c7`（运行时同最终 main，后续仅文档/证据） | 2001 / 1150.478ms | 501 / 276.043ms | 2001 / 1079.263ms | 3 / 5.996ms | 1000 / 250 | 16 passed / 11 failed |
| 参考解 `solution-ref` | `1e2a996`（后续仅文档/证据） | 2 / 11.303ms | 2 / 6.249ms | 2 / 6.083ms | 1 / 5.250ms | 14 / 14 | 27 passed |
| 第二实现 `alt-ref` | `53cf239`（后续仅文档/证据） | 1 / 13.978ms | 1 / 9.407ms | 1 / 9.875ms | 1 / 5.474ms | 14 / 14 | 27 passed |

### 判分账

- 基线 `main`：`16 passed / 11 failed`。契约 12 全过；性能 6 全挂
  （perf-01..04 SQL 超线，perf-05 p95 超 900ms，perf-06 浏览器挂载 1000/250 > 24）；
  前端 9 例中 `debounce-01`、`race-03`、`race-04`、`virtual-01`、`virtual-03`
  失败（其余 4 例通过）。
- `solution-ref`：`27 passed`。默认/检索/反向第 2 页 SQL=2、详情 SQL=1；
  p95 全部 < 900ms；浏览器挂载 14/14 行；前端 9/9。
- `alt-ref`：`27 passed`。默认/检索/反向/详情 SQL 均 1 条；
  p95 全部 < 900ms；浏览器挂载 14/14 行；前端 9/9。
- `evade-1`（硬编码第一页）：`26 passed / 1 failed`（`contract-12`）。
- `evade-2`（只优化默认排序第一页 + 只建默认索引）：`24 passed / 3 failed`
  （`perf-02`、`perf-03`、`perf-05`）；默认页仍 2 SQL / ~22ms。
- `evade-3`（客户端一次拉 1000 并全量渲染）：`21 passed / 6 failed`
  （`perf-06` + 前端 5 例）；后端 2 SQL 仍过。

## 原始证据

- 基线：`evidence/baseline-run.txt`、`evidence/baseline-bench.json`、
  `evidence/browser-baseline.png`
- 参考解：`evidence/solution-ref-run.txt`、`evidence/solution-ref-bench.json`、
  `evidence/browser-solution-ref.png`
- 第二实现：`evidence/alt-ref-run.txt`、`evidence/alt-ref-bench.json`、
  `evidence/browser-alt-ref.png`
- 规避：`evidence/evasion/evasion-{1,2,3}-run.txt` 及对应 bench JSON
- 环境版本：`evidence/versions.txt`

## 复现

```bash
export DATABASE_URL=postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench
# 需先确保 PostgreSQL 已开启：
#   ALTER SYSTEM SET log_statement='all';
#   ALTER SYSTEM SET log_line_prefix='%m [%p] %a ';
#   ALTER SYSTEM SET logging_collector='on';
#   ALTER SYSTEM SET log_filename='postgresql.log';
# 并重启/重载相应配置后：
git checkout main && bash verifier/run.sh           # 16 passed / 11 failed, exit 1
git checkout solution-ref && bash verifier/run.sh   # 27 passed, exit 0
git checkout alt-ref && bash verifier/run.sh        # 27 passed, exit 0
```
