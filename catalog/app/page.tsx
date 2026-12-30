import ProductTable from "../components/ProductTable";

export default function Page() {
  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px 48px" }}>
      <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>商品目录 · catalog_bench</h1>
      <p style={{ margin: "0 0 20px", color: "#52606d", fontSize: 14 }}>
        PostgreSQL 17.6 · Next.js 15 · React 19 性能优化题包（1000 条合成商品）
      </p>
      <ProductTable />
    </main>
  );
}
