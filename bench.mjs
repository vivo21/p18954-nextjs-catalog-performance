import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import pg from "pg";
import { chromium } from "playwright-core";

const BASE_URL = process.env.BENCH_BASE_URL || "http://127.0.0.1:3110";
const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench";
const WARMUP = Number(process.env.BENCH_WARMUP || "3");
const SAMPLES = Number(process.env.BENCH_SAMPLES || "20");
const EDGE_PATH =
  process.env.EDGE_PATH ||
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const SCREENSHOT = process.env.BENCH_SCREENSHOT || "";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        out[key] = next;
        i += 1;
      } else {
        out[key] = "true";
      }
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const OUT = args.out || process.env.BENCH_OUT || "";
const LABEL = args.label || process.env.BENCH_LABEL || "";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function detectLogFile(probe) {
  if (process.env.PG_LOG) return process.env.PG_LOG;
  const dataDir = (await probe.query("SHOW data_directory")).rows[0].data_directory;
  const logDir = (await probe.query("SHOW log_directory")).rows[0].log_directory;
  const logFile = (await probe.query("SHOW log_filename")).rows[0].log_filename;
  const collector = (await probe.query("SHOW logging_collector")).rows[0].logging_collector;
  const logStatement = (await probe.query("SHOW log_statement")).rows[0].log_statement;
  if (collector !== "on") {
    throw new Error("logging_collector must be on; run ALTER SYSTEM SET logging_collector='on' and restart PostgreSQL");
  }
  if (logStatement !== "all") {
    throw new Error("log_statement must be 'all' so per-request SQL can be counted from the PostgreSQL log");
  }
  if (logFile.includes("%")) {
    throw new Error("log_filename uses rotation placeholders; set PG_LOG to the concrete log file path");
  }
  return path.isAbsolute(logDir) ? path.join(logDir, logFile) : path.join(dataDir, logDir, logFile);
}

