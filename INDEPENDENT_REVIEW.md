# INDEPENDENT REVIEW · 18954 V2 判分器独立复核记录

## 1. 复核角色与独立性声明

- 复核者：独立 AI 子代理 `reviewer18954`，由 `lead` 委托；独立上下文（fresh context），
  未参与 18954 的 V1/V2 题包、判分器、参考解、规避实现或证据生成，未把提交方结论作为
  判断依据。
- 本报告是**三轮技术复核**：第一轮针对 `cd2069a` 等旧运行时 commit 的完整证据；第二轮
  针对 `09c8096` 等新运行时 commit 的 bench/verifier/TASK 改动与重跑结果；第三轮针对
  `f5d6d6c` 等新运行时 commit 的 7 场景、perf 加固、INTEGRITY 与 TASK 对齐及重跑结果。
- 本报告不是具名人类工程师复核、设计签字或验收签字，不能替代平台 AC3 所要求的
  “工程师独立设计复核”。
- 复核过程未修改任何源码、文档、evidence 或 Git 索引；未执行 `verifier/run.sh`、
  `bench.mjs`、迁移、种子、服务器、数据库写入或 `/api` 平台写入。唯一写入文件是本
  报告 `INDEPENDENT_REVIEW.md`。临时只读重算脚本放在任务目录
  `p18954-message-6173` 下，均已删除。
- 第二、三轮重跑由提交方执行；复核者只读取其原始输出与 PostgreSQL 日志，并独立重算
  p95、独立重数日志 SQL。

## 2. 复核日期与对象

- 复核日期：2026-12-30（UTC+8；第一、二、三轮复核）。
- 仓库：`D:\ClawHunt\deliverables\p18954-nextjs-catalog-performance`。
- 订单：问题 18954；买家消息 #6173（2026-12-29T14:11:43.816818Z，
  `message.json:7`）；中标竞标 94804（`bid-original.json:2`，accepted）。
- 平台 AC：`problem.json:44` 的五条（题包齐全、独立启动复现、verifier 工程师独立
  设计复核、不完整/规避实现不通过且不同正确实现通过、来源与授权）。
- 口径确认位置：`bid-original.json:28` `"contract": null`；线程 `thread.json` 仅消息
  #6173；平台 v0 详情中 `"confirmed_contract": null`。复核确认没有“已获准改口径”的
  确认位置；SELF-CHECK 第 10–14 行的判断属实。

### 2.1 运行时 commit（旧一轮与新一轮）

| 分支 | 旧一轮运行时 commit | 新一轮运行时 commit |
| --- | --- | --- |
| `main` | `cd2069a1831b0d7d2c09e06b3625436153c50829` | `09c8096050e312aa0537edc7612b30eb3942e966` |
| `solution-ref` | `a92b8dc116842d094a7a6db44d90d5fd201a37e6` | `f54dd86a34ab152a3cd56dffe04cdba22ab33b61` |
| `alt-ref` | `0a16bf79b96c3a6f92684349d394d35db6abfc9a` | `1ba1a18510f7eb8e162600c2753c666536b96907` |
| `evade-1` | `e44d757337597cf66250af744e0946b28414cdfc` | `525dd638ed89b767802019645fe89e5a2b28ac73` |
| `evade-2` | `1934b153fef906c7977a1dd7d1181338b6ed80cd` | `e94fa04229a85abc77503baaf8ea94b4ed010988` |
| `evade-3` | `c03724ef3cda785fc41329370d36b201604e38b0` | `ad9407afb4e0ba05c39a30a21a55f34b966c1de7` |

`git rev-parse` 已逐个核对，六个分支 HEAD 与上表一致。新一轮 commit 是把同一组
`bench.mjs`、`verifier/perf.test.mjs`、`TASK.md` 改动 cherry-pick 到各分支；
`git diff <old> <new>` 六个分支均为同样 3 个文件、41 insertions / 4 deletions。

### 2.2 第三轮运行时 commit

| 分支 | 第三轮运行时 commit |
| --- | --- |
| `main` | `f5d6d6c28f55f3a4214ce4a9d7c8d9325a760bae` |
| `solution-ref` | `48a5013b6c6f8df2cebac904453e4137006dd9dd` |
| `alt-ref` | `a1f0e5f7a1795c21ebf2de4a0db14f32762ad1a6` |
| `evade-1` | `8bb617dd632194efb690afe33d76ce4bfd6f60cb` |
| `evade-2` | `523edacc552a74cdbb7c231e16edbcda49c1c405` |
| `evade-3` | `d69ec7f3baa6decd438c1b3e0f2f8311e8049233` |

`git rev-parse` 已逐个核对一致。第三轮六个分支的共同改动为 5 个文件（`TASK.md`、
`bench.mjs`、`verifier/perf.test.mjs`、`verifier/run.sh`、新增
`verifier/INTEGRITY.sha256`），`git diff 09c8096 f5d6d6c` 为 88 insertions /
21 deletions，六分支同构；受保护文件在 `main` 与五个实现分支间逐字节相同。

## 3. 方法与范围

### 3.1 已读原文

第一轮已读：`TASK.md`、`bench.mjs`、`verifier/` 5 个文件与 `verifier/run.sh`、
`package.json`、`vitest.config.mjs`、`BASELINE.md`、`EVIDENCE.md`、`trajectory.md`、
`SOURCES.md`、`SELF-CHECK.md`、`README.md`；`migrations/000_schema.sql`、
`scripts/seed.mjs`、`scripts/migrate.mjs`、`scripts/generate-covers.mjs`；`evidence/`
下 6 份 `*-bench.json`、6 份 `*-run.txt`、`seed.txt`、`versions.txt`、6 张截图；
`solution/perf.patch`、`alt/perf.patch`、`evidence/evasion/*.patch`。

第二轮已读：最新 `bench.mjs`（含 tail-read 与 API 响应捕获）、`verifier/perf.test.mjs`、
`TASK.md` 新文本、六个新提交的 diff、`.verify/v2-*` 六分支新实跑原始输出
（run 文本、bench JSON、bench stdout、截图），以及最新 PostgreSQL 日志。

### 3.2 只读命令与重算

- `git rev-parse`、`git log`、`git diff --stat`/`git diff`、`git show`、`git grep`、
  `git ls-tree`、`git apply --check`（仅检查，不应用）
- PowerShell 读取六份 bench JSON，重算 p95、核对数组长度/稳定性（第一轮与第二轮各一次）
- 以只读流式扫描 `D:\pgsql\data\log\postgresql.log`，按探针标记切分请求次数 SQL
  （第一轮与第二轮各一次）
- `Get-FileHash` 对比 `.verify/final-*`/`evidence`（第一轮）；查看截图
- 第二轮核对 `.verify/v2-*` 的 run 首行 commit、Tests 汇总、exit code 与 bench 数据

### 3.3 局限（如实说明）

- 禁止运行 verifier/bench/服务器，因此**没有重新计时**、**没有重新在 Edge 中测量
  DOM**，也没有重新跑 27 例。p95 的独立重算是从 JSON 的 20 个 `durationsMs` 样本重算；
  SQL 则额外从真实 PostgreSQL 日志独立重数。
- 第二轮重跑由提交方执行，复核时文档（README/BASELINE/EVIDENCE/SELF-CHECK/
  trajectory）与 `evidence/` 仍是第一轮文本/数值，第二轮原始输出位于
  `.verify/v2-*`。按提交方说明，文档数值稍后替换；本报告以原始输出为准，不把旧文档
  当作第二轮数值。
- 截图是在输入 `brake` 后截取，部分分支画面相同，不能单独证明默认页挂载行数；真实
  挂载行数由 `bench.mjs` 代码、JSON、stdout 与 `perf-06` 交叉支持。
- 人类工程师复核仍缺（见 §6.2、§7、§8），本报告不构成人工签字。

## 4. 第一轮（旧运行时 commit）独立重算

### 4.1 p95 口径

`bench.mjs` 的 `p95()` 为：升序排序后取
`Math.max(0, Math.ceil(0.95 * n) - 1)`；`n = 20` 时为下标 `18`（0 基），即第 19 小值。
我用 PowerShell 对六份 JSON 的每个场景分别取 `durationsMs`、`Sort-Object`、按下标 18
取值，并与 JSON 的 `p95Ms` 比较；同时核对数组长度、最小值/最大值、20 个 `sqlCounts`
是否全等。结果：**六分支 × 四场景全部精确一致**，每个场景
`warmup=3`、`samples=20`、`durationsMs.length=20`、`sqlCounts.length=20`、
`sqlCountStable=true`。

