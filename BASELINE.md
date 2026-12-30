# BASELINE · 同环境基线与双解实测（catalog_bench）

## 环境（同一台机器、同一 PostgreSQL 实例、同一轮种子）

- 日期：2026-12-30（UTC+8），六次判分运行时间为 06:40:16Z–06:48:06Z；
  完整版本行见 `evidence/versions.txt`
- Node v22.23.4 / npm 10.9.9；Next.js 15.5.31；React 19.0.0；
  pg 8.13.1；TypeScript 5.7.2；vitest 2.1.8；jsdom 26.0.0；
  playwright-core 1.51.1；@tanstack/react-virtual 3.13.18
- PostgreSQL 17.6，`127.0.0.1:5433`，数据库 `catalog_bench`；
  `log_statement=all`，`log_line_prefix='%m [%p] %a '`，
  `logging_collector=on`，`log_filename='postgresql.log'`
- 浏览器：Microsoft Edge 159.0.4402.78（本机 headless via playwright-core），
  视口 1280×900
- 每个分支跑 `bash verifier/run.sh` 前都会 `DROP DATABASE catalog_bench` 并重放
  该分支的迁移 + 种子（`scripts/migrate.mjs --reset` + `scripts/seed.mjs`），
  保证基线没有参考解的索引。六次运行的 seed 输出均为
  `{"seed":20261223,"tenant":"tenant_demo","categories":4,"products":1000,"out_of_stock":16,"no_image":8,"tags":11988}`

## 指标（3 次预热 + 20 次采样）

p95 口径：对 20 个样本升序排序后取 `sorted[ceil(0.95×20)-1]`（第 19 个）；
`verifier/perf.test.mjs` 会从 JSON 的 20 个 `durationsMs` 独立重算 p95 并与
`p95Ms` 比对，同时校验 20 个 `sqlCounts` 全等。SQL 条数：解析 PostgreSQL
语句日志中 `application_name=catalog_bench` 的 `statement/execute` 行
（探针连接 `catalog_bench_probe` 不计）；每次请求前后用探针的
`SELECT 1 /* nonce */` 标记日志增量。浏览器挂载行数：Edge 中
`document.querySelectorAll('[data-row]').length`，默认页与输入 `brake`
（`data-total=250`）后各计一次；同时记录浏览器会话内 `/api/products`
响应体最大值。每个场景先做 3 次预热请求（不计 SQL、不计 p95），再做 20 次
采样（每次计 SQL 与耗时）。

`bench.mjs` 共 7 个场景，顺序为：`default_page1` / `filter_q`（`q=brake`）/
`filter_q_other`（`q=filter&page=3`）/ `reverse_page2`（`sort=created_asc&page=2`）/
`category_filter`（`categoryId=2`）/ `combined_filter`
（`categoryId=2&q=filters&inStock=1`）/ `detail`（`/api/products/1`）。

| 分支 | 运行时 commit | SQL 条数（7 场景，同上述顺序） | p95 ms（7 场景，同顺序） | Edge 挂载 默认/检索 | 浏览器 API 最大响应字节 | verifier（stdout 原文） |
| --- | --- | --- | --- | --- | --- | --- |
| 基线 `main` | `f5d6d6c` | 2001 / 501 / 501 / 2001 / 501 / 485 / 3 | 1096.157 / 286.859 / 278.496 / 1135.767 / 282.377 / 271.837 / 5.575 | 1000 / 250 | 344959 | 16 passed / 11 failed，exit 1 |
| 参考解 `solution-ref` | `48a5013` | 2 / 2 / 2 / 2 / 2 / 2 / 1 | 9.649 / 6.308 / 9.109 / 6.074 / 6.085 / 6.083 / 4.953 | 14 / 14 | 35109 | 27 passed，exit 0 |
| 第二实现 `alt-ref` | `a1f0e5f` | 1 / 1 / 1 / 1 / 1 / 1 / 1 | 12.983 / 8.575 / 10.865 / 9.991 / 8.33 / 9.84 / 5.295 | 14 / 14 | 35109 | 27 passed，exit 0 |
| 规避 `evade-1` | `8bb617d` | 0 / 2 / 2 / 2 / 2 / 2 / 1 | 7.455 / 6.055 / 7.856 / 6.143 / 5.732 / 6.207 / 4.955 | 14 / 14 | 35109 | 26 passed / 1 failed，exit 1 |
| 规避 `evade-2` | `523edac` | 2 / 501 / 501 / 2001 / 501 / 485 / 1 | 22.939 / 292.221 / 283.92 / 1099.708 / 287.821 / 274.719 / 4.983 | 14 / 14 | 35109 | 23 passed / 4 failed，exit 1 |
| 规避 `evade-3` | `d69ec7f` | 2 / 2 / 2 / 2 / 2 / 2 / 1 | 9.318 / 5.76 / 7.49 / 6.305 / 5.918 / 5.969 / 4.993 | 1000 / 250 | 344959 | 21 passed / 6 failed，exit 1 |

