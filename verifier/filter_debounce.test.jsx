// @vitest-environment jsdom
import React from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import ProductTable from "../catalog/components/ProductTable";

function makeItems(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `Item ${String(i + 1).padStart(3, "0")}`,
    sku: `CB-${String(i + 1).padStart(4, "0")}`,
    category_id: 1,
    category_name: "Brake Systems",
    price_cents: 1000 + i,
    stock: 7,
    image_url: null,
    tags: ["oem"],
    created_at: "2026-01-01T00:00:00.000Z",
  }));
}

function responseObject(body, status = 200) {
  return { ok: status < 400, status, json: async () => body };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("filter debounce and race guard", () => {
  test("debounce-01 three quick keystrokes send exactly one extra request after 150ms", async () => {
    const items = makeItems(100);
    const fetchMock = vi.fn((url) => {
      const u = new URL(url, "http://localhost");
      const q = (u.searchParams.get("q") || "").toLowerCase();
      const filtered = q ? items.filter((x) => x.name.toLowerCase().includes(q)) : items;
      return Promise.resolve(
        responseObject({ items: filtered.slice(0, 100), total: filtered.length, page: 1, perPage: 100, sort: "created_desc" }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<ProductTable />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const input = container.querySelector('input[aria-label="搜索商品"]');
    fireEvent.change(input, { target: { value: "b" } });
    fireEvent.change(input, { target: { value: "br" } });
    fireEvent.change(input, { target: { value: "bra" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2), { timeout: 1200 });
    const url = new URL(String(fetchMock.mock.calls[1][0]), "http://localhost");
    expect(url.searchParams.get("q")).toBe("bra");
  });

  test("debounce-02 initial mount fetch is immediate and happens exactly once", async () => {
    const items = makeItems(100);
    const fetchMock = vi.fn(() =>
      Promise.resolve(responseObject({ items: items.slice(0, 100), total: 100, page: 1, perPage: 100, sort: "created_desc" })),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ProductTable />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1), { timeout: 90 });
    await new Promise((r) => setTimeout(r, 250));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("race-03 a late older response cannot overwrite the newest result", async () => {
    const items = makeItems(100);
    const older = deferred();
    const newer = deferred();
    const calls = [];
    const fetchMock = vi.fn((url) => {
      const u = new URL(url, "http://localhost");
      const q = u.searchParams.get("q") || "";
      calls.push(q);
      if (q === "") {
        return Promise.resolve(
          responseObject({ items: items.slice(0, 20), total: 100, page: 1, perPage: 100, sort: "created_desc" }),
        );
      }
      if (q === "a") return older.promise;
      if (q === "ab") return newer.promise;
      return Promise.resolve(responseObject({ items: [], total: 0, page: 1, perPage: 100, sort: "created_desc" }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<ProductTable />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const input = container.querySelector('input[aria-label="搜索商品"]');
    fireEvent.change(input, { target: { value: "a" } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2), { timeout: 1200 });
    fireEvent.change(input, { target: { value: "ab" } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3), { timeout: 1200 });
    await act(async () => {
      newer.resolve(
        responseObject({
          items: [{ ...items[0], id: 9001, name: "AB latest result" }],
          total: 1,
          page: 1,
          perPage: 100,
          sort: "created_desc",
        }),
      );
      await new Promise((r) => setTimeout(r, 20));
      older.resolve(
        responseObject({
          items: [{ ...items[0], id: 9002, name: "A stale result" }],
          total: 99,
          page: 1,
          perPage: 100,
          sort: "created_desc",
        }),
      );
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(container.querySelector("[data-total]")?.getAttribute("data-total")).toBe("1");
    const text = container.textContent;
    expect(text).toContain("AB latest result");
    expect(text).not.toContain("A stale result");
    expect(calls.filter((x) => x !== "").length).toBe(2);
  });

  test("race-04 new query aborts the previous request and filtering stays server-side", async () => {
    const items = makeItems(100);
    const signals = [];
    const firstQuery = deferred();
    const secondQuery = deferred();
    let queryCalls = 0;
    const fetchMock = vi.fn((url, options = {}) => {
      const u = new URL(url, "http://localhost");
      const q = u.searchParams.get("q") || "";
      if (q === "") {
        return Promise.resolve(
          responseObject({ items: items.slice(0, 20), total: 100, page: 1, perPage: 100, sort: "created_desc" }),
        );
      }
      queryCalls += 1;
      signals.push(options.signal);
      const pending = queryCalls === 1 ? firstQuery : secondQuery;
      if (options.signal) {
        options.signal.addEventListener("abort", () => {
          const err = new Error("aborted");
          err.name = "AbortError";
          pending.reject(err);
        });
      }
      return pending.promise;
    });
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<ProductTable />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const input = container.querySelector('input[aria-label="搜索商品"]');
    fireEvent.change(input, { target: { value: "x" } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2), { timeout: 1200 });
    fireEvent.change(input, { target: { value: "xy" } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3), { timeout: 1200 });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(signals.length).toBe(2);
    expect(signals[0]).toBeDefined();
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);
    const secondUrl = new URL(String(fetchMock.mock.calls[2][0]), "http://localhost");
    expect(secondUrl.searchParams.get("q")).toBe("xy");
    expect(Number(secondUrl.searchParams.get("perPage"))).toBeLessThanOrEqual(100);
    await act(async () => {
      secondQuery.resolve(
        responseObject({
          items: [{ ...items[0], id: 9100, name: "XY final result" }],
          total: 1,
          page: 1,
          perPage: 100,
          sort: "created_desc",
        }),
      );
      await new Promise((r) => setTimeout(r, 20));
    });
    await waitFor(() => {
      expect(container.textContent).toContain("XY final result");
    });
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });
});