### 4.2 旧一轮重算表

表内 p95 顺序均为“默认页 / 检索 q=brake / 反向排序第 2 页 / 详情”。

| 分支 | 旧 commit | 样本 (dur/sql) | 重算 p95（ms） | JSON `p95Ms` | SQL 条数 | SQL 样本稳定 | 浏览器挂载 默认/检索 | verifier |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | `cd2069a` | 20/20 | 1184.072 / 280.896 / 1092.864 / 9.466 | 同左 | 2001 / 501 / 2001 / 3 | 全等（20/20） | 1000 / 250 | 16 passed / 11 failed，exit 1 |
| `solution-ref` | `a92b8dc` | 20/20 | 9.485 / 6.258 / 6.312 / 5.418 | 同左 | 2 / 2 / 2 / 1 | 全等（20/20） | 14 / 14 | 27 passed，exit 0 |
| `alt-ref` | `0a16bf7` | 20/20 | 16.312 / 9.4 / 9.85 / 8.713 | 同左 | 1 / 1 / 1 / 1 | 全等（20/20） | 14 / 14 | 27 passed，exit 0 |
| `evade-1` | `e44d757` | 20/20 | 9.093 / 6.524 / 6.859 / 5.184 | 同左 | 0 / 2 / 2 / 1 | 全等（20/20） | 14 / 14 | 26 passed / 1 failed，exit 1 |
| `evade-2` | `1934b15` | 20/20 | 23.751 / 298.466 / 1171.935 / 5.924 | 同左 | 2 / 501 / 2001 / 1 | 全等（20/20） | 14 / 14 | 24 passed / 3 failed，exit 1 |
| `evade-3` | `c03724e` | 20/20 | 9.395 / 6.454 / 6.181 / 5.747 | 同左 | 2 / 2 / 2 / 1 | 全等（20/20） | 1000 / 250 | 21 passed / 6 failed，exit 1 |

### 4.3 旧一轮 PostgreSQL 日志独立重数

只读扫描 `D:\pgsql\data\log\postgresql.log`（第一轮复核时约 290 MB，含 936,810 条
`catalog_bench LOG:` statement/execute 行），按
`catalog_bench_probe_<pid>_..._<seq>` 标记切分请求间隔，用与 bench 相同的语句行规则
`\]\s+catalog_bench\s+LOG:\s+(?:statement|execute[^:]*):` 计数。结果识别出 6 段运行，
每段 172 个标记、171 个间隔，与“每场景 3 次预热 + 20 次采样、共 4 场景”完全吻合：

| 顺序/分支 | bench 进程 PID | 3 预热 + 20 采样的独立 SQL 重数 |
| --- | --- | --- |
| 1 `main` | 25968 | 默认 2001×23；检索 501×23；反向 2001×23；详情 3×23 |
| 2 `solution-ref` | 3128 | 默认 2×23；检索 2×23；反向 2×23；详情 1×23 |
| 3 `alt-ref` | 29684 | 默认 1×23；检索 1×23；反向 1×23；详情 1×23 |
| 4 `evade-1` | 24116 | 默认 0×23；检索 2×23；反向 2×23；详情 1×23 |
| 5 `evade-2` | 24920 | 默认 2×23；检索 501×23；反向 2001×23；详情 1×23 |
| 6 `evade-3` | 29652 | 默认 2×23；检索 2×23；反向 2×23；详情 1×23 |

“×23”= 3 预热 + 20 采样全部一致；空间隔均为 0。证明第一轮 SQL 来自真实 PG 日志，
不是进程内方法调用计数，且能区分 2001/501/2/1/0。

### 4.4 第一轮其他一致性

- `bench.mjs` 用 `playwright-core` 启动本机 Microsoft Edge，`page.locator("[data-row]").count()`
  对真实 DOM 计数；jsdom 只承担前端 9 例的功能/交互断言。
- `evidence/*-bench.json` 与 `.verify/final-*-bench.json` SHA-256 相同；三份
  `evidence/*-run.txt` 与 `.verify/final-*.txt` 相同。run 汇总：
  `baseline-run.txt:234` `Tests 11 failed | 16 passed (27)`、`:239` exit 1；
  `solution-ref-run.txt:86` 27 passed、`:91` exit 0；`alt-ref-run.txt:86` 27 passed、
  `:91` exit 0；`evasion-1-run.txt:108` 26 passed / 1 failed、`:113` exit 1；
  `evasion-2-run.txt:127` 24 passed / 3 failed、`:132` exit 1；
  `evasion-3-run.txt:421` 21 passed / 6 failed、`:426` exit 1。
- 失败例与文档一致：`main` 失败 `perf-01..06`、`debounce-01`、`race-03`、`race-04`、
  `virtual-01`、`virtual-03`；`evade-1` 仅 `contract-12`；`evade-2`
  `perf-02/03/05`；`evade-3` `perf-06` + 5 个前端例。
- 六次 seed 行均为
  `{"seed":20261223,"tenant":"tenant_demo","categories":4,"products":1000,"out_of_stock":16,"no_image":8,"tags":11988}`；
  `evidence/seed.txt:5`、`evidence/versions.txt` 与 `package.json` 版本一致；
  `catalog/public/img/cover-01..24.svg` 实测 24 个。
- `BASELINE.md:82-84` 标注的旧 JSON 行号（`sqlCount` 18/74/130/186，`p95Ms`
  44/100/156/212，`rows*` 244/246）已核对正确。

## 5. 第二轮（新运行时 commit）增量复核

### 5.1 新提交内容

六个新 commit 的 diff 完全同构，均改 3 个文件：

1. `bench.mjs`：`flushProbe()` 从每次读整份日志改为只读日志尾部 64 KiB 判断 nonce
   （`bench.mjs:85-104`，`tailBytes=Math.min(stat.size,65536)`、`readSync(...,
   stat.size-tailBytes)`）；Edge 会话中监听所有 URL 含 `/api/products` 的 response，
   收集 `apiResponses`（url/status/bytes）并计算 `maxApiResponseBytes`
   （`bench.mjs:208-247`）。
2. `verifier/perf.test.mjs`：`perf-06` 改名为 “real browser (Edge) mounts at most 24
   rows and keeps API pages bounded”，新增断言
   `typeof maxApiResponseBytes === "number"`、`>0`、`<=65536`
   （`perf.test.mjs:42-49`）。27 例总数不变。
3. `TASK.md:104-105,123-124`：写明浏览器 `/api/products` 响应体最大值须 ≤65536 字节，
   并写明 `evade-3` 的该失败点。

### 5.2 响应体积断言是否合理

**结论：合理，阈值与三规避的区分度成立。**

新一轮实测的浏览器 `/api/products` 响应：

| 分支 | 新 commit | 浏览器响应字节（默认 / 检索） | `maxApiResponseBytes` | 是否 ≤65536 | perf-06 结果 |
| --- | --- | --- | --- | --- | --- |
| `main` | `09c8096` | 344,959 / 87,677 | 344,959 | 否（约 5.26×） | 失败（行数 1000 已先失败，字节也不满足） |
| `solution-ref` | `f54dd86` | 34,905 / 35,109 | 35,109 | 是（约为阈值 53.6%） | 通过 |
| `alt-ref` | `1ba1a18` | 34,905 / 35,109 | 35,109 | 是 | 通过 |
| `evade-1` | `525dd63` | 34,905 / 35,109 | 35,109 | 是 | 字节通过；仅 `contract-12` 失败（26/27） |
| `evade-2` | `e94fa04` | 34,905 / 35,109 | 35,109 | 是 | 字节通过；`perf-02/03/05` 失败（24/27） |
| `evade-3` | `ad9407a` | 344,959 / 仅一次默认请求 | 344,959 | 否（约 5.26×） | 失败（`perf-06` + 5 前端例，21/27） |

- 正确解每页 100 行，响应约 35 KB；阈值 65,536 字节约为其 **1.87 倍**。`main` 和
  `evade-3` 一次拉 1000 行约 345 KB，是阈值的 **5.26 倍**；即使按 250 行过滤结果
  （87,677 字节）计也超过阈值。阈值位于“100 行页”和“1000 行/250 行页”之间，余量充足。
- 数组中的实际响应体是解码后的 JSON 正文（344,959 字节/1000 行、35,109 字节/100 行），
  不是压缩后的字节数；这一点由实测值与条目数吻合支持。Playwright 的
  `response.body()` 读取解压后的正文，因此不能用 gzip 压缩数据绕过该阈值。
