# SOURCES · 来源、授权与依赖许可证

## 数据与素材

- 商品、分类、SKU、价格、库存、标签、创建时间全部由 `scripts/seed.mjs` 的
  确定性公式以 `SEED=20261223` 生成，共 4 分类 / 1000 商品，**全部合成**，
  不含真实品牌、真实价格、个人信息、客户名称、有效凭证或生产数据。
- 24 张封面 `catalog/public/img/cover-01.svg` … `cover-24.svg` 由
  `scripts/generate-covers.mjs` 用固定调色板与几何图形**自绘**生成，
  无第三方图片素材；生成脚本随包提供。
- 商品图片在数据里只是本地 `/img/...` 路径；`catalog/lib/storage.ts` 的
  `signUrl()` 是本地桩函数，不访问任何 CDN 或外部服务。
- 登录态在 `catalog/middleware.ts` 的 `resolveTenant()` 注入固定测试租户
  `tenant_demo`，不包含真实账号体系或令牌。
- 任务题面、种子、verifier、bench、文档与参考解均为本单原创；授权覆盖
  AI 模型训练与评测、改写加工与再分发（交付给 ClawHunt 买家）。
- 运行时只依赖本机 PostgreSQL 17.6 与 Node 22.23.4；不联网抓取外部数据。

## 依赖与许可证（版本为交付时锁定的真实版本）

| 依赖 | 版本 | 许可证 | 用途 |
| --- | --- | --- | --- |
| next | 15.5.31 | MIT | Next.js 15 App Router |
| react / react-dom | 19.0.0 | MIT | 页面组件 |
| pg | 8.13.1 | MIT | PostgreSQL 客户端 |
| @tanstack/react-virtual | 3.13.18 | MIT | 参考解虚拟列表 |
| typescript | 5.7.2 | Apache-2.0 | 类型检查/构建 |
| vitest | 2.1.8 | MIT | verifier 运行 |
| jsdom | 26.0.0 | MIT | 前端 9 例 DOM 环境 |
| @testing-library/react | 16.1.0 | MIT | 前端测试渲染 |
| @testing-library/dom | 10.4.0 | MIT | DOM 断言辅助 |
| @vitejs/plugin-react | 4.3.4 | MIT | vitest JSX 转换 |
| playwright-core | 1.51.1 | Apache-2.0 | 驱动本机 Microsoft Edge 测真实挂载行数 |
| @types/node / @types/react / @types/react-dom / @types/pg | 22.10.2 / 19.0.2 / 19.0.2 / 8.11.10 | MIT | 类型定义 |

Microsoft Edge 与 PostgreSQL 17.6 为评测环境软件，不随仓库分发；
本仓库不包含它们的二进制。`package-lock.json` 锁定全部传递依赖版本。
