# 验收标准 ↔ 证据对照（18954）

| # | 验收标准（工单原文摘要） | 对应证据 |
| --- | --- | --- |
| 1 | 任务说明、初始 workspace、参考解、verifier 齐全 | `TASK.md`（题面+契约+判分口径）；`main`（初始 workspace，三缺陷在位）；`solution-ref` 分支与 `solution/fix.patch`（参考解）；`verifier/`（4 文件 27 例 + `run.sh`） |
| 2 | 环境能独立启动并稳定复现 | `evidence/7_npm_ci.txt`（npm ci exit 0）；`evidence/9_build_types{,_solution,_alt}.txt`（三分支 tsc+next build exit 0）；`evidence/8_independent_boot.txt`（next start 3125 + 9 步 curl 实测回显）；`evidence/10_fresh_clone.txt`（全新空目录 clone 复现全部判分账）；`evidence/versions.txt` |
| 3 | verifier 独立设计，覆盖功能与回归，含正确性检查，适用时含性能/交互 | 契约 6 例（c1–c6：状态码、字段、派生值当场回算）+ 回归 6 例（r1–r6：排序、检索计数、过滤组合、边界、列表详情同源）+ 访问模式 5 例（n1–n5：语句数阈值 ≤12/≤2，n4 计数器自检）+ 前端交互 10 例（w1–w10：窗口行数、滚动翻页、防抖、竞态、错误映射、空态、行序）；设计口径见 TASK.md §4 |
| 4 | 不完整实现与规避测试不通过；不同正确实现均通过 | `solution-ref`=27/27（`evidence/2_solution_vitest.txt`）；`alt-ref`=27/27（`evidence/3_alt_vitest.txt`，预联表视图 1 条语句 + AbortController 另一路线）；`evade-1/2/3` 各 1 failed/26 passed 且精确命中 n3/w2/w6（`evidence/evasion/evasion-*-vitest.txt` + 对应补丁）；补丁路径复验：main 打补丁后判分账与分支一致（`evidence/10_fresh_clone.txt`） |
| 5 | 附来源与授权说明 | `SOURCES.md`（构建来源、许可证表当场回读、无真实数据声明） |

## 判分账（原始输出索引）

| 场景 | 期望 | 文件 |
| --- | --- | --- |
| main（初始 workspace） | 8 failed / 19 passed (27)，挂 n1/n2/n3/n5+w1/w2/w4/w6 | `evidence/1_baseline_vitest.txt` |
| solution-ref | 27 passed | `evidence/2_solution_vitest.txt` |
| alt-ref | 27 passed | `evidence/3_alt_vitest.txt` |
| evade-1（只批量化浏览路径） | 1 failed / 26 passed，挂 n3 | `evidence/evasion/evasion-1-vitest.txt` |
| evade-2（固定渲染前 24 行） | 1 failed / 26 passed，挂 w2 | `evidence/evasion/evasion-2-vitest.txt` |
| evade-3（无竞态守卫） | 1 failed / 26 passed，挂 w6 | `evidence/evasion/evasion-3-vitest.txt` |

## verifier 稳定性说明（如实记录）

采集过程中实测发现：vitest 2.1.8 的 `pool: "forks"` 在 Windows 上偶发
`EPERM`（写系统临时目录被拒），导致一个测试文件整份不被收集且仅报
Unhandled Error——同一判分账连跑 5 次出现 2 次。已改用 `pool: "threads"`
（各分支 `vitest.config.ts` 同一提交），改后基线连跑 5 次、solution/alt 各双跑、
三个 evade 各双跑，全部稳定收集 27 例。修复提交信息中记录了原因，
该调整不改变任何断言与阈值。
