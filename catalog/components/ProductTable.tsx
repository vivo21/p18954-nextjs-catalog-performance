"use client";

import React, { useEffect, useState } from "react";

interface ApiItem {
  id: number;
  name: string;
  sku: string;
  category_id: number;
  category_name: string;
  price_cents: number;
  stock: number;
  image_url: string | null;
  tags: string[];
  created_at: string;
}

interface ApiResponse {
  items: ApiItem[];
  total: number;
  page: number;
  perPage: number;
  sort: string;
}

const ERROR_TEXT: Record<string, string> = {
  invalid_query: "查询参数不合法",
  unknown_category: "分类不存在",
  network_error: "网络错误",
  internal_error: "服务暂时不可用",
};

function errorText(code: string): string {
  return ERROR_TEXT[code] ?? "加载失败";
}

export default function ProductTable() {
  const [items, setItems] = useState<ApiItem[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load(q: string) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: "1", perPage: "1000", sort: "created_desc" });
      if (q) params.set("q", q);
      const res = await fetch("/api/products?" + params.toString());
      const data = (await res.json()) as ApiResponse & { error?: { code: string } };
      if (!res.ok) {
        setError(errorText(data?.error?.code ?? ""));
        setItems([]);
        setTotal(0);
        return;
      }
      setItems(data.items);
      setTotal(data.total);
    } catch {
      setError(errorText("network_error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section>
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
        <input
          aria-label="搜索商品"
          placeholder="搜索商品名称"
          value={query}
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            void load(value);
          }}
          style={{ width: 320, height: 36, padding: "0 10px", fontSize: 14 }}
        />
        <span data-total={total} style={{ fontSize: 14, color: "#52606d" }}>
          共 {total} 条
        </span>
        {loading ? <span style={{ fontSize: 13, color: "#829ab1" }}>加载中…</span> : null}
      </div>

      {error ? (
        <div role="alert" style={{ color: "#b42318", marginBottom: 8 }}>
          {error}
        </div>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <div data-empty style={{ padding: "24px 0", color: "#52606d" }}>
          没有匹配的商品
        </div>
      ) : null}

      <div
        data-viewport
        data-row-height="36"
        data-view-height="396"
        style={{ height: 396, overflowY: "auto", border: "1px solid #d9e2ec", background: "#fff" }}
      >
        {items.map((item) => (
          <div
            data-row
            key={item.id}
            style={{
              height: 36,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "0 12px",
              borderBottom: "1px solid #f0f4f8",
              fontSize: 13,
              whiteSpace: "nowrap",
            }}
          >
            <span style={{ width: 60, color: "#829ab1" }}>#{item.id}</span>
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>{item.name}</span>
            <span style={{ width: 110 }}>{item.category_name}</span>
            <span style={{ width: 90, textAlign: "right" }}>
              ¥{(item.price_cents / 100).toFixed(2)}
            </span>
            <span style={{ width: 70, textAlign: "right", color: item.stock === 0 ? "#b42318" : "#1f2933" }}>
              {item.stock === 0 ? "缺货" : `库存 ${item.stock}`}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
