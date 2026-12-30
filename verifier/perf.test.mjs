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

describe("performance: PostgreSQL statement log, p95 and real browser rows", () => {
  test("perf-01 default directory request sends at most 2 SQL statements", () => {
    expect(scenario("default_page1").sqlCount).toBeLessThanOrEqual(2);
  });

  test("perf-02 keyword search request sends at most 2 SQL statements", () => {
    expect(scenario("filter_q").sqlCount).toBeLessThanOrEqual(2);
  });

  test("perf-03 reverse sort page 2 sends at most 2 SQL statements", () => {
    expect(scenario("reverse_page2").sqlCount).toBeLessThanOrEqual(2);
  });

  test("perf-04 product detail request sends at most 2 SQL statements", () => {
    expect(scenario("detail").sqlCount).toBeLessThanOrEqual(2);
  });

  test("perf-05 3 warmups + 20 samples p95 stays under 900ms on default, search and reverse page 2", () => {
    expect(result.meta.warmup).toBe(3);
    expect(result.meta.samples).toBe(20);
    for (const name of ["default_page1", "filter_q", "reverse_page2"]) {
      const s = scenario(name);
      expect(s.durationsMs).toHaveLength(20);
      expect(s.sqlCounts).toHaveLength(20);
      expect(s.p95Ms).toBeLessThan(900);
    }
  });

  test("perf-06 real browser (Edge) mounts at most 24 rows and keeps API pages bounded", () => {
    expect(result.browser.rowsDefault).toBeGreaterThan(0);
    expect(result.browser.rowsDefault).toBeLessThanOrEqual(24);
    expect(result.browser.rowsFiltered).toBeGreaterThan(0);
    expect(result.browser.rowsFiltered).toBeLessThanOrEqual(24);
    expect(typeof result.browser.maxApiResponseBytes).toBe("number");
    expect(result.browser.maxApiResponseBytes).toBeGreaterThan(0);
    expect(result.browser.maxApiResponseBytes).toBeLessThanOrEqual(65536);
  });
});
