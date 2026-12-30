process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench";
process.env.BENCH_BASE_URL = process.env.BENCH_BASE_URL || "http://127.0.0.1:3110";

if (typeof window !== "undefined") {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = window.ResizeObserver;
  }
  if (window.HTMLElement && !window.HTMLElement.prototype.__viewportRectPatched) {
    const originalGetRect = window.HTMLElement.prototype.getBoundingClientRect;
    window.HTMLElement.prototype.getBoundingClientRect = function patchedGetRect() {
      if (this.hasAttribute && this.hasAttribute("data-viewport")) {
        const height = Number(this.getAttribute("data-view-height")) || 396;
        return { width: 800, height, top: 0, left: 0, right: 800, bottom: height, x: 0, y: 0, toJSON() {} };
      }
      return originalGetRect.call(this);
    };
    window.HTMLElement.prototype.__viewportRectPatched = true;
  }}
