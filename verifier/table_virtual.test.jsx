// @vitest-environment jsdom
import React from "react";
import { cleanup, render, waitFor, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import ProductTable from "../catalog/components/ProductTable";

function makeItems(count, prefix = "Item") {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `${prefix} ${String(i + 1).padStart(3, "0")}`,
    sku: `CB-${String(i + 1).padStart(4, "0")}`,
    category_id: 1,
    category_name: "Brake Systems",
    price_cents: 1000 + i,
    stock: 5,
    image_url: null,
    tags: ["oem"],
    created_at: "2026-01-01T00:00:00.000Z",
  }));
}

function responseObject(body, status = 200) {
  return { ok: status < 400, status, json: async () => body };
}

function installMock(items, override) {
  const fetchMock = vi.fn((url) => {
    if (override) {
      const custom = override(url);
      if (custom) return custom;
    }
    const u = new URL(url, "http://localhost");
    const page = Number(u.searchParams.get("page") || "1");
    const perPage = Number(u.searchParams.get("perPage") || "20");
    const q = (u.searchParams.get("q") || "").toLowerCase();
    const filtered = q ? items.filter((x) => x.name.toLowerCase().includes(q)) : items;
    const start = (page - 1) * perPage;
    return Promise.resolve(
      responseObject({
        items: filtered.slice(start, start + perPage),
        total: filtered.length,
        page,
        perPage,
        sort: "created_desc",
      }),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("virtual table (jsdom)", () => {
  test("virtual-01 initial render mounts only the visible window and requests a bounded page", async () => {
    const items = makeItems(100);
    const fetchMock = installMock(items);
    const { container } = render(<ProductTable />);
    await waitFor(() => {
      expect(container.querySelectorAll("[data-row]").length).toBeGreaterThan(0);
    });
    const rowCount = container.querySelectorAll("[data-row]").length;
    expect(rowCount).toBeLessThanOrEqual(24);
    expect(container.querySelector("[data-total]")?.getAttribute("data-total")).toBe("100");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL(String(fetchMock.mock.calls[0][0]), "http://localhost");
    expect(Number(url.searchParams.get("perPage"))).toBeLessThanOrEqual(100);
  });

  test("virtual-02 mounted rows keep the API order", async () => {
    const items = makeItems(100);
    installMock(items);
    const { container } = render(<ProductTable />);
    await waitFor(() => {
      expect(container.querySelectorAll("[data-row]").length).toBeGreaterThan(0);
    });
    const rows = Array.from(container.querySelectorAll("[data-row]"));
    rows.forEach((row, index) => {
      expect(row.textContent).toContain(`Item ${String(index + 1).padStart(3, "0")}`);
    });
  });

  test("virtual-03 scrolling to the bottom reveals the last row while keeping the window small", async () => {
    const items = makeItems(100);
    installMock(items);
    const { container } = render(<ProductTable />);
    await waitFor(() => {
      expect(container.querySelectorAll("[data-row]").length).toBeGreaterThan(0);
    });
    const viewport = container.querySelector("[data-viewport]");
    viewport.scrollTop = 3204;
    fireEvent.scroll(viewport);
    await waitFor(() => {
      const texts = Array.from(container.querySelectorAll("[data-row]")).map((x) => x.textContent);
      expect(texts.some((t) => t.includes("Item 100"))).toBe(true);
    });
    expect(container.querySelectorAll("[data-row]").length).toBeLessThanOrEqual(24);
  });

  test("virtual-04 empty result shows the Chinese empty state and zero rows", async () => {
    installMock([], () => Promise.resolve(responseObject({ items: [], total: 0, page: 1, perPage: 100, sort: "created_desc" })));
    const { container } = render(<ProductTable />);
    await waitFor(() => {
      expect(container.querySelector("[data-empty]")?.textContent).toContain("没有匹配的商品");
    });
    expect(container.querySelector("[data-total]")?.getAttribute("data-total")).toBe("0");
    expect(container.querySelectorAll("[data-row]").length).toBe(0);
  });

  test("virtual-05 API error is mapped to a Chinese alert", async () => {
    installMock([], () =>
      Promise.resolve(
        responseObject({ error: { code: "unknown_category", message: "分类不存在" } }, 422),
      ),
    );
    const { container } = render(<ProductTable />);
    await waitFor(() => {
      expect(container.querySelector('[role="alert"]')?.textContent).toContain("分类不存在");
    });
  });
});