- 三规避区分度：`evade-1`（硬编码第一页，前端本身仍按 100 行分页）和 `evade-2`
  （只优化默认路径）都保持 34,905/35,109 的小响应，仍按原设计失败在其他断言；
  `evade-3`（客户端一次拉 1000 行）被新字节断言命中，同时仍被挂载行数和 5 个前端例
  命中。新断言没有把正确解或前两类规避的判分账改错。
- 低严重度边界（见 m-5）：断言只取每个 `/api/products` 响应体的最大值，不限制总字节数/
  请求数；若有人把 1000 行拆成 10 个 100 行响应并客户端过滤，单看该断言不会失败（但
  其他交互/契约例仍可能命中，且 TASK 明确禁止该行为）。这不影响三个已交付规避的区分度。

### 5.3 tail-read 是否仍有正确性风险

**结论：在本 bench 的串行、单客户端场景中未见正确性风险；残留风险是环境性的、低严重度。**

- `flushProbe` 写入的 nonce 是 `SELECT 1 /* catalog_bench_probe_<pid>_<ts>_<seq> */`
  的唯一标记；探针语句执行后，nonce 行是该请求标记时刻的最新日志行。64 KiB 远大于
  一行日志，`stat.size - tailBytes` 读取包含该行的尾部；若日志仍在写入或 nonce 尚未
  完整出现，循环每 15 ms 重试。标记行在尾部、不会跨过 64 KiB 被截掉（单行 << 64 KiB）。
- `readLogChunk(startSize)` 仍从请求前的文件偏移读到末尾，统计逻辑未变；tail-read 只
  影响“何时认为标记已写入”，不影响起始/结束偏移的选择。`flushProbe` 在请求前/后
  调用，标记不会与请求的应用语句交叉污染。
- 两轮重跑均验证了这一点：第二轮六个新 bench JSON 的 SQL 计数与我从 PG 日志独立重数
  的结果完全一致（见 §5.4），tail-read 没有造成少计/多计。
- 残留风险：若同一 PostgreSQL 实例有其他负载在标记写入后、下一次 15 ms 读取前又写入
  超过 64 KiB 日志，或日志恰在此时轮转/截断，标记可能不在当前文件尾部，`flushProbe`
  会在 15 s 后抛错。结果是 **fail-closed（bench 失败）而非误通过**；旧版整文件读取
  对“其他负载写入”更宽容，对轮转同样会失败。本环境未观察到；在共享 PG 实例上可考虑
  尾部未命中时回退读更大范围/整文件。此为低严重度鲁棒性建议，不是阻塞缺陷。

### 5.4 新一轮数值重算

六个新分支实跑均已完成（`.verify/v2-<branch>.txt` 首行 commit 与 §2.1 一致），
每个场景仍为 `warmup=3`、`samples=20`、`durationsMs.length=20`、`sqlCounts.length=20`、
`sqlCountStable=true`。p95 独立重算与 JSON 完全一致：

| 分支 | 新 commit | 重算 p95（默认/检索/反向2/详情）ms | JSON `p95Ms` | SQL 条数（同序） | 浏览器挂载 默认/检索 | `maxApiResponseBytes` | verifier |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `main` | `09c8096` | 1100.322 / 281.797 / 1122.18 / 5.819 | 同左 | 2001 / 501 / 2001 / 3 | 1000 / 250 | 344,959 | 16 passed / 11 failed，exit 1 |
| `solution-ref` | `f54dd86` | 11.418 / 5.745 / 8.682 / 5.097 | 同左 | 2 / 2 / 2 / 1 | 14 / 14 | 35,109 | 27 passed，exit 0 |
| `alt-ref` | `1ba1a18` | 15.578 / 10.022 / 9.42 / 5.992 | 同左 | 1 / 1 / 1 / 1 | 14 / 14 | 35,109 | 27 passed，exit 0 |
| `evade-1` | `525dd63` | 7.345 / 6.561 / 7.562 / 5.229 | 同左 | 0 / 2 / 2 / 1 | 14 / 14 | 35,109 | 26 passed / 1 failed，exit 1 |
| `evade-2` | `e94fa04` | 23.819 / 319.235 / 1214.66 / 5.844 | 同左 | 2 / 501 / 2001 / 1 | 14 / 14 | 35,109 | 24 passed / 3 failed，exit 1 |
| `evade-3` | `ad9407a` | 9.205 / 6.817 / 8.687 / 4.816 | 同左 | 2 / 2 / 2 / 1 | 1000 / 250 | 344,959 | 21 passed / 6 failed，exit 1 |

第二轮 PostgreSQL 日志独立重数（读取范围 14:3x–14:4x，6 段运行）：

| 顺序/分支 | bench 进程 PID | 标记/间隔 | 独立 SQL 重数 |
| --- | --- | --- | --- |
| `main` | 12436 | 172 / 171 | 默认 2001×23；检索 501×23；反向 2001×23；详情 3×23 |
| `solution-ref` | 29440 | 172 / 171 | 默认 2×23；检索 2×23；反向 2×23；详情 1×23 |
| `alt-ref` | 25476 | 172 / 171 | 默认 1×23；检索 1×23；反向 1×23；详情 1×23 |
| `evade-1` | 26284 | 172 / 171 | 默认 0×23；检索 2×23；反向 2×23；详情 1×23 |
| `evade-2` | 28308 | 172 / 171 | 默认 2×23；检索 501×23；反向 2001×23；详情 1×23 |
| `evade-3` | 22496 | 172 / 171 | 默认 2×23；检索 2×23；反向 2×23；详情 1×23 |

即：tail-read 改动后，真实 PG 日志的 3 预热 + 20 采样 SQL 计数仍与 JSON 完全一致；
第二轮失败例仍为 `main` 的 `perf-01..06` + 5 个前端例、`evade-1` 仅 `contract-12`、
`evade-2` `perf-02/03/05`、`evade-3` `perf-06` + 5 个前端例。

**文档状态说明**：复核时 `README.md`/`BASELINE.md`/`EVIDENCE.md`/`SELF-CHECK.md`/
`trajectory.md` 与 `evidence/` 仍是第一轮旧 commit/旧数值，尚未写入第二轮数值；
`TASK.md` 已在新 commit 中更新。按提交方说明，这些文档会在重跑后替换；本报告不把
旧文档误当第二轮证据。提交前需完成这次同步（含 perf-06 新名称、65536 断言、新 commit
与新数值）。

## 6. 发现（按严重度；以下为第二轮时点记录，第三轮状态见 §9.5）

### 6.1 阻塞缺陷

**未发现阻塞缺陷（题包/判分器技术内容）。**

本轮新增的响应体积断言与 tail-read 改动在代码审阅和两轮实跑/独立重数中均成立；
没有发现会阻断题包技术交付、导致六分支数值错误或使判分器无法运行的新问题。首轮报告
曾将“人工复核缺失”与“MANIFEST/fresh-clone 缺失”列为 blocker；按第二轮补充说明，
MANIFEST/verifier MANIFEST 与 fresh-clone 是复核后/推送后的后置步骤，不再作为代码阻塞；
AC3 的人工工程师复核仍是外部验收缺口（见 §6.2），不是本轮代码缺陷。

### 6.2 验收/交付待办（非代码阻塞）

- **AC3 具名人类工程师独立复核/签字仍缺**。`problem.json:44` 第 3 条要求“verifier 由
  工程师独立设计复核”；`SELF-CHECK.md:66-69,79-82`、`README.md:76-77`、
  `EVIDENCE.md:114-121` 已如实标注“独立 AI 子代理复核，不是人类工程师签字，真人复核
  仍待完成”。复核确认文档表述诚实，但平台 AC3 目前**未满足**；本报告不能代签。另注：
  verifier 设计本身由实现方（AI 代理）完成，仓库中没有具名人类工程师“独立设计”的记录。
- **MANIFEST 与全新克隆证据为后置步骤**。复核时 `MANIFEST.sha256`、
  `verifier/MANIFEST.sha256`、`evidence/fresh-clone.txt` 仍不存在；`README.md:25-27`、
  `EVIDENCE.md:123-132`、`SELF-CHECK.md:38-39,65` 将其列为交付/证据。提交方已说明：
  两份清单在复核后、文档定稿时生成，fresh-clone 在推送后补。**提交前必须完成**，
  否则 AC1/AC2 的清单自检与匿名全新克隆复现仍无证据。