> 表中的“运行时 commit”是判分运行时的分支 HEAD。其后的提交只追加
> 文档、证据、独立复核记录与校验清单，不改动 `catalog/`、`migrations/`、
> `verifier/`、`bench.mjs`、`scripts/` 的运行代码；最终分支 HEAD 以远程仓库为准。
> p95 是同一台机器、同一 PG 实例、顺序执行时的实测墙体耗时，会随机器负载波动，
> 不是跨机器 SLA；本表全部数值取自上表所列运行时 commit 的同一次完整运行。

### 判分账

- 基线 `main`：`16 passed / 11 failed`（`evidence/baseline-run.txt:235`），
  exit 1（第 240 行）。契约 12 全过；性能 6 全挂（`perf-01..04` SQL 超线，
  `perf-05` 默认/反向 p95 超 900ms，`perf-06` 浏览器挂载 1000/250 > 24
  且 API 响应 344959 字节 > 65536）；前端 9 例中 `debounce-01`、`race-03`、
  `race-04`、`virtual-01`、`virtual-03` 失败（其余 4 例通过）。
- `solution-ref`：`27 passed`（`evidence/solution-ref-run.txt:87`），exit 0
  （第 92 行）。7 个场景 SQL = 2/2/2/2/2/2/1；p95 全部 < 900ms；
  浏览器挂载 14/14 行、API 最大响应 35109 字节；前端 9/9。
- `alt-ref`：`27 passed`（`evidence/alt-ref-run.txt:87`），exit 0（第 92 行）。
  7 个场景 SQL 均 1 条；p95 全部 < 900ms；浏览器挂载 14/14 行、
  API 最大响应 35109 字节；前端 9/9。
- `evade-1`（硬编码第一页）：`26 passed / 1 failed`
  （`evidence/evasion/evasion-1-run.txt:109`），exit 1（第 114 行）。唯一失败
  `contract-12`；默认页 PostgreSQL 日志 0 条 SQL（请求未访问数据库），
  其余 6 个场景 2/2/2/2/2/1 条；API 响应 35109 字节。
- `evade-2`（只优化默认排序第一页 + 只建默认索引）：
  `23 passed / 4 failed`（`evidence/evasion/evasion-2-run.txt:141`），exit 1
  （第 146 行）。失败 `perf-02`（两个检索词各 501 SQL）、`perf-03`
  （反向 2001 SQL、分类过滤 501 SQL）、`perf-04`（组合过滤 485 SQL）、
  `perf-05`（反向 p95 1099.708ms > 900）；默认页 2 SQL / 22.939ms。
- `evade-3`（客户端一次拉 1000 并全量渲染）：
  `21 passed / 6 failed`（`evidence/evasion/evasion-3-run.txt:422`），exit 1
  （第 427 行）。失败 `perf-06`（Edge 挂载 1000/250 行，API 响应 344959 字节）
  与 `debounce-01`、`race-03`、`race-04`、`virtual-01`、`virtual-03`；
  后端 7 场景 SQL 2/2/2/2/2/2/1 仍过。

## 900ms 阈值说明（#6469 补充）

900ms 是 `perf-05` 的判分阈值（6 个列表场景 p95 < 900ms 才通过），不是要求
基线必须超过 900ms。基线可移植的失败依据是单请求 SQL（默认页 2001、检索 501、
反向第 2 页 2001 等）与真实挂载行数（默认 1000、检索 250）；本机默认页 p95
1096.157ms 只是这台机器的测量值。复验方 2026-12-30 #6469 报告其本机默认页
P95 464.318ms（低于 900ms），但 2001 条 SQL 与挂载 1000 行仍失败；因此不应
为了让基线落在阈值外而人为延时。快机上 `perf-05` 可能对基线通过，但
`perf-01..04` 与 `perf-06` 仍失败，基线判分账以 SQL 与挂载断言为准。

## 判分器加固（本轮）

