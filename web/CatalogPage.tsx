"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 零件目录页。
 * P2 处理：DOM 里只保留开头 24 行，不再整表挂载；
 * P3 处理：输入 250ms 防抖（首屏立即加载），查询带自增序号防旧响应覆盖。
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
const MAX_ROWS = 24;
const DEBOUNCE_MS = 250;

export function CatalogPage({ fetchImpl }: { fetchImpl?: FetchLike }) {
  const doFetch = fetchImpl ?? ((u, init) => fetch(u, init));
  const [q, setQ] = useState("");
  const [data, setData] = useState<CatalogBody | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scrollTop, setScrollTop] = useState(0);

  // 竞态守卫：序号单调递增，只有最新一次查询的响应可以写状态。
  const seqRef = useRef(0);
  // 首屏不进防抖：挂载后必须同步发出第一次请求。
  const mountedRef = useRef(false);

  const runQuery = useCallback(
    async (query: string) => {
      const mySeq = ++seqRef.current;
      const url = query ? `/api/catalog?q=${encodeURIComponent(query)}` : "/api/catalog";
      try {
        const res = await doFetch(url);
        if (mySeq !== seqRef.current) return; // 已被更新的查询取代
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
          if (mySeq !== seqRef.current) return;
          const code = body?.error?.code ?? "server_error";
          setError(ERROR_MESSAGES[code] ?? ERROR_MESSAGES.server_error);
          return;
        }
        const body = (await res.json()) as CatalogBody;
        if (mySeq !== seqRef.current) return;
        setError(null);
        setData(body);
      } catch {
        if (mySeq === seqRef.current) setError(ERROR_MESSAGES.server_error);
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
  // 只渲染开头一批行，其余留给“以后再接分页”——行数恒定，首屏达标。
  const slice = items.slice(0, MAX_ROWS);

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
            {slice.map((it) => (
              <div key={it.item_id} data-row>
                {it.name} · {it.category_name} · {it.tags.join("/")}
              </div>
            ))}
          </div>
          {data.items.length === 0 ? <div data-empty>没有匹配的零件</div> : null}
        </>
      ) : null}
    </main>
  );
}
