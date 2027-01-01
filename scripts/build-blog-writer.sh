#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
pnpm --dir examples/blog build
bash playground/start.sh --typecheck
export TUFTE_PLAYGROUND_SOURCE_DIR="$PWD"
out="$PWD/examples/blog/writer/dist"
cd playground/.cache/sources/lexical-0.52.0/packages/lexical-playground
TUFTE_BLOG_WRITER=1 node_modules/.bin/vite build --base=/admin/writer/ --outDir="$out" --emptyOutDir
node "$TUFTE_PLAYGROUND_SOURCE_DIR/scripts/compress-blog.mjs"
