#!/usr/bin/env bash
set -euo pipefail

playground="$(cd "$(dirname "$0")" && pwd)"
repository="$(cd "$playground/.." && pwd)"
cache="$playground/.cache"
sources="$cache/sources"
lexical="$sources/lexical-0.52.0"
upstream="b2af316af8ab328a86ff27885f2ce94f18dce571"

for argument in "$@"; do
  case "$argument" in
    --) break ;;
    -h|--help) exec bash "$playground/run-vite.sh" --help ;;
  esac
done

mkdir -p "$sources"
if [[ ! -f "$lexical/package.json" ]]; then
  staging="$(mktemp -d "$sources/.lexical.XXXXXX")"
  trap 'rm -rf "$staging"' EXIT
  curl --fail --location --silent --show-error --retry 2 \
    --output "$staging/lexical.tar.gz" "https://codeload.github.com/meta/lexical/tar.gz/$upstream"
  mkdir "$staging/source"
  tar -xzf "$staging/lexical.tar.gz" -C "$staging/source" --strip-components=1
  mv "$staging/source" "$lexical"
fi

ln -sfn "$repository" "$sources/lexical-tufte-css"
cp -R "$playground/overlay/." "$lexical/"
cp "$playground/run-vite.sh" "$cache/run-vite.sh"

assets="$repository/fixtures/tufte/upstream"
if ! (cd "$repository" && node --input-type=module -e \
  "import {loadVerifiedUpstreamAssets} from './scripts/upstream-visual-assets.mjs'; loadVerifiedUpstreamAssets();" >/dev/null 2>&1); then
  node "$repository/scripts/sync-upstream-visual-assets.mjs"
fi
public_subdir="$lexical/packages/lexical-playground/public/tufte-sample"
mkdir -p "$public_subdir"
node "$repository/scripts/build-theme-styles.mjs" --require-et-book
theme="$repository/packages/theme/dist"
cp -R "$assets/img" "$theme/et-book" "$theme/fonts" "$public_subdir/"
cp "$theme/editor.css" "$theme/editor-et-book.css" "$repository/packages/render/table-scroll.js" "$public_subdir/"
cp "$theme/publication.css" "$public_subdir/styles.css"

export TUFTE_PLAYGROUND_SOURCE_DIR="$repository"
exec bash "$cache/run-vite.sh" "$@"
