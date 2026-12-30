import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

const resultPath = process.env.BENCH_RESULT || path.resolve(".verify/bench.json");
const result = JSON.parse(fs.readFileSync(resultPath, "utf8"));

function scenario(name) {
  const s = result.scenarios?.[name];
  if (!s) throw new Error(`bench scenario missing: ${name}`);
  return s;
}

function nearestRankP95(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.max(0, Math.ceil(0.95 * sorted.length) - 1);
  return sorted[index];
}

const LIST_SCENARIOS = [
  "default_page1",
  "filter_q",
  "filter_q_other",
  "reverse_page2",
  "category_filter",
  "combined_filter",
];

describe("performance: PostgreSQL statement log, p95 and real browser rows", () => {
  test("perf-01 default directory request sends at most 2 SQL statements", () => {
    expect(scenario("default_page1").sqlCount).toBeLessThanOrEqual(2);
  });

  test("perf-02 keyword search requests (two terms) send at most 2 SQL statements", () => {
    for (const name of ["filter_q", "filter_q_other"]) {
      expect(scenario(name).sqlCount).toBeLessThanOrEqual(2);
    }
  });

  test("perf-03 reverse sort page 2 and category filter send at most 2 SQL statements", () => {
    for (const name of ["reverse_page2", "category_filter"]) {
      expect(scenario(name).sqlCount).toBeLessThanOrEqual(2);
    }
  });

  test("perf-04 product detail and combined filter send at most 2 SQL statements", () => {
    for (const name of ["detail", "combined_filter"]) {
      expect(scenario(name).sqlCount).toBeLessThanOrEqual(2);
    }
  });

  test("perf-05 3 warmups + 20 samples: p95 < 900ms and counts recompute from raw samples", () => {
    expect(result.meta.warmup).toBe(3);
    expect(result.meta.samples).toBe(20);
    expect(String(result.meta.sqlSource)).toContain("PostgreSQL statement log");
    for (const name of LIST_SCENARIOS) {
      const s = scenario(name);
      expect(s.durationsMs).toHaveLength(20);
      expect(s.sqlCounts).toHaveLength(20);
      expect(s.sqlCountStable).toBe(true);
      expect(new Set(s.sqlCounts).size).toBe(1);
      expect(s.p95Ms).toBe(nearestRankP95(s.durationsMs));
      expect(s.p95Ms).toBeLessThan(900);
    }
  });

  test("perf-06 real browser (Edge) mounts at most 24 rows, filters to 250, and keeps API pages bounded", () => {
    expect(String(result.browser.engine)).toContain("Microsoft Edge");
    expect(result.browser.rowsDefault).toBeGreaterThan(0);
    expect(result.browser.rowsDefault).toBeLessThanOrEqual(24);
    expect(result.browser.rowsFiltered).toBeGreaterThan(0);
    expect(result.browser.rowsFiltered).toBeLessThanOrEqual(24);
    expect(result.browser.totalDefault).toBe("1000");
    expect(result.browser.totalFiltered).toBe("250");
    expect(typeof result.browser.maxApiResponseBytes).toBe("number");
    expect(result.browser.maxApiResponseBytes).toBeGreaterThan(0);
    expect(result.browser.maxApiResponseBytes).toBeLessThanOrEqual(65536);
  });
});
