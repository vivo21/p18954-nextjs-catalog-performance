"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 零件目录页（第二正确实现 alt-ref）。
 * P2 修复走另一条路线：视口高度用上下两段 spacer 撑开，
 * 中间只挂恰好可见的 11 行（396 / 36），不加 overscan —— 行数上限更紧。
 * P3 修复用 AbortController：每次新查询先掐断上一次请求，
 * 被掐断的旧查询以 AbortError 结束，不触碰任何状态。
 * 契约（TASK.md §4）：行容器带 data-row；总数在 [data-total]；空态在 [data-empty]。
 */

export interface CatalogItemView {
  item_id: number;
  name: string;
  category_id: string;
  category_name: string;
  price_cents: number;
  stock: number;
  tags: string[];
}

export interface CatalogBody {
  items: CatalogItemView[];
  total: number;
  ordering: string;
}

type FetchLike = (input: string, init?: { signal?: AbortSignal }) => Promise<Response>;

const ERROR_MESSAGES: Record<string, string> = {
  unknown_category: "未知的零件分类",
  server_error: "服务异常，请稍后重试",
};

const ROW_H = 36;
const VIEW_H = 396;
const DEBOUNCE_MS = 250;
const VISIBLE_ROWS = Math.ceil(VIEW_H / ROW_H);

export function CatalogPage({ fetchImpl }: { fetchImpl?: FetchLike }) {
  const doFetch = fetchImpl ?? ((u, init) => fetch(u, init));
  const [q, setQ] = useState("");
  const [data, setData] = useState<CatalogBody | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scrollTop, setScrollTop] = useState(0);

  // 竞态守卫（另一条路线）：旧请求直接 abort，而不是事后丢弃响应。
  const ctrlRef = useRef<AbortController | null>(null);
  // 首屏不进防抖：挂载后必须同步发出第一次请求。
  const mountedRef = useRef(false);

  const runQuery = useCallback(
    async (query: string) => {
      ctrlRef.current?.abort();
      const ctrl = new AbortController();
      ctrlRef.current = ctrl;
      const url = query ? `/api/catalog?q=${encodeURIComponent(query)}` : "/api/catalog";
      try {
        const res = await doFetch(url, { signal: ctrl.signal });
        if (ctrl.signal.aborted) return;
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
          if (ctrl.signal.aborted) return;
          const code = body?.error?.code ?? "server_error";
          setError(ERROR_MESSAGES[code] ?? ERROR_MESSAGES.server_error);
          return;
        }
        const body = (await res.json()) as CatalogBody;
        if (ctrl.signal.aborted) return;
        setError(null);
        setData(body);
      } catch (e) {
        // 被取代的旧查询以 AbortError 收场，不能显示成故障。
        if ((e as Error)?.name === "AbortError") return;
        setError(ERROR_MESSAGES.server_error);
      }
    },
    [doFetch]
  );

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      void runQuery(q); // 首屏立即加载
      return;
    }
    const t = setTimeout(() => void runQuery(q), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q, runQuery]);

  const items = data?.items ?? [];
  const first = Math.min(Math.max(0, Math.floor(scrollTop / ROW_H)), Math.max(0, items.length - 1));
  const last = Math.min(items.length, first + VISIBLE_ROWS);

  return (
    <main>
      <h1>零件目录</h1>
      <input
        aria-label="搜索零件"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {error ? <div role="alert">{error}</div> : null}
      {data ? (
        <>
          <div data-total>{data.total}</div>
          <div
            data-viewport
            data-row-height={ROW_H}
            data-view-height={VIEW_H}
            onScroll={(e) => setScrollTop((e.currentTarget as HTMLElement).scrollTop)}
          >
            <div aria-hidden style={{ height: first * ROW_H }} />
            {items.slice(first, last).map((it) => (
              <div key={it.item_id} data-row>
                {it.name} · {it.category_name} · {it.tags.join("/")}
              </div>
            ))}
            <div aria-hidden style={{ height: Math.max(0, (items.length - last) * ROW_H) }} />
          </div>
          {data.items.length === 0 ? <div data-empty>没有匹配的零件</div> : null}
        </>
      ) : null}
    </main>
  );
}
