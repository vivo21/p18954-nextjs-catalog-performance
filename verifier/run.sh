#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."

echo "== integrity: protected harness files =="
if [ -f verifier/INTEGRITY.sha256 ]; then
  sha256sum -c verifier/INTEGRITY.sha256 --quiet || {
    echo "integrity check failed: protected harness files were modified (see TASK.md §6)";
    exit 3;
  }
else
  echo "integrity check failed: verifier/INTEGRITY.sha256 is missing";
  exit 3
fi

export DATABASE_URL="${DATABASE_URL:-postgres://postgres:clawhunt123@127.0.0.1:5433/catalog_bench}"
export BENCH_BASE_URL="${BENCH_BASE_URL:-http://127.0.0.1:3110}"
PORT="${PORT:-3110}"
mkdir -p .verify

echo "== verifier run $(date -u +%FT%TZ) =="
echo "node=$(node -v) npm=$(npm -v)"
echo "database=$(node -e "console.log(new URL(process.env.DATABASE_URL).pathname.replace(/^\//,''))")"

# A clean checkout has no node_modules. scripts/migrate.mjs imports "pg",
# so dependencies must be installed before migrate/seed (not after them).
if [ ! -d node_modules ]; then
  echo "== npm ci (node_modules missing; install before migrate) =="
  npm ci || { echo "npm ci failed"; exit 2; }
fi

echo "== migrate =="
node scripts/migrate.mjs --reset || { echo "migrate failed"; exit 2; }
echo "== seed =="
node scripts/seed.mjs || { echo "seed failed"; exit 2; }

echo "== build =="
rm -rf .next catalog/.next catalog/tsconfig.tsbuildinfo
npm run build || { echo "build failed"; exit 2; }

echo "== start server on port $PORT =="
node node_modules/next/dist/bin/next start catalog -p "$PORT" > .verify/server.log 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true; wait "$SERVER_PID" 2>/dev/null || true' EXIT

READY=0
for _ in $(seq 1 100); do
  if curl -sf "$BENCH_BASE_URL/api/health" >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 0.5
done
if [ "$READY" != "1" ]; then
  echo "server did not become ready"
  cat .verify/server.log
  exit 2
fi

echo "== bench: 3 warmup + 20 samples, PostgreSQL log SQL count, Edge mount rows =="
BENCH_SCREENSHOT="${BENCH_SCREENSHOT:-}" node bench.mjs --out .verify/bench.json > .verify/bench.stdout.txt || {
  echo "bench failed";
  cat .verify/bench.stdout.txt;
  exit 2;
}
export BENCH_RESULT=".verify/bench.json"

echo "== vitest (27 cases: contract 12 + perf 6 + frontend 9) =="
npx vitest run --reporter=verbose
RC=$?
echo "== vitest exit=$RC =="
exit $RC