async function main() {
  const probe = new pg.Client({
    connectionString: DATABASE_URL,
    application_name: "catalog_bench_probe",
  });
  await probe.connect();

  let logPath;
  let pgVersion;
  try {
    logPath = await detectLogFile(probe);
    pgVersion = (await probe.query("SHOW server_version")).rows[0].server_version;
    if (!fs.existsSync(logPath)) {
      throw new Error(`PostgreSQL log file not found at ${logPath}; set PG_LOG to the actual log path`);
    }
    const prefix = (await probe.query("SHOW log_line_prefix")).rows[0].log_line_prefix;
    if (!prefix.includes("%a")) {
      throw new Error("log_line_prefix must include %a (application_name) to attribute statements to catalog_bench");
    }
  } catch (err) {
    await probe.end();
    throw err;
  }

  let probeSeq = 0;
  async function flushProbe() {
    probeSeq += 1;
    const nonce = `catalog_bench_probe_${process.pid}_${Date.now()}_${probeSeq}`;
    await probe.query(`SELECT 1 /* ${nonce} */`);
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const stat = fs.statSync(logPath);
      const tailBytes = Math.min(stat.size, 65536);
      const fd = fs.openSync(logPath, "r");
      let text = "";
      try {
        const buffer = Buffer.alloc(tailBytes);
        fs.readSync(fd, buffer, 0, tailBytes, stat.size - tailBytes);
        text = buffer.toString("utf8");
      } finally {
        fs.closeSync(fd);
      }
      if (text.includes(nonce)) return;
      await sleep(15);
    }
    throw new Error(`PostgreSQL log probe marker did not appear in ${logPath}`);
  }

  function readLogChunk(startSize) {
    const stat = fs.statSync(logPath);
    if (stat.size < startSize) return fs.readFileSync(logPath);
    const fd = fs.openSync(logPath, "r");
    try {
      const length = stat.size - startSize;
      const buffer = Buffer.alloc(length);
      fs.readSync(fd, buffer, 0, length, startSize);
      return buffer.toString("utf8");
    } finally {
      fs.closeSync(fd);
    }
  }

  const statementLine = /\]\s+catalog_bench\s+LOG:\s+(?:statement|execute[^:]*):/;
  function countStatements(chunk) {
    return chunk
      .split(/\r?\n/)
      .filter((line) => statementLine.test(line)).length;
  }

  async function request(pathname, countSql) {
    await flushProbe();
    const startSize = fs.statSync(logPath).size;
    const started = performance.now();
    const res = await fetch(BASE_URL + pathname);
    const body = await res.text();
    const durationMs = performance.now() - started;
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${pathname}: ${body.slice(0, 200)}`);
    }
    let sqlCount = null;
    if (countSql) {
      await flushProbe();
      const chunk = readLogChunk(startSize);
      sqlCount = countStatements(chunk);
    }
    return { durationMs, sqlCount, bytes: Buffer.byteLength(body) };
  }

  function p95(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.max(0, Math.ceil(0.95 * sorted.length) - 1);
    return sorted[index];
  }

  const scenarioDefs = [
    { name: "default_page1", pathname: "/api/products?page=1&perPage=20" },
    { name: "filter_q", pathname: "/api/products?q=brake&page=1&perPage=20" },
    { name: "filter_q_other", pathname: "/api/products?q=filter&page=3&perPage=20" },
    { name: "reverse_page2", pathname: "/api/products?sort=created_asc&page=2&perPage=20" },
    { name: "category_filter", pathname: "/api/products?categoryId=2&page=1&perPage=20" },
    {
      name: "combined_filter",
      pathname: "/api/products?categoryId=2&q=filters&inStock=1&page=1&perPage=20",
    },
    { name: "detail", pathname: "/api/products/1" },
  ];

  const scenarios = {};
  for (const def of scenarioDefs) {
    for (let i = 0; i < WARMUP; i += 1) {
      await request(def.pathname, false);
    }
    const durationsMs = [];
    const sqlCounts = [];
    let bytes = 0;
    for (let i = 0; i < SAMPLES; i += 1) {
      const sample = await request(def.pathname, true);
      durationsMs.push(Number(sample.durationMs.toFixed(3)));
      sqlCounts.push(sample.sqlCount);
      bytes = sample.bytes;
    }
    const sorted = [...durationsMs].sort((a, b) => a - b);
    const uniqueSql = Array.from(new Set(sqlCounts));
    scenarios[def.name] = {
      pathname: def.pathname,
      sqlCount: uniqueSql.length === 1 ? uniqueSql[0] : Math.max(...sqlCounts),
      sqlCounts,
      sqlCountStable: uniqueSql.length === 1,
      warmup: WARMUP,
      samples: SAMPLES,
      p95Ms: p95(durationsMs),
      minMs: sorted[0],
      medianMs: sorted[Math.floor(sorted.length / 2)],
      maxMs: sorted[sorted.length - 1],
      durationsMs,
      responseBytes: bytes,
    };
    console.log(
      `[bench] ${def.name}: p95=${scenarios[def.name].p95Ms}ms sql=${scenarios[def.name].sqlCount} bytes=${bytes}`,
    );
  }

  // Real browser mount measurement (Edge via playwright-core).
  if (!fs.existsSync(EDGE_PATH)) {
    throw new Error(`Microsoft Edge not found at ${EDGE_PATH}; set EDGE_PATH`);
  }
  const browser = await chromium.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ["--disable-gpu", "--no-sandbox"],
  });
  let browserResult;
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const apiResponseChecks = [];
    page.on("response", (response) => {
      if (!response.url().includes("/api/products")) return;
      apiResponseChecks.push(
        (async () => {
          try {
            const body = await response.body();
            return { url: response.url(), status: response.status(), bytes: body.length };
          } catch {
            return { url: response.url(), status: response.status(), bytes: null };
          }
        })(),
      );
    });
    await page.goto(BASE_URL + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector("[data-row]", { timeout: 30000 });
    await page.waitForFunction(
      () => document.querySelectorAll("[data-row]").length > 0,
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(200);
    const rowsDefault = await page.locator("[data-row]").count();
    const totalDefault = await page.locator("[data-total]").getAttribute("data-total");
    await page.fill('input[aria-label="搜索商品"]', "brake");
    await page
      .waitForFunction(
        () => document.querySelector("[data-total]")?.getAttribute("data-total") === "250",
        null,
        { timeout: 15000 },
      )
      .catch(() => {});
    await page.waitForTimeout(500);
    const rowsFiltered = await page.locator("[data-row]").count();
    const totalFiltered = await page.locator("[data-total]").getAttribute("data-total");
    const apiResponses = await Promise.all(apiResponseChecks);
    const measuredBytes = apiResponses
      .map((r) => r.bytes)
      .filter((b) => typeof b === "number");
    const maxApiResponseBytes = measuredBytes.length ? Math.max(...measuredBytes) : null;
    if (SCREENSHOT) {
      fs.mkdirSync(path.dirname(SCREENSHOT), { recursive: true });
      await page.screenshot({ path: SCREENSHOT, fullPage: false });
    }
    browserResult = {
      engine: "Microsoft Edge (headless via playwright-core)",
      executable: EDGE_PATH,
      rowsDefault,
      totalDefault,
      rowsFiltered,
      totalFiltered,
      apiResponses,
      maxApiResponseBytes,
      screenshot: SCREENSHOT || null,
    };
    console.log(
      `[bench] browser rows: default=${rowsDefault} filtered=${rowsFiltered} totalDefault=${totalDefault} totalFiltered=${totalFiltered}`,
    );
    console.log(`[bench] browser max API response bytes: ${maxApiResponseBytes}`);
  } finally {
    await browser.close();
  }

  await probe.end();

  const output = {
    meta: {
      label: LABEL,
      date: new Date().toISOString(),
      node: process.version,
      postgres: pgVersion,
      baseUrl: BASE_URL,
      database: new URL(DATABASE_URL).pathname.replace(/^\//, ""),
      warmup: WARMUP,
      samples: SAMPLES,
      p95Method: "nearest-rank: sorted[ceil(0.95*n)-1]",
      sqlSource: "PostgreSQL statement log (log_statement=all, log_line_prefix includes %a, application_name=catalog_bench)",
      logPath,
    },
    scenarios,
    browser: browserResult,
  };
  const json = JSON.stringify(output, null, 2);
  if (OUT) {
    fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
    fs.writeFileSync(OUT, json + "\n", "utf8");
  }
  process.stdout.write(json + "\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
