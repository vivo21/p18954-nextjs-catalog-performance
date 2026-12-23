# 自查记录（18954 · 交付前）

## 1. 判分账自洽性

基线 8 failed 的构成与三处缺陷严格对应：

| 缺陷 | 基线失败例 | 说明 |
| --- | --- | --- |
| P1 接口 N+1 | n1(2001>12) n2(3>2) n3(201>12) n5(2001>12) | 计数器 n4 恒过，证明阈值不是摆设 |
| P2 全表挂载 | w1(1000>24) w2(滚到底 part-1000 缺席断言相反) | w3 在基线能过：全量挂载时 rows[0] 就是 part-0001 |
| P3 无防抖无守卫 | w4(连打三键发 4 次) w6(旧响应覆盖 total) | w5/w7–w10 基线已过：首屏一次、错误映射、空态、行序是“不得破坏”项 |

通过例 19 = 契约 6 + 回归 6 + n4 + w3/w5/w7/w8/w9/w10。
初始 workspace 设计上**契约全对**（缺陷只在对数据层与渲染层的用法上），
所以契约/回归全绿是预期，不是 verifier 失灵——n/w 用例用同一 handler 与组件
只改口径（语句数、DOM 行数、请求次数），保证“功能对但模式错”必然被拦。

## 2. 期望值不由实现自证

- c3 的 `price_cents=29389`、`stock=591` 由 TASK 公开公式独立算出：
  (10×7919) mod 49901 + 100 = 29389；(10×104729) mod 900 + 1 = 591。
- r3 的 17：i≡0(mod 10) 且 i≡10(mod 12)，解 i=10+60m≤1000 → m=0..16 → 17，
  先手算后跑测试核对。
- n1 的 2001：1(listItems) + 2×1000(逐行 categoryById/tagsOf)，
  与基线实测 `expected 2001 to be less than or equal to 12` 一致。
- w1/w2 的 24 与 11：由契约属性 396/36=11 推导，窗口实现上限 23（solution）
  / 11+spacer（alt）都在界内，阈值写在 TASK §3，不随实现回填。

## 3. 反例（假修复）口径

三类 evade 各只改一个文件、各精确挂 1 例（evasion-1→n3，evasion-2→w2，
evasion-3→w6），其余 26 例全过——证明每一处修复都是判分充分必要条件的一部分，
少任何一处都过不去；也证明 verifier 不靠“实现长相”判分。
补丁见 `evidence/evasion/`，原始输出见同名 `*-vitest.txt`。

## 4. 分支与补丁两条路径等价

- 分支路径：solution-ref/alt-ref 各自 27/27（`2_/3_`）。
- 补丁路径：main 上 `git apply solution/fix.patch`、`alt/fix.patch` → 各 27/27；
  `solution+evasion-N` → 各 1F/26P（本轮当场复跑，输出在 clone 证据内）。
- 全新空目录 clone（HEAD `cf127e7b…`）：npm ci→基线→两实现→三 evade→补丁链，
  全部判分账一致（`evidence/10_fresh_clone.txt`）。

## 5. 交付期修复记录（都可在 git log 里对上）

1. 脚手架漏拷 `vitest.config.ts`：首跑 web 10 例全报 `React is not defined`
   （JSX 走了默认 classic 变换）。补配置后基线落到设计判分账。
2. vitest `pool: "forks"` 在 Windows 偶发 EPERM 丢文件（连跑 5 次中 2 次只收集
   21 例，Unhandled Error 里有 `EPERM ... Temp\...\ssr\<hash>`）。
   全分支统一改 `pool: "threads"`（提交信息记录原因），改后基线 5 连跑、
   solution/alt 双跑、三个 evade 双跑均稳定 27 例。**断言与阈值零改动。**
3. 补丁验证循环曾用锚定 grep 匹配统计行，管道彩色输出导致链断、
   solution 补丁滞留 main 工作区；已 `git checkout -- app server web` 复位，
   并以“输出落文件再 grep”重验（main 与 clone 各一遍）。
4. `versions.txt` 经 shell 生成时中文头转码损坏：改由编辑器直写（内容不变）。
5. 三个 build 日志工作副本带 CRLF（next build 输出习惯），blob 一直 LF；
   工作副本 sed 归一 + 重新 `git add`，工作区/索引/blob 三方一致。

## 6. 诚实边界（如实声明）

- “语句数”是数据层建模口径（db 每个方法 = 一条 SQL），写在 TASK §1；
  不是对任何真 SQL 驱动的性能测量，也不承诺毫秒级加速。
- 前端用例跑在 jsdom：`scrollTop` 赋值与 `scroll` 事件由 jsdom 语义承载，
  未在真实浏览器滚动条上做肉眼验证；窗口算法只用行高/视口属性，无浏览器私有 API。
- boot 演示（`evidence/8_independent_boot.txt`）证明初始 workspace 的 HTTP 契约
  在独立进程里正确；P1/P2 的表现量（语句数、DOM 行数）按定义只能由 verifier 记账，
  已在该文件末尾写明定位方式。
- 禁词扫描覆盖 6 个分支与 clone 的 6 个引用，命中 0；扫描口径按交付规格执行，
  本文件不复现原词。
