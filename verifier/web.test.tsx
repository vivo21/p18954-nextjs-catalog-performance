// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogPage } from "../web/CatalogPage";
import { bodyForNames, fullCatalogBody, resetDb } from "./helpers";

beforeEach(() => resetDb());
afterEach(() => {
  vi.useRealTimers();
});

type Call = {
  url: string;
  resolve: (res: Response) => void;
  reject: (e: unknown) => void;
};

function makeMockFetch() {
  const calls: Call[] = [];
  const fetchImpl = (url: string, init?: { signal?: AbortSignal }) =>
    new Promise<Response>((resolve, reject) => {
      calls.push({ url, resolve, reject });
      init?.signal?.addEventListener("abort", () =>
        reject(new DOMException("The operation was aborted.", "AbortError"))
      );
    });
  return { calls, fetchImpl };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function flush(): Promise<void> {
  return act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

const VIEWPORT = () => document.querySelector("[data-viewport]") as HTMLElement;
const rows = () => Array.from(document.querySelectorAll("[data-row]"));
const totalText = () => document.querySelector("[data-total]")?.textContent ?? "";

describe("目录页（渲染窗口 / 防抖 / 竞态）", () => {
  it("w1 初次挂载只渲染可视窗口：DOM 行数 ≤ 24", async () => {
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse(fullCatalogBody()));
    await flush();
    expect(rows().length).toBeLessThanOrEqual(24);
    expect(rows().length).toBeGreaterThan(0);
  });

  it("w2 滚到目录底部：最后一件 part-1000 进入窗口，DOM 仍 ≤ 24 行", async () => {
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse(fullCatalogBody()));
    await flush();
    const vp = VIEWPORT();
    act(() => {
      vp.scrollTop = 36 * 990;
      vp.dispatchEvent(new Event("scroll", { bubbles: true }));
    });
    await flush();
    const texts = rows().map((r) => r.textContent ?? "");
    expect(texts.some((t) => t!.includes("part-1000"))).toBe(true);
    expect(texts.some((t) => t!.includes("part-0001"))).toBe(false);
    expect(rows().length).toBeLessThanOrEqual(24);
  });

  it("w3 滚回顶部：窗口起点回到 part-0001", async () => {
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse(fullCatalogBody()));
    await flush();
    const vp = VIEWPORT();
    act(() => {
      vp.scrollTop = 36 * 990;
      vp.dispatchEvent(new Event("scroll", { bubbles: true }));
    });
    await flush();
    act(() => {
      vp.scrollTop = 0;
      vp.dispatchEvent(new Event("scroll", { bubbles: true }));
    });
    await flush();
    expect(rows()[0].textContent).toContain("part-0001");
  });

  it("w4 输入防抖：连打三键只发一次请求（250ms 后），且是最后一次输入", async () => {
    vi.useFakeTimers();
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    expect(calls.length).toBe(1); // 首屏立即加载
    calls[0].resolve(jsonResponse(fullCatalogBody()));
    await flush();
    const input = screen.getByLabelText("搜索零件") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "b" } });
    fireEvent.change(input, { target: { value: "br" } });
    fireEvent.change(input, { target: { value: "bra" } });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(calls.length).toBe(1);
    act(() => {
      vi.advanceTimersByTime(60);
    });
    expect(calls.length).toBe(2);
    expect(calls[1].url).toContain("q=bra");
    vi.useRealTimers();
  });

  it("w5 首屏只发一次请求：挂载后不再有重复加载", async () => {
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse(fullCatalogBody()));
    await flush();
    expect(calls.length).toBe(1);
  });

  it("w6 竞态守卫：旧查询的迟到响应不得覆盖新查询的结果", async () => {
    vi.useFakeTimers();
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse(fullCatalogBody()));
    await flush();
    const input = screen.getByLabelText("搜索零件") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "b" } });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    fireEvent.change(input, { target: { value: "brake" } });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    // 至少要有 q=b 与 q=brake 两次检索请求；先让新查询返回，再让旧查询迟到返回。
    const qB = calls.find((c) => c.url.includes("q=b&") || c.url.endsWith("q=b"))!;
    const qBrake = calls.find((c) => c.url.includes("q=brake"))!;
    expect(qB).toBeTruthy();
    expect(qBrake).toBeTruthy();
    qBrake.resolve(jsonResponse(bodyForNames(["part-0010 brake kit"])));
    await flush();
    expect(totalText()).toBe("1");
    qB.resolve(jsonResponse(bodyForNames(["part-0001", "part-0002"])));
    await flush();
    expect(totalText()).toBe("1"); // 旧响应迟到也不得把结果改回 2
    vi.useRealTimers();
  });

  it("w7 服务错误按 code 映射中文提示", async () => {
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse({ error: { code: "server_error", message: "boom" } }, 500));
    await flush();
    expect(screen.getByRole("alert").textContent).toBe("服务异常，请稍后重试");
  });

  it("w8 空结果显示空态文案", async () => {
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse(bodyForNames([])));
    await flush();
    expect(document.querySelector("[data-empty]")?.textContent).toBe("没有匹配的零件");
  });

  it("w9 total 展示跟随最近一次成功响应更新", async () => {
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse(fullCatalogBody()));
    await flush();
    expect(totalText()).toBe("1000");
  });

  it("w10 窗口内行序稳定：按接口回显顺序渲染，不得重排", async () => {
    const { calls, fetchImpl } = makeMockFetch();
    render(<CatalogPage fetchImpl={fetchImpl} />);
    calls[0].resolve(jsonResponse(fullCatalogBody()));
    await flush();
    const ids = rows().map(
      (r) => Number((r.textContent ?? "").match(/part-(\d{4})/)?.[1] ?? NaN)
    );
    for (let i = 1; i < ids.length; i++) expect(ids[i]).toBeGreaterThan(ids[i - 1]);
  });
});