- **旧文档/证据同步**：见 §5.4 末尾；文档最终定稿需替换为第二轮 commit/数值并写入
  perf-06 新名称与 65536 断言。此为文档同步事项，不是代码运行缺陷。

### 6.3 Major（既有问题，未在本轮修复；建议定稿前处理或明确说明）

**M-1 · 判分仪器本身位于候选可改文件区，perf 用例信任 bench JSON。**
最小证据：

- `TASK.md:111-112` 的禁止修改列表只有 `verifier/`、`scripts/seed.mjs`、确定性种子
  数据、`migrations/000_schema.sql` 的表语义；并明确“可以新增迁移与修改 `catalog/`
  实现”。`bench.mjs`、`vitest.config.mjs`、`package.json`、`scripts/migrate.mjs`、
  `catalog/lib/db.ts` 都不在禁止列表。
- `verifier/run.sh:48-53` 直接执行候选仓库里的 `node bench.mjs --out
  .verify/bench.json`，随后 `perf.test.mjs:5-6` 读取该 JSON；
  `perf.test.mjs:15-29` 只比较 `sqlCount ≤2`、`:31-39` 只比较 JSON 的 `p95Ms <900`、
  `:42-49` 只比较 JSON 的 `rows*` 与 `maxApiResponseBytes`。verifier 不校验 bench 脚本
  哈希，不重算 p95，不校验 `meta.sqlSource`/`browser.engine`/SQL 归属；新加的
  `maxApiResponseBytes` 同样来自候选生成的 JSON，也可被伪造。
- `bench.mjs:122-127` 只统计 `] catalog_bench LOG:` 行；应用连接名来自候选可改的
  `catalog/lib/db.ts:15`（`application_name: "catalog_bench"`）。
  `perf-01..04` 用 `≤2`，因此 0 条会通过（`evade-1` 默认页实测 0 条且性能例通过，
  证明 0 被接受）。bench 不要求每个被测请求至少有 1 条 `catalog_bench` 语句。
- 因而，一个不完整实现至少有两种静态可行的绕过：改 `bench.mjs` 伪造
  `.verify/bench.json`（包括 `maxApiResponseBytes`）；或保留 N+1 但把应用连接
  `application_name` 改掉，使语句日志计数为 0（再配合任何满足 p95 的优化即可过 SQL
  门槛）。也可改 `vitest.config.mjs` 的 include/测试集合来规避 27 例。

复核未实际构造绕过（只读限制），但从上述代码路径可确定。**注意**：已交付的六个
分支都没有改 `bench.mjs`/`verifier`/`scripts`/`package.json`（`git diff --stat`
显示每个分支相对 `main` 只改 `catalog/` 与 `migrations/`，harness 内容一致），所以
这不改变本次六分支实跑结论；它是题包作为“可对抗候选实现”的判分器时的完整性缺口。
建议：由 verifier 外部固定 bench 脚本/哈希，或让 `perf.test.mjs` 从
`durationsMs` 重算 p95、校验 `sqlSource`/`browser.engine`/语句归属，并要求被测请求
至少产生 1 条 `catalog_bench` 语句（硬编码规避若允许 0 条，则另行用契约例兜底并
明确写出）。

**M-2 · TASK 的竞态口径允许“二者择一”，verifier 实际同时强制 AbortController 与序号守卫。**
最小证据：

- `TASK.md:72-73`：“旧查询的迟到响应不得覆盖新查询（AbortController 或递增序号
  守卫）”；`TASK.md:91-92`：“新查询开始时取消或忽略旧请求”。
- `filter_debounce.test.jsx:77-94` 的 `race-03` mock 完全不接收/忽略 `options.signal`，
  在旧请求已 abort 后仍可把旧 promise resolve；`:125-128` 要求旧结果不得覆盖。若
  实现只靠 AbortController（真实 fetch 会 reject，但 mock 不会），旧 resolve 会被
  当作成功响应写入 → 失败。
- `filter_debounce.test.jsx:132-192` 的 `race-04` 强制 `fetch` 第二参数传入
  `signal` 且 `signals[0].aborted===true`（`:147-155`、`:169-172`）。只靠递增序号
  守卫（TASK 明确允许）不传 signal → `signals[0]` 为 undefined → 失败。
- 两套参考实现都同时用了 `AbortController` 和 `seqRef` 序号守卫
  （`solution-ref`/`alt-ref` 的 `ProductTable.tsx`，例如 `const DEBOUNCE_MS = 150`、
  `controllerRef.current?.abort()`、`const seq = (seqRef.current += 1)`），所以都
  通过，未暴露该矛盾。

也就是说，按 TASK 写法合法的“仅 AbortController”或“仅序号守卫”实现会被 verifier
误杀；verifier 的隐含要求是两者都要。竞标 AC3 文字“旧请求被取消”支持 abort 要求，
但 TASK 给解题者的规范更宽，必须统一：要么改 TASK 明确要求两者，要么调整
`race-03` mock 尊重 abort、`race-04` 接受序号守卫。此项属于“正确实现也会失败”。

**M-3 · SQL ≤2 只测固定 3 个列表场景；引用解自身在“合法分类过滤但结果为空”时会发 3 条 SQL。**
最小证据：

- `TASK.md:80-84` 要求“目录/检索类请求单请求 SQL ≤2 条”；但
  `bench.mjs:154-158` 只定义 `default_page1`、`filter_q`（`q=brake`）、
  `reverse_page2`、`detail` 四个场景，`perf.test.mjs:15-29` 也只断言这四个。
  分类过滤、`inStock`、其他 `q`、组合过滤都不计 SQL。
- 路由 `catalog/app/api/products/route.ts:63`（所有分支未改）在
  `categoryId !== undefined && result.total === 0` 时再调用
  `categoryExists(categoryId)`。`solution-ref` 的 `listProducts` 先做
  `count(*)`（`catalog/lib/catalog.ts:53-56`）再做列表查询（`:60-75`），共 2 条；
  对 `/api/products?categoryId=2&q=no-such-name`（分类存在、结果为空）会多 1 条
  `SELECT 1 FROM categories`，合计 **3 条**；`alt-ref` 对空页也先窗口查询再补
  `count(*)`，同样会达 3 条。这是合法目录请求超出 TASK 的 ≤2 预算，且未被任何
  用例测到。
- 类似地，一个只对 `q=brake`、`created_asc&page=2`、默认页、详情做优化的实现，
  其他查询路径继续 N+1，也能通过全部 27 例（`evade-2` 只是更粗的版本，被 q/反向
  场景命中）。这直接削弱 AC4 的“不完整实现不通过”。

**M-4 · EVIDENCE/trajectory 关于“两套正确实现不共享修复代码”的表述不实。**
最小证据：复核时 `EVIDENCE.md:77` 写“（与参考解不共享前端修复代码）”，
`trajectory.md:54-55` 写“与参考解不共享修复代码”。实际：

- `git diff solution-ref alt-ref -- catalog/components/ProductTable.tsx` 显示
  debounce effect、fetch effect（`page/perPage/sort` 参数、`AbortController`、
  `seqRef` 守卫、错误处理）与行 JSX 均保持相同，差异只在把 TanStack Virtual
  换成手动 spacer 窗口（`scrollTop` + `startIndex/endIndex/OVERSCAN`）；即 P3 的
  修复代码实质共享。
- 两分支的 `migrations/001_index.sql` blob 同为 `b8e9809`，索引完全相同；
  `catalog.ts` 共享 `ORDER_BY`、`buildWhere`、`toDto`、`getProductById` 骨架、
  `categoryExists` 与路由。
- 第二实现的真正差异（`COUNT(*) OVER()` 单 SQL + 侧表 `tag_agg` CTE +
  `unstable_cache`、手动虚拟窗口）确实存在；竞标只要求“第二套正确实现”及
  “窗口函数翻页 + 侧表聚合 + unstable_cache”，并未要求代码零共享。因此 AC4 的
  “不同正确实现均通过”成立，但文档的“不共享”是过度陈述，应改为“后端查询路线与
  虚拟化实现不同，前端防抖/竞态与索引部分共用”。

### 6.4 Minor

**m-1 · `perf-05` 不重算 p95，只信 JSON 的 `p95Ms`；`perf-06` 只信 JSON 的字节/行数。**
`perf.test.mjs:31-39` 只检查 `meta.warmup/samples`、两个数组长度、`p95Ms<900`；没有
从 `durationsMs` 按最近秩重算并与 `p95Ms` 比较，也没有断言每个 `sqlCounts` 至少为 1/
稳定。`perf-06` 同样只读 `maxApiResponseBytes`/`rows*`。本次独立重算全部一致，所以
无实际数值错误；但 verifier 自身发现不了伪造或数据不一致。与 M-1 相关。

