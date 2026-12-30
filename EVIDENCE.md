# EVIDENCE · 18954 V2 验证记录

所有原始输出都在 `evidence/`，下表给出文件与结论对应关系。

## 1. 基线（main，16 passed / 11 failed）

- 文件：`evidence/baseline-run.txt`、`evidence/baseline-bench.json`、
  `evidence/browser-baseline.png`
- 结果：契约 12 全过；性能 6 全挂；前端 `debounce-01`、`race-03`、
  `race-04`、`virtual-01`、`virtual-03` 挂，其余 4 例过。
- 指标：SQL 2001 / 501 / 2001 / 3；p95 1150.478 / 276.043 / 1079.263 /
  5.996ms；Edge 挂载 1000 / 250 行。
- 命令：`git checkout main && bash verifier/run.sh`（exit 1）。

## 2. 参考解（solution-ref，27/27）

- 文件：`evidence/solution-ref-run.txt`、`evidence/solution-ref-bench.json`、
  `evidence/browser-solution-ref.png`
- 结果：`Tests 27 passed (27)`、exit 0。
- 指标：SQL 2 / 2 / 2 / 1；p95 11.303 / 6.249 / 6.083 / 5.250ms；
  Edge 挂载 14 / 14 行。
- 命令：`git checkout solution-ref && bash verifier/run.sh`（exit 0）。

## 3. 第二实现（alt-ref，27/27）

- 文件：`evidence/alt-ref-run.txt`、`evidence/alt-ref-bench.json`、
  `evidence/browser-alt-ref.png`
- 结果：`Tests 27 passed (27)`、exit 0。
- 指标：SQL 1 / 1 / 1 / 1；p95 13.978 / 9.407 / 9.875 / 5.474ms；
  Edge 挂载 14 / 14 行。
- 命令：`git checkout alt-ref && bash verifier/run.sh`（exit 0）。

## 4. 三类规避

- `evade-1`：`evidence/evasion/evasion-1-run.txt`、`evasion-1-bench.json`
  → 26 passed / 1 failed，唯一失败 `contract-12`（默认 p95 路径 0 SQL）。
- `evade-2`：`evidence/evasion/evasion-2-run.txt`、`evasion-2-bench.json`
  → 24 passed / 3 failed（`perf-02/03/05`）；默认 2 SQL / ~22ms，
  检索 501 SQL，反向 2001 SQL / 1092.874ms。
- `evade-3`：`evidence/evasion/evasion-3-run.txt`、`evasion-3-bench.json`
  → 21 passed / 6 failed（`perf-06` + 前端 5 例）；Edge 挂载 1000 / 250 行。

## 5. 判分器与环境

- `verifier/` 5 个文件 + `run.sh`；27 例 = 契约 12 + 性能 6 + 前端 9。
- `bench.mjs` 直接从 PostgreSQL 语句日志计数，不依赖进程内计数器；
  p95 为 3 预热 + 20 采样的第 19 个样本；浏览器挂载由 Edge 真实 DOM 计数。
- 版本：`evidence/versions.txt`（Node v22.23.4、npm 10.9.9、
  PostgreSQL 17.6、Next 15.5.31、React 19.0.0、pg 8.13.1、
  vitest 2.1.8、jsdom 26.0.0、playwright-core 1.51.1）。
- 独立复核：`INDEPENDENT_REVIEW.md`（独立 AI 复核；不是人类工程师签字）。
- 全新克隆复验：`evidence/fresh-clone.txt`（推送后从公开仓库重新 clone 复跑）。
