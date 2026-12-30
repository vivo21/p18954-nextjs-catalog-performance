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
}
