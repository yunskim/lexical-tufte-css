#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

for tool in node npm curl tar; do
  command -v "$tool" >/dev/null || { echo "Missing command: $tool" >&2; exit 1; }
done
if ! command -v pnpm >/dev/null; then
  exec npx --yes --package=pnpm@11.25.0 -- bash ./demo.sh
fi
pnpm install --frozen-lockfile
if ! node --input-type=module -e "import {loadVerifiedUpstreamAssets} from './scripts/upstream-visual-assets.mjs'; loadVerifiedUpstreamAssets()" >/dev/null 2>&1; then
  pnpm upstream:assets:sync
fi
pnpm build

token="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
unset TUFTE_BLOG_ADMIN_TOKEN_FILE TUFTE_BLOG_ORIGIN TUFTE_BLOG_BASE_URL
TUFTE_BLOG_ADMIN_TOKEN="$token" TUFTE_BLOG_DATA="$PWD/.blog-data" \
  TUFTE_BLOG_HOST=127.0.0.1 TUFTE_BLOG_PORT=5192 node examples/blog/server.mjs &
blog_pid=$!
trap 'kill "$blog_pid" 2>/dev/null || true' EXIT
for attempt in {1..60}; do
  kill -0 "$blog_pid" || exit 1
  if curl -fsS http://127.0.0.1:5192/healthz >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done
curl -fsS http://127.0.0.1:5192/healthz >/dev/null
kill -0 "$blog_pid"
echo "Blog: http://127.0.0.1:5192/  Admin: http://127.0.0.1:5192/admin/"
echo "Admin token: $token"
echo "Starting editor: http://127.0.0.1:5191/ (wait for Vite)"
bash playground/start.sh --host 127.0.0.1 --port 5191
