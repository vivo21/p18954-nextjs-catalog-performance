【单号 18954 · Next.js 零件目录性能题包（接口 N+1 / 全表挂载 / 无防抖无竞态）】delivering / 2026-12-24

一道完整的「Next.js 全栈·困难·性能优化」题：零件目录三处性能缺陷
（目录接口逐行取联表数据 2001 条语句 / 页面全表挂载 1000 行进 DOM /
搜索无防抖且旧响应覆盖新响应），修复方案与 27 例 verifier 齐全。

## 目录结构

```
TASK.md                     题面：三处缺陷、接口契约、判分口径
server/db.ts                数据层：每个方法 = 一条 SQL；queryCount() 计数器
app/                        Next 15 App Router：3 个 API route + 页面
web/CatalogPage.tsx         前端目录页（fetch + 契约属性）
verifier/                   判分器：vitest 4 文件 27 例（run.sh 一键跑）
solution/fix.patch          参考解补丁：批量取数 + 窗口渲染 + 防抖 + 序号竞态守卫
alt/fix.patch               第二正确实现补丁：预联表视图 1 条 + spacer 窗口 + AbortController
evidence/                   原始输出：判分账 + npm ci + build/tsc + 独立起服 curl
evidence/evasion/           三类“假修复”反证（各精确挂 1 例）+ 弱化补丁
```

## 分支模型

- `main`：初始 workspace（三缺陷都在），verifier 判分 **8 failed / 19 passed**，
  挂的正是 P1/P2/P3 对应案例（n1/n2/n3/n5 + w1/w2/w4/w6）。
- `solution-ref`：参考解，**27 passed**。
- `alt-ref`：第二正确实现，**27 passed**（后端换预联表视图路线、前端换
  AbortController + spacer 窗口，与参考解完全不同的代码路径）。
- `evade-1/2/3`：三个弱化实现，各 **1 failed / 26 passed**（证明 verifier 拦得住假修复）。

补丁存放在 `main`：`solution/fix.patch`、`alt/fix.patch`、
`evidence/evasion/evasion-*.patch`（以 solution-ref 为基线），
在 main 上 `git apply solution/fix.patch` 即可复现参考解判分账。

## 快速跑通（本机，无外网依赖）

```bash
npm ci
bash verifier/run.sh                             # 期望 8 failed / 19 passed
git apply solution/fix.patch && npx vitest run   # 期望 27 passed
git checkout -- app server web
git apply alt/fix.patch && npx vitest run        # 期望 27 passed
git checkout -- app server web
git apply solution/fix.patch evidence/evasion/evasion-1-search-path-n1.patch
npx vitest run                                   # 期望 1 failed / 26 passed（挂 n3）
```