- `verifier/run.sh` 启动时执行
  `sha256sum -c verifier/INTEGRITY.sha256 --quiet`，校验 `bench.mjs`、
  `package.json`、`package-lock.json`、`vitest.config.mjs`、
  `scripts/seed.mjs`、`scripts/migrate.mjs`、`catalog/lib/db.ts` 与 5 个
  verifier 源文件未被改动；不匹配 exit 3。`TASK.md §6` 同步写明受保护文件。
- `perf-05` 从 `durationsMs` 重算 p95、校验 `sqlCountStable` 与 20 个 SQL 样本
  一致；`perf-06` 校验 Edge 引擎、默认/检索总数 `1000`/`250`、挂载行数 ≤24、
  API 最大响应字节 ≤65536。

## 原始证据

- 基线：`evidence/baseline-run.txt`、`evidence/baseline-bench.json`、
  `evidence/browser-baseline.png`
- 参考解：`evidence/solution-ref-run.txt`、`evidence/solution-ref-bench.json`、
  `evidence/browser-solution-ref.png`
- 第二实现：`evidence/alt-ref-run.txt`、`evidence/alt-ref-bench.json`、
  `evidence/browser-alt-ref.png`
- 规避：`evidence/evasion/evasion-{1,2,3}-run.txt`、`evasion-{1,2,3}-bench.json`、
  `evasion-{1,2,3}-*.patch`，浏览器截图 `evidence/browser-evade-{1,2,3}.png`
- 种子与环境：`evidence/seed.txt`、`evidence/versions.txt`

关键行号：六份 `*-bench.json` 的 `sqlCount` 在 18/74/130/186/242/298/354 行、
`p95Ms` 在 44/100/156/212/268/324/380 行、`rowsDefault/rowsFiltered` 在
412/414 行；`maxApiResponseBytes` 在 428 行（`evasion-3` 因浏览器只发 1 次
API 请求在 423 行）。截图 sha256 见 `MANIFEST.sha256`。

## 干净检出复验（#6469，2026-12-30，专用临时库）

`evidence/clean-checkout-no-node-modules.txt` 记录三个独立匿名全新克隆在确认无
`node_modules` 后直接执行 `bash verifier/run.sh` 的原始输出与退出码；使用专用
临时库 `catalog_bench_clean_6469`，脚本在 `== migrate ==` 之前自动执行
`== npm ci (node_modules missing; install before migrate) ==`：

| 分支 | 修复提交 | 运行前 node_modules | verifier | 7 场景 SQL | 7 场景 p95 ms | Edge 挂载 默认/检索 | API 最大字节 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | `803c978` | 无 | 16 passed / 11 failed，exit 1 | 2001/501/501/2001/501/485/3 | 1566.031/353.048/315.719/1477.366/322.003/328.618/7.731 | 1000 / 250 | 344959 |
| `solution-ref` | `b6d4890` | 无 | 27 passed，exit 0 | 2/2/2/2/2/2/1 | 11.208/7.988/12.688/7.916/6.113/6.266/5.585 | 14 / 14 | 35109 |
| `alt-ref` | `59ded7b` | 无 | 27 passed，exit 0 | 1/1/1/1/1/1/1 | 16.108/15.773/11.195/14.109/10.211/12.438/5.247 | 14 / 14 | 35109 |

衍生 JSON：`evidence/clean-checkout-{main,solution-ref,alt-ref}-bench.json`
（3 预热 + 20 采样、20 个 durationsMs/sqlCounts、browser 字段）。

## 复现

```bash
export DATABASE_URL=postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench
npm ci    # 干净检出先装依赖（scripts/migrate.mjs import "pg"）；或直接运行 run.sh 由其在迁移前自动安装
# 前提：PostgreSQL 17.6 已在 127.0.0.1:5433 启动，且：
#   ALTER SYSTEM SET log_statement='all';
#   ALTER SYSTEM SET log_line_prefix='%m [%p] %a ';
#   ALTER SYSTEM SET logging_collector='on';
#   ALTER SYSTEM SET log_filename='postgresql.log';
# 并重启/重载相应配置后：
git checkout main && bash verifier/run.sh           # 本机 16 passed / 11 failed, exit 1；快机 perf-05 可能通过，但 SQL/挂载仍失败
git checkout solution-ref && bash verifier/run.sh   # 27 passed, exit 0
git checkout alt-ref && bash verifier/run.sh        # 27 passed, exit 0
git checkout evade-1 && bash verifier/run.sh        # 26 passed / 1 failed, exit 1
git checkout evade-2 && bash verifier/run.sh        # 23 passed / 4 failed, exit 1
git checkout evade-3 && bash verifier/run.sh        # 21 passed / 6 failed, exit 1
```