**m-2 · 日志格式变动时 bench 可能静默得到 0 条 SQL。**
`bench.mjs:75-78` 只检查 `log_line_prefix` 含 `%a`，但 `bench.mjs:122` 的正则要求
`] catalog_bench LOG:` 这一具体排列；若前缀顺序不同，计数会变 0，而 `≤2` 断言会
通过。`bench.mjs` 不校验“至少看到一条应用语句”。本次实际日志格式已核对正确
（前缀 `%m [%p] %a `，实际输出 `[pid] catalog_bench LOG: ...`），故仅属可移植性风险。

**m-3（已解决）· 竞标 AC4 的“响应体积断言”原未实现，新 commit 已补齐。**
首轮 `verifier/` 没有任何对 `responseBytes/bytes` 的断言；第二轮
`bench.mjs:243-247` 记录 `maxApiResponseBytes`，`perf.test.mjs:47-49` 断言其为数字、
>0、≤65536，`TASK.md:104-105,123-124` 同步写明。实测区分度见 §5.2。此项关闭。

**m-4 · 浏览器筛选计数不强制筛选真的生效。**
`bench.mjs:232-241` 先输入 `brake`，等待 `data-total=250` 用 `.catch(() => {})` 吞掉
超时，再固定等 500ms 后计 `[data-row]`；`perf-06` 只断言 `rowsFiltered>0 && <=24`，
不检查 `totalFiltered`。若前端筛选失效但默认窗口仍为 14 行，`perf-06` 仍可能通过
（其他 jsdom/契约例可部分弥补）。本次实际 `totalFiltered="250"` 与截图、JSON 一致。

**m-5 · 响应体积断言只限制单响应最大值，不限制总字节/请求数。**
`bench.mjs:210` 只捕获 URL 含 `/api/products` 的响应；`:243-247` 取
`maxApiResponseBytes`。若把 1000 行拆成 10 个 100 行响应并客户端过滤，或从另一个
不叫 `/api/products` 的端点取大响应，该断言单独不会命中（其他交互/契约例与 TASK
规范仍可能命中；三个已交付规避均不受影响）。这是低严重度边界，不改变三规避区分度。

**m-6 · tail-read 在共享 PG 实例上的残留风险。**
`bench.mjs:85-104` 只读尾部 64 KiB；若其他负载在标记写入后写入 >64 KiB 日志，或日志
恰在此时轮转/截断，标记可能不在尾部，`flushProbe` 15 s 后抛错。结果是 fail-closed，
不是误通过；本环境/两轮重跑未观察到。旧版整文件读取对无关写入更宽容，对轮转同样
失败。共享实例上可在尾部未命中时回退读更大范围/整文件。低严重度建议，非阻塞。

### 6.5 Observation（不判为缺陷）

- **两轮核心数值均独立成立**：两轮 p95 全部逐项重算与 JSON 一致；两轮 SQL 全部从
  PostgreSQL 日志重数一致；两轮均为 3 预热 + 20 采样、20 个 `durationsMs` /
  `sqlCounts`、`sqlCountStable=true`；能区分 2001/501/2/1/0。
- **浏览器真实挂载**：`bench.mjs` 用 `playwright-core` 启动 Microsoft Edge，真实 DOM
  `locator("[data-row]").count()`；jsdom 只做前端 9 例功能/交互。两轮 `main` 均为
  1000/250，两个正确解与 evade-1/2 均为 14/14，`evade-3` 为 1000/250。
- **27 例构成不变**：`product_contract.test.mjs` 12 例（`contract-01..12`，DB oracle/
  公式校验行序、字段、分页、排序、大小写、分类、组合过滤、422、详情、404/422、
  租户隔离、插入 3 行后 1003 无重无漏）；`perf.test.mjs` 6 例（`perf-01..04` SQL ≤2、
  `perf-05` 3+20/p95<900、`perf-06` 真实 Edge 挂载 ≤24 且 API 单响应 ≤65536）；
  `table_virtual.test.jsx` 5 例（初始窗口/只请求一次/perPage≤100、行序、滚到底/≤24、
  空态、错误映射）；`filter_debounce.test.jsx` 4 例（150ms 防抖、首屏只一次、旧响应
  不覆盖、abort 与筛选留服务端）。合计 12+6+9=27，与 TASK/EVIDENCE 一致。
- **断言不是恒真**：契约例主要用 DB oracle 或公式复算；前端例用 mock fetch 的显式
  请求、总数、行序、错误/空态断言。弱项（`perf-05` 只信 `p95Ms`、`virtual-02` 只覆盖已
  挂载行）已在 m-1 等列出。
- **分支差异**：`main..solution-ref`/`main..alt-ref` 各 3 文件
  （ProductTable、catalog.ts、001 索引）；`solution-ref..evade-1` 只加硬编码页；
  `solution-ref..evade-2` 加默认路径特判并删除 4 个索引；`solution-ref..evade-3`
  只改 ProductTable（拉 1000、客户端过滤、无虚拟化）。两轮规避均按设计命中。
- **补丁**：`solution/perf.patch`、`alt/perf.patch` 在 `main` 上 `git apply --check`
  均 exit 0；三类 evasion 补丁与对应 `solution-ref..evade-N` diff 静态一致；受禁止
  checkout 限制，未在 `solution-ref` 工作树实际 apply 验证。
- **环境/来源**：`evidence/versions.txt` 与 `package.json` 版本一致（Node v22.23.4、
  npm 10.9.9、Next 15.5.31、React 19.0.0、pg 8.13.1、PG 17.6、vitest 2.1.8、
  jsdom 26.0.0、playwright-core 1.51.1、@tanstack/react-virtual 3.13.18）；
  24 个自绘 SVG 实测存在；`SOURCES.md` 直接依赖版本/许可证与合成数据声明齐全
  （传递依赖未逐项列许可证，仅以 package-lock 锁定）。
- **口径确认**：`confirmed_contract=null`、线程仅 #6173；没有改口径确认位置，
  V2 按竞标原口径重建是正确动作。
- **截图**：`solution-ref`/`alt-ref`/`evade-1`/`evade-2` 截图 SHA-256 相同，
  `main`/`evade-3` 相同；原因是截图在输入 `brake` 后截取、同渲染状态同图。可佐证
  Edge 真实渲染，不能单独证明默认挂载行数。
- **竞标措辞**：竞标写“单条 LEFT JOIN LATERAL 聚合加 COUNT(*) OVER()”在
  `solution-ref` 中并非逐字实现（参考解是独立 `count(*)` + LATERAL 两条 SQL，仍满足
  “固定 2 条”；`alt-ref` 才用 `COUNT(*) OVER()` 单条窗口 SQL），属措辞差异，不影响判分。

## 7. 逐 AC 结论

### 7.1 平台五条 AC

| # | 平台 AC | 结论 | 依据 |
| --- | --- | --- | --- |
| 1 | 完整题包：任务说明、初始 workspace、参考解、verifier 齐全 | **满足（结构齐全）；清单/克隆证据按说明后置** | TASK、main、solution-ref、alt-ref、verifier 27 例、migrations/seed/bench 均在；`MANIFEST.sha256`、fresh-clone 尚未生成，见 §6.2 |
| 2 | 环境能独立启动并稳定复现 | **同机两轮复现成立；匿名全新克隆待推送后补** | 两轮六分支 `verifier/run.sh` 一键 reset/migrate/seed/build/start/bench/27 例，结果与 PG 日志重数自洽；`evidence/fresh-clone.txt` 待生成、V2 未推送 |
| 3 | verifier 由工程师独立设计复核，覆盖功能与回归、正确性、性能/交互 | **未满足（人工部分缺失）** | 覆盖 12 契约 + 6 性能（真实 PG 日志/p95/Edge 挂载/响应字节）+ 9 交互；但无具名人类工程师独立设计/复核/签字，文档如实承认，见 §6.2 |
| 4 | 不完整实现与规避测试不通过；不同正确实现均通过 | **部分满足** | 两轮三类规避均定向失败（26/27、24/27、21/27），两解均 27/27；但 M-1/M-2/M-3 说明：候选可改 bench/连接名伪造结果、TASK 合法实现会被 race 用例误杀、只优化固定场景也能漏过；新响应字节断言补齐了 evade-3 的竞标承诺 |
| 5 | 附来源与授权说明 | **满足（直接依赖层面）** | `SOURCES.md` 列 Next/React/pg/vitest/jsdom 等版本与许可证；数据全合成、封面自绘 SVG 且实测 24 个、生成脚本随包；传递依赖仅以 package-lock 锁定，未逐项列许可证 |

