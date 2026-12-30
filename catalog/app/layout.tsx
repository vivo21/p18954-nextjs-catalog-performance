import type { ReactNode } from "react";

export const metadata = {
  title: "商品目录性能基准 · catalog_bench",
  description: "PostgreSQL 商品目录性能优化题包",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", background: "#f6f7f9", color: "#1f2933" }}>
        {children}
      </body>
    </html>
  );
}
