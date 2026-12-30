"use client";

import React, { useEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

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

const PAGE_SIZE = 100;
const DEBOUNCE_MS = 150;
const ROW_HEIGHT = 36;
const VIEW_HEIGHT = 396;

const ERROR_TEXT: Record<string, string> = {
  invalid_query: "查询参数不合法",
  unknown_category: "分类不存在",
  network_error: "网络错误",
  internal_error: "服务暂时不可用",
};

function errorText(code: string): string {
  return ERROR_TEXT[code] ?? "加载失败";
}

function observeViewportRect(
  instance: { scrollElement: HTMLElement | null },
  cb: (rect: { width: number; height: number }) => void,
) {
  const element = instance.scrollElement;
  if (!element) return;
  const report = () => {
    const height =
      element.clientHeight ||
      Number(element.getAttribute("data-view-height")) ||
      VIEW_HEIGHT;
    const width = element.clientWidth || 800;
    cb({ width, height });
  };
  report();
  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(report);
    observer.observe(element);
  }
  return () => observer?.disconnect();
}

export default function ProductTable() {
  const [items, setItems] = useState<ApiItem[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const seqRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const parentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (query === debouncedQuery) return;
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, debouncedQuery]);

  useEffect(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const seq = (seqRef.current += 1);

    const params = new URLSearchParams({
      page: String(page),
      perPage: String(PAGE_SIZE),
      sort: "created_desc",
    });
    if (debouncedQuery) params.set("q", debouncedQuery);

    setLoading(true);
    setError("");
    fetch("/api/products?" + params.toString(), { signal: controller.signal })
      .then(async (res) => {
        const data = (await res.json()) as ApiResponse & { error?: { code: string } };
        if (seq !== seqRef.current) return;
        if (!res.ok) {
          setError(errorText(data?.error?.code ?? ""));
          setItems([]);
          setTotal(0);
          return;
        }
        setItems(data.items);
        setTotal(data.total);
      })
      .catch((err: unknown) => {
        if (seq !== seqRef.current) return;
        if (err && (err as Error).name === "AbortError") return;
        setError(errorText("network_error"));
      })
      .finally(() => {
        if (seq === seqRef.current) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, page]);

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 3,
    initialRect: { width: 800, height: VIEW_HEIGHT },
    observeElementRect: observeViewportRect,
  });
  const virtualItems = rowVirtualizer.getVirtualItems();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section>
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
        <input
          aria-label="搜索商品"
          placeholder="搜索商品名称"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ width: 320, height: 36, padding: "0 10px", fontSize: 14 }}
        />
        <span data-total={total} style={{ fontSize: 14, color: "#52606d" }}>
          共 {total} 条
        </span>
        <button data-prev-page type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span style={{ fontSize: 13, color: "#52606d" }}>
          第 {page} / {totalPages} 页
        </span>
        <button data-next-page type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
          下一页
        </button>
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
        ref={parentRef}
        data-viewport
        data-row-height="36"
        data-view-height="396"
        style={{ height: VIEW_HEIGHT, overflowY: "auto", border: "1px solid #d9e2ec", background: "#fff" }}
      >
        <div style={{ height: rowVirtualizer.getTotalSize(), position: "relative", width: "100%" }}>
          {virtualItems.map((virtualRow) => {
            const item = items[virtualRow.index];
            if (!item) return null;
            return (
              <div
                data-row
                data-product-id={item.id}
                key={item.id}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: ROW_HEIGHT,
                  transform: `translateY(${virtualRow.start}px)`,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "0 12px",
                  borderBottom: "1px solid #f0f4f8",
                  fontSize: 13,
                  whiteSpace: "nowrap",
                  boxSizing: "border-box",
                }}
              >
                <span style={{ width: 60, color: "#829ab1" }}>#{item.id}</span>
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>{item.name}</span>
                <span style={{ width: 110 }}>{item.category_name}</span>
                <span style={{ width: 90, textAlign: "right" }}>¥{(item.price_cents / 100).toFixed(2)}</span>
                <span style={{ width: 70, textAlign: "right", color: item.stock === 0 ? "#b42318" : "#1f2933" }}>
                  {item.stock === 0 ? "缺货" : `库存 ${item.stock}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