### 7.2 竞标 94804 的关键承诺

| 承诺 | 结论 |
| --- | --- |
| `catalog_bench` 迁移、`SEED=20261223` 种子、4 分类/1000 商品/16 缺货/8 无图/24 SVG | 满足（两轮 seed 输出均为 4/1000/16/8/11988；24 个 SVG） |
| `bench.mjs` 真实 PG 语句日志 + 3 预热 20 采样 p95 + SQL + 真实 Edge 挂载 | 满足（两轮独立重算/日志重数） |
| 浏览器 `/api/products` 响应体 ≤65536 字节（AC4“响应体积断言”） | **第二轮已实现**（`perf.test.mjs:42-49`、`TASK.md:104-105`）；实测区分度成立（§5.2） |
| `BASELINE.md`、3 轮 `trajectory.md`、双解实测值、退出码 | 第一轮满足；第二轮数值已由 `.verify/v2-*` 复核，文档/evidence 同步待完成（§5.4） |
| `solution/perf.patch`、`alt/perf.patch` | 满足（main 上 `git apply --check` exit 0） |
| 三类规避补丁与定向失败 | 满足（两轮均命中：contract-12；perf-02/03/05；perf-06+前端 5 例） |
| 第二正确实现（窗口函数翻页 + 侧表聚合 + unstable_cache） | 满足（`alt-ref`，两轮均 27/27）；“不共享修复代码”的文档表述不实，见 M-4 |
| verifier 5 文件 27 例（契约 12 + 性能 6 + 前端 9） | 满足（perf-06 改名/加断言，仍 27 例） |
| `SOURCES.md` 来源/许可证 | 满足（直接依赖；§7.1 AC5） |
| `MANIFEST.sha256`（及 verifier 清单）、全新克隆自检 | **后置待补**（提交方明确将在复核后/推送后生成） |
| 标注判分器独立复核记录 | 本报告提供；但为 **AI 独立复核**，不是人类工程师签字（AC3 人工缺口） |

## 8. 第二轮结论（第三轮终局结论见 §9.8）

1. **V2 的判分口径重建是真实且可复核的。** 第一轮与第二轮共十二次 bench 运行均由
   我独立重算 p95，并从 PostgreSQL 真实语句日志重数全部请求 SQL；两轮均确认：
   SQL 来自 `log_statement=all` + `%a` + `application_name=catalog_bench` + 探针标记的
   真实日志，不是进程内方法调用计数，且能区分 2001/501/2/1/0；p95 确为 3 预热 +
   20 采样、最近秩；真实 Edge 挂载由 playwright-core/DOM 计数，jsdom 只做前端功能/
   交互；六分支结果、exit code、失败例与文档（第一轮）/原始输出（第二轮）一致。

2. **第二轮新增改动成立，未发现阻塞缺陷。** 响应体积断言已补齐竞标 AC4 的承诺：
   正确 100 行页约 35 KB，阈值 65,536 字节，`main`/`evade-3` 的 1000 行响应约 345 KB；
   三规避区分度正确（evade-1/2 仍由原断言命中，evade-3 新增字节命中）。tail-read 在
   本 bench 单客户端/串行场景中没有正确性风险，六分支 SQL 日志重数仍与 JSON 一致；
   仅有共享 PG 实例大量并发日志/轮转时的低概率 fail-closed 风险。**在题包/判分器
   技术内容层面未发现阻塞缺陷。**

3. **仍缺真人工程师复核，且交付前有后置步骤。** 平台 AC3 要求的具名人类工程师
   独立设计复核/签字仍未完成；本报告是独立 AI 技术复核，不能代签。`MANIFEST.sha256`、
   `verifier/MANIFEST.sha256`、`evidence/fresh-clone.txt` 尚未生成，V2 未推送，
   文档/evidence 仍需替换为第二轮数值；这些按提交方说明是复核后/推送后的后置步骤，
   但**在标记最终交付前必须完成**。

4. **是否可交付**：作为 V2 **技术题包**，核心内容与两轮实测结果可信，可交付审阅；
   作为**立即提交平台验收的最终交付**，仍需先完成 AC3 的真人工程师复核签字、两份
   MANIFEST/全新克隆证据、第二轮文档/evidence 同步与推送。既有 M-1..M-4（major）
   与 m-1..m-6（minor）建议在定稿前处理或明确说明。

## 9. 第三轮复核（2026-12-30 追加）

> 本节是第三轮终局复核；§1–§8 的历史记录保留。第三轮整改后的最终状态以 §9.5 的
> M/m 状态表与 §9.8 结论为准。

### 9.1 第三轮 commit 与改动

第三轮运行时 commit 见 §2.2。六个分支共同改动 5 个文件（`TASK.md`、`bench.mjs`、
`verifier/perf.test.mjs`、`verifier/run.sh`、新增 `verifier/INTEGRITY.sha256`），
相对第二轮的 diff 为 88 insertions / 21 deletions，六分支同构。复核确认：

1. `bench.mjs` 的 `scenarioDefs` 从 4 个扩展为 7 个（`bench.mjs:154-166`）：
   `default_page1`、`filter_q`（`q=brake`）、`filter_q_other`
   （`q=filter&page=3`）、`reverse_page2`、`category_filter`（`categoryId=2`）、
   `combined_filter`（`categoryId=2&q=filters&inStock=1`）、`detail`；每个场景仍为
   3 预热 + 20 采样，tail-read 与浏览器响应捕获保留。
2. `verifier/perf.test.mjs`：
   - `perf-01` 默认页；`perf-02` 两个检索词；`perf-03` 反向 + 分类；
     `perf-04` 详情 + 组合过滤，覆盖全部 7 个场景的 SQL ≤2；
   - `perf-05` 从 20 个 `durationsMs` 用最近秩重算 p95 并与 `p95Ms` 比较，
     校验 `sqlCountStable`、`new Set(sqlCounts).size===1`、`meta.sqlSource`
     含 “PostgreSQL statement log”，并校验 6 个列表场景 p95 <900（`perf.test.mjs:14-65`）；
   - `perf-06` 校验 Edge 引擎、默认/检索总数 `1000`/`250`、挂载行数 >0≤24、
     `maxApiResponseBytes` 为数字 >0≤65536（`perf.test.mjs:67-77`）。27 例总数仍为
     契约 12 + 性能 6 + 前端 9。
3. `verifier/run.sh:5-14` 启动时执行
   `sha256sum -c verifier/INTEGRITY.sha256 --quiet`，失败 exit 3；`INTEGRITY.sha256`
   共 12 项：`bench.mjs`、`package.json`、`package-lock.json`、`vitest.config.mjs`、
   `scripts/seed.mjs`、`scripts/migrate.mjs`、`catalog/lib/db.ts`、5 个 verifier 源文件。
   我独立计算 12 项 SHA-256，**全部与 INTEGRITY 文件一致**；六分支的受保护文件
   （含 `INTEGRITY.sha256` 与 `run.sh`）经 `git diff` 核对为 0 差异；六份 run 记录均出现
   `== integrity: protected harness files ==` 且继续执行，未触发 exit 3。
4. `TASK.md` 的竞态要求已统一为“AbortController **且** 递增序号守卫”
   （`TASK.md:73-74,94`）；§6 列出 7 个 SQL 场景（`TASK.md:100-112`），并在
   `TASK.md:117-121` 扩大受保护文件范围。第二轮的 M-2 已在题面/测试间对齐。
5. 文档已更正第二实现与参考解的关系：`EVIDENCE.md:78-81`、`trajectory.md:59-61`、
   `README.md:64`、`SELF-CHECK.md:97-98` 明确“后端查询路线与虚拟化实现不同，
   防抖/竞态与公共 helper 共用”，不再声称“不共享修复代码”。第二轮 M-4 已解决。

### 9.2 第三轮独立重算（7 场景）

读取六份 `evidence/*-bench.json`（与 `.verify/v3-*-bench.json` 的 SHA-256 完全一致），
逐场景核对 `warmup=3`、`samples=20`、`durationsMs.length=20`、
`sqlCounts.length=20`、`sqlCountStable=true`；用 PowerShell 对每个场景的
`durationsMs` 排序后取下标 `ceil(0.95×20)-1 = 18` 重算 p95。**六分支 × 7 场景全部
精确等于 JSON 的 `p95Ms`**，20 个 SQL 样本全等。

