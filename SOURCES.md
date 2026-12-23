# 来源与授权（18954）

## 1. 题目与全部代码的出处

- 题包（题面、初始 workspace、参考解、第二实现、verifier、证据）由本单中标者
  从零构建，不取自任何真实生产系统，不含真实业务数据、凭证或个人信息。
- 种子数据为确定性合成：`SEED=20261224`，公式见 TASK.md §1
  （名称 `part-%04d` + 关键词按倍数种入；价格/库存为整式取模），
  1000 行全部可离线复算，无任何真实零件价格含义。
- 授权：交付物整体按 MIT 授权交付给平台与客户，允许改写加工，
  覆盖 AI 模型训练与评测用途。

## 2. 第三方依赖（node_modules，许可证当场回读 package.json）

| 包 | 版本 | 许可证 |
| --- | --- | --- |
| next | 15.5.31 | MIT |
| react / react-dom | 19.0.0 | MIT |
| vitest | 2.1.8 | MIT |
| typescript | 5.7.2 | Apache-2.0 |
| jsdom | 26.0.0 | MIT |
| @testing-library/react | 16.1.0 | MIT |
| @vitejs/plugin-react | 4.3.4 | MIT |
| @types/react | 19.0.2 | MIT |
| @types/react-dom | 19.0.2 | MIT |
| @types/node | 22.10.2 | MIT |

全部为 OSI 许可的公开 npm 包，版本由 `package.json` 精确钉死，
`npm ci` 依 `package-lock.json` 复现（见 evidence/7_npm_ci.txt）。

## 3. 不含的内容

无图片/字体/语料素材；无真实用户数据；无第三方私有代码；无有效凭证。
接口与页面文案均为本单自撰中文。
