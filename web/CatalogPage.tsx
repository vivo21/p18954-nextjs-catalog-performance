"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * 零件目录页（初始 workspace）。
 * 性能缺陷 P2：一次性挂载全部行（1000 行全进 DOM，不看不看都一样渲染）。
 * 性能缺陷 P3：输入框每敲一键立即发请求、且任何先回来的响应都可能被后回来的旧响应覆盖。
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

export function CatalogPage({ fetchImpl }: { fetchImpl?: FetchLike }) {
  const doFetch = fetchImpl ?? ((u, init) => fetch(u, init));
  const [q, setQ] = useState("");
  const [data, setData] = useState<CatalogBody | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (query: string) => {
      const url = query ? `/api/catalog?q=${encodeURIComponent(query)}` : "/api/catalog";
      try {
        const res = await doFetch(url);
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
          const code = body?.error?.code ?? "server_error";
          setError(ERROR_MESSAGES[code] ?? ERROR_MESSAGES.server_error);
          return;
        }
        setError(null);
        setData((await res.json()) as CatalogBody);
      } catch {
        setError(ERROR_MESSAGES.server_error);
      }
    },
    [doFetch]
  );

  // 缺陷 P3：q 变化即发请求；无防抖，也不判断“这一份响应是不是最新一次查询的”。
  useEffect(() => {
    void load(q);
  }, [q, load]);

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
          <div data-viewport data-row-height="36" data-view-height="396">
            {data.items.map((it) => (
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
