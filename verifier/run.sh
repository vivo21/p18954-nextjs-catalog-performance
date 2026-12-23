#!/usr/bin/env bash
# 一键判分：仓库根执行。初始 workspace 期望 8 failed / 19 passed；
# 打上 solution/fix.patch 或 alt/fix.patch 后期望 27 passed。
set -uo pipefail
cd "$(dirname "$0")/.."
npx vitest run --reporter=verbose
echo "exit=$?"
