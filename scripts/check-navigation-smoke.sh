#!/usr/bin/env bash
set -euo pipefail

if (($#)); then
  echo "Usage: $0 (local navigation smoke only)" >&2
  exit 1
fi

cd "$(dirname "${BASH_SOURCE[0]}")/.."
compose=(.codex/skills/masusono-worktree/scripts/compose.sh -f compose.visual.yml)

cleanup() {
  local result=$?
  trap - EXIT
  if ! "${compose[@]}" stop --timeout 10 backend vite; then
    echo "Failed to stop the navigation smoke test servers." >&2
    if ((result == 0)); then result=1; fi
  fi
  exit "${result}"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

"${compose[@]}" up --build --force-recreate -d backend vite
"${compose[@]}" run --build --rm visual npx playwright test \
  'test/visual/(ssr|analytics|navigation_home_fallback|public_pages)\.visual\.js$' \
  --grep 'トップページの初回HTML|SSRのhydrationとInertia遷移後も操作できる|native article links initialize history|GA4 hydration, Inertia history|excluded browser never loads|back from a directly opened article|not found$' \
  --ignore-snapshots