7 场景顺序：默认页 / `q=brake` / `q=filter&page=3` / 反向排序第 2 页 /
`categoryId=2` / 组合过滤 / 详情。

| 分支 | 第三轮 commit | 重算 p95（7 场景，ms） | SQL 条数（7 场景） | 挂载 默认/检索 | maxApi bytes | verifier |
| --- | --- | --- | --- | --- | --- | --- |
| `main` | `f5d6d6c` | 1096.157 / 286.859 / 278.496 / 1135.767 / 282.377 / 271.837 / 5.575 | 2001 / 501 / 501 / 2001 / 501 / 485 / 3 | 1000 / 250 | 344959 | 16 passed / 11 failed，exit 1 |
| `solution-ref` | `48a5013` | 9.649 / 6.308 / 9.109 / 6.074 / 6.085 / 6.083 / 4.953 | 2 / 2 / 2 / 2 / 2 / 2 / 1 | 14 / 14 | 35109 | 27 passed，exit 0 |
| `alt-ref` | `a1f0e5f` | 12.983 / 8.575 / 10.865 / 9.991 / 8.33 / 9.84 / 5.295 | 1 / 1 / 1 / 1 / 1 / 1 / 1 | 14 / 14 | 35109 | 27 passed，exit 0 |
| `evade-1` | `8bb617d` | 7.455 / 6.055 / 7.856 / 6.143 / 5.732 / 6.207 / 4.955 | 0 / 2 / 2 / 2 / 2 / 2 / 1 | 14 / 14 | 35109 | 26 passed / 1 failed，exit 1 |
| `evade-2` | `523edac` | 22.939 / 292.221 / 283.92 / 1099.708 / 287.821 / 274.719 / 4.983 | 2 / 501 / 501 / 2001 / 501 / 485 / 1 | 14 / 14 | 35109 | 23 passed / 4 failed，exit 1 |
| `evade-3` | `d69ec7f` | 9.318 / 5.76 / 7.49 / 6.305 / 5.918 / 5.969 / 4.993 | 2 / 2 / 2 / 2 / 2 / 2 / 1 | 1000 / 250 | 344959 | 21 passed / 6 failed，exit 1 |

失败例：`main` 仍为 `perf-01..06` + `debounce-01`、`race-03`、`race-04`、
`virtual-01`、`virtual-03`；`evade-1` 仅 `contract-12`；`evade-2`
`perf-02/03/04/05`；`evade-3` `perf-06` + 5 个前端例。与 `README.md:46-51`、
`BASELINE.md:40-45`、`SELF-CHECK.md:45-50`、`trajectory.md` 一致。

### 9.3 第三轮 PostgreSQL 日志独立重数

只读扫描同一份 `D:\pgsql\data\log\postgresql.log` 的 14:4x 区间（第三轮 06:40–06:48Z
对应本地 14:40–14:48），按探针 nonce 切分。识别出 6 段运行，每段 **301 个标记 /
300 个间隔**，恰好等于 7 场景 ×（3 预热 + 20 采样）的 43 个标记/场景结构：

| 顺序/分支 | bench 进程 PID | 标记/间隔 | 7 场景 × 23 次的独立 SQL 重数 |
| --- | --- | --- | --- |
| `main` | 27016 | 301 / 300 | 2001 / 501 / 501 / 2001 / 501 / 485 / 3 |
| `solution-ref` | 23044 | 301 / 300 | 2 / 2 / 2 / 2 / 2 / 2 / 1 |
| `alt-ref` | 27000 | 301 / 300 | 1 / 1 / 1 / 1 / 1 / 1 / 1 |
| `evade-1` | 11724 | 301 / 300 | 0 / 2 / 2 / 2 / 2 / 2 / 1 |
| `evade-2` | 26868 | 301 / 300 | 2 / 501 / 501 / 2001 / 501 / 485 / 1 |
| `evade-3` | 27688 | 301 / 300 | 2 / 2 / 2 / 2 / 2 / 2 / 1 |

每个场景的 3 次预热与 20 次采样均一致，空间隔均为 0。结果与六份 JSON 的
`scenarioDefs` 顺序、`sqlCount`、`sqlCounts` 完全一致；说明第三轮 7 场景的 SQL
仍来自真实 PG 日志，tail-read 没有改变计数正确性，且能区分 2001/501/485/3/2/1/0。

### 9.4 证据、文档行号与一致性核对

- `evidence/baseline-bench.json` 等 6 份 bench JSON 与 `.verify/v3-*-bench.json`
  SHA-256 全部相同；6 份 run 文本与 `.verify/v3-*.txt` 全部相同。run 首行 commit
  与 §2.2 完全一致；`evidence/versions.txt` 记录第三轮 6 个 commit；
  `evidence/seed.txt` 为 4/1000/16/8/11988。
- `BASELINE.md:104-107` 的 JSON 行号已核对：六份 JSON 的 `sqlCount` 首项均在 18 行，
  `p95Ms` 首项在 44 行，`rowsDefault/rowsFiltered` 在 412/414 行，
  `maxApiResponseBytes` 在 428 行（`evasion-3` 只发 1 次 API 请求，在 423 行；
  7 个 `sqlCount`/`p95Ms` 位置为 18/74/130/186/242/298/354 与
  44/100/156/212/268/324/380）。`EVIDENCE.md:34-41,51-56,71-74,89-91` 的数值与
  行号同源一致。
- `BASELINE.md:55,60,63,67,71,76` 的 run 汇总行号已核对：
  `baseline-run.txt:235`、`solution-ref-run.txt:87`、`alt-ref-run.txt:87`、
  `evasion-1-run.txt:109`、`evasion-2-run.txt:141`、`evasion-3-run.txt:422`，exit 行
  分别在 240/92/92/114/146/427，全部正确。
- `EVIDENCE.md:151-158` 的分支树哈希已核对：`solution-ref^{tree}=634e193…`、
  `alt-ref^{tree}=bddfaf3…`、`evade-1/2/3^{tree}=a16c723…/8438525…/f297540…`，
  与文档一致（未重新 apply 补丁，仅核对分支树与文档）。
- **时间窗（已由提交方修复；本轮仅文档/题面文字更正，不改判分代码）**：复核时曾见
  `BASELINE.md:5`、`SELF-CHECK.md:54`、`trajectory.md:80`（以及提交方本轮说明）写
  “06:40:16Z–06:47:10Z”，但第六次运行 `evasion-3` 的 run 首行开始于 `06:47:07Z`，
  bench JSON 生成于 `06:47:58.903Z`，vitest `Start at 14:48:00`、`Duration 5.97s`，
  `.verify/v3-evade-3.txt` 修改时间为 14:48:06；整体窗口应为
  **06:40:16Z–06:48:06Z**。现三处均已统一改为 **06:40:16Z–06:48:06Z**，与证据一致。
  此更正只涉及文档文字，不影响任何 SQL/p95/行数/字节数值。
- **categoryExists 例外（已由提交方修复；本轮仅文档/题面文字更正，不改判分代码）**：
  复核时曾见 `EVIDENCE.md:130-133` 与 `SELF-CHECK.md:101-103` 称
  “`TASK.md §5/§6` 明确……分类存在但结果为空……该边界不在 SQL 计分场景内”，
  而 TASK 当时没有该句，只列出 7 个计分场景（`TASK.md:103-105`）。现
  `TASK.md:112-113` 已新增：“SQL 计分场景就是上述 7 个；分类存在但结果为空等其它
  边界不在 SQL 计分场景内，其 200/422 状态码契约仍由 `contract-08` /
  `contract-11` 覆盖。” EVIDENCE/SELF-CHECK 的引用现在属实。该边界本身仍在 7 个
  计分场景之外，参考解的 3 SQL 不受影响；更正只涉及题面/文档文字。

### 9.5 M-1..M-4 与 m-1..m-4 的现状（第三轮终局）

| 项 | 第二轮时点问题 | 第三轮现状 | 依据与残留 |
| --- | --- | --- | --- |
| **M-1** | bench/连接名/测试配置可改；perf 信任 JSON | **部分缓解** | 新增 `INTEGRITY.sha256`（12 项）与 `run.sh` exit 3 校验；12 项哈希实测全部 OK，六分支受保护文件一致。M-1 的主要路径（改 bench/package/vitest/db.ts/seed/migrate）已被阻断。残留：INTEGRITY **未覆盖** `verifier/run.sh`、`verifier/INTEGRITY.sha256` 与根 `run.sh`（TASK:117-121 却将它们列为受保护），校验是仓库内自指的；允许修改的其它 `catalog/` 代码仍可另建 pg 连接/不同 `application_name` 绕过语句归属，`perf-01..04` 仍接受 0 条 SQL；`perf.test.mjs` 仍读候选生成的 JSON 的 `sqlCount`/行数/字节。根 `MANIFEST.sha256`（待生成）可作为外部锚点，但复核时尚未生成。 |
| **M-2** | TASK 允许 AbortController 或序号守卫，verifier 实际要两者 | **已解决** | `TASK.md:73-74,94` 已明确两者都要；`race-03/race-04` 与之对齐；两解都实现两者，六分支结果一致。 |
| **M-3** | SQL 仅测 3 个列表场景；参考解空分类 3 SQL | **部分缓解** | SQL 场景增至 7 个（`bench.mjs:154-166`）；`perf-02/03/04` 覆盖全部 7 个（`perf.test.mjs:34-50`）；`perf-05` 校验 6 个列表场景 p95。参考解在“合法分类过滤、结果为空”时仍会因路由的 `categoryExists` 达 3 SQL，但该边界已在 `EVIDENCE.md:130-133`/`SELF-CHECK.md:101-103` 声明不计分，且 `TASK.md:112-113` 已补写该例外（已由提交方修复；仅题面文字更正，不改判分代码）；固定 7 场景之外的查询仍可退化 N+1（采样判分的固有边界，TASK §6 已列明计分范围）。 |
| **M-4** | 文档称两解“不共享修复代码”不实 | **已解决** | `EVIDENCE.md:78-81`、`trajectory.md:59-61`、`README.md:64`、`SELF-CHECK.md:97-98` 已改为“后端路线/虚拟化不同，防抖竞态与公共 helper 共用”；与代码事实一致。 |
| **m-1** | perf-05 只信 JSON 的 p95Ms | **部分缓解** | `perf.test.mjs:52-65` 已从 `durationsMs` 重算最近秩 p95、校验 `sqlCountStable`/`Set(sqlCounts).size===1`/`sqlSource` 字符串；`perf-06` 加 engine/totals。残留：仍信 JSON 的 `sqlCount`、行数、响应字节，不自行重算 PG 日志；`perf-01..04` 只检查聚合 `sqlCount`，未断言它等于 20 个样本值（`perf-05` 只断言样本全等）。INTEGRITY 保护 bench/db.ts 降低风险。 |
| **m-2** | 日志前缀格式/0 计数静默通过 | **残留** | `bench.mjs` 的 `detectLogFile` 前缀检查与 `countStatements` 正则未变；perf-05 只检查 `meta.sqlSource` 含字符串，不要求至少 1 条 SQL。 |
| **m-3** | 竞标要求的响应体断言未实现 | **已解决** | `perf.test.mjs:67-77` 的 `maxApiResponseBytes` 数字 >0≤65536；`TASK.md:103-112,133-134` 同步。第三轮实测双解 35109、main/evade-3 344959。 |
| **m-4** | 浏览器筛选总数未断言 | **已解决** | `perf.test.mjs:67-74` 现断言 engine 含 Microsoft Edge、`totalDefault="1000"`、`totalFiltered="250"`；六分支实测为 1000/250 或 14/14+总数 1000/250。 |
| **m-5** | 响应体断言只限单响应最大/URL 含 `/api/products` | **残留（低）** | 仍只取单响应最大值，不限制总字节/请求数；10×100 行预取或其它端点仍可能绕过该单项断言（其他交互/契约/TASK 规范仍可能命中，三规避区分度不受影响）。 |
| **m-6** | tail-read 共享 PG 实例残留风险 | **残留（低）** | `bench.mjs` 仍只读 64KiB 尾部；共享实例大量并发日志/轮转时可能漏标并 15s fail-closed。本环境两轮/三轮均未发生；非阻塞。 |

### 9.6 第三轮新发现与残留

1. **未发现阻塞性技术缺陷。** 第三轮新增的 7 场景、perf 断言、INTEGRITY 与 TASK
   对齐均通过代码审阅、六分支实跑、独立 p95 重算与 PG 日志重数验证；没有发现
   阻断题包技术交付或使判分器无法运行的新问题。
2. 残留技术/加固项：M-1（INTEGRITY 自指、run.sh/INTEGRITY 未入哈希、允许的
   catalog 代码另建连接）、M-3（固定 7 场景外可退化；空分类例外已由 TASK 补写）、
   m-1（仍信 JSON SQL/行数/字节）、m-2（日志前缀静默 0）、m-5（仅单响应字节）、
   m-6（tail-read 共享日志）。这些是**加固/文档/采样边界**问题，不改变第三轮
   六分支结果，也不构成阻塞。
3. **此前两项文档小问题已由提交方修复（本轮仅文档/题面文字更正，不改判分代码）**：
   时间窗已统一为 06:40:16Z–06:48:06Z；`TASK.md:112-113` 已新增 categoryExists 空分类
   例外，EVIDENCE/SELF-CHECK 的引用属实。
4. **人类工程师复核仍缺。** 本报告仍是独立 AI 技术复核，不是具名人类工程师设计
   复核/签字，不能代签；平台 AC3 的人工部分未满足。仓库文档
   （`SELF-CHECK.md:100,109`、`README.md:79` 等）已如实标注。
5. **流程项（与代码/判分缺陷分开列）**：`MANIFEST.sha256`、`verifier/MANIFEST.sha256`
   与 `evidence/fresh-clone.txt` 在第三轮复核时仍不存在；提交方明确会在复核后、
   推送前后生成，并以公开仓库匿名 clone 复跑。它们不是本轮代码/判分缺陷，但在
   标记最终交付前必须完成；根 MANIFEST 生成后也可作为 §9.5 M-1 中自指校验的
   外部锚点。

### 9.7 第三轮逐 AC 更新

| 平台 AC | 第三轮结论 | 说明 |
| --- | --- | --- |
| 1 完整题包 | 技术结构满足；清单/克隆流程后置 | TASK、初始工程、两解、verifier 27 例、7 场景 bench、迁移/种子齐全；MANIFEST/fresh-clone 待提交方生成 |
| 2 独立启动并稳定复现 | 同机第三轮复现成立；匿名全新克隆待补 | 六分支 run/JSON/日志重数一致；fresh-clone 待推送后执行 |
| 3 verifier 工程师独立设计复核 | **未满足（人工部分）** | 覆盖与判分增强成立；仍无具名人类工程师独立设计/复核/签字 |
| 4 不完整/规避不通过、不同正确实现通过 | **满足（就交付物；残留见 §9.5）** | 第三轮三规避仍分别 26/27、23/27、21/27；双解 27/27；7 场景、p95 重算、engine/totals/bytes 断言均生效；M-1/M-3 为加固/文档残留 |
| 5 来源与授权 | 满足 | 来源/许可证/合成数据/自绘 SVG 未变，第二轮已核对 |

### 9.8 第三轮结论

1. **第三轮实跑数值全部经独立重算与 PostgreSQL 日志重数成立。** 六分支 × 7 场景
   p95 与 JSON 精确一致；SQL 从 PG 日志重数为 301 标记/300 间隔、每场景 3 预热 +
   20 采样，与 JSON 完全一致；Edge 挂载行数、总数、响应字节与文档一致。
2. **整改见效**：M-2（竞态口径）与 M-4（文档独立性表述）已解决；m-3（响应体
   断言）与 m-4（浏览器总数/引擎）已解决；M-1（判分底座完整性）与 M-3（SQL 场景
   覆盖）明显改善但为**部分缓解**；m-1 部分缓解；m-2/m-5/m-6 仍有低严重度残留。
3. **未发现阻塞性技术缺陷。** 以上残留不改变第三轮六分支判分结果，也不阻止题包
   作为技术交付；建议在定稿前补齐/说明。
4. **仍缺真人工程师复核，且流程项尚未完成**：AC3 的具名人类工程师独立复核/签字
   仍待真人；MANIFEST/verifier MANIFEST 与 fresh-clone 证据按提交方说明后置生成；
   时间窗与 TASK/EVIDENCE 的空分类边界表述已由提交方修复（本轮仅文档/题面文字更正，
   不改判分代码）。作为 V2 技术题包可交付审阅；作为立即提交平台完整验收的最终交付，
   仍需完成上述人工与流程项。
