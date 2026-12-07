#!/usr/bin/env bash
# Assembles dist/ from the sources and refuses to finish if a built page
# references a local file that dist/ does not contain.
#
#   ./build.sh                  # normal build
#   ASSET_VERSION=2 ./build.sh  # force a specific ?v= value
#
# The ?v= cache-buster defaults to the current commit, so every deploy gets new
# CSS/JS URLs. Cloudflare Pages runs this same script on every push to main.
set -euo pipefail
cd "$(dirname "$0")"

if [ -z "${ASSET_VERSION:-}" ]; then
  ASSET_VERSION="$(git rev-parse --short=8 HEAD 2>/dev/null || echo 1)"
fi

rm -rf dist
mkdir -p dist
cp ./*.html ./*.css ./*.js dist/
cp -R assets dist/assets
cp _headers dist/_headers
sed -i "s/?v=[0-9a-zA-Z]\+/?v=${ASSET_VERSION}/g" dist/*.html

missing=0
while read -r ref; do
  case "$ref" in
    http* | //* | mailto:* | data:* | "") continue ;;
  esac
  path="${ref%%\?*}"
  path="${path#/}"
  if [ ! -e "dist/$path" ] && [ ! -e "dist/$path.html" ] && [ ! -e "dist/$path/index.html" ]; then
    echo "build.sh: dist/ is missing $ref" >&2
    missing=1
  fi
done < <(grep -ohE '(href|src)="[^"#]+"' dist/*.html | sed -E 's/^[^"]*"//; s/"$//' | sort -u)
[ "$missing" -eq 0 ] || { echo "build.sh: aborting, dist/ would ship broken references" >&2; exit 1; }

echo "dist/ ready: $(find dist -type f | wc -l) files, $(du -sh dist | cut -f1), asset version ${ASSET_VERSION}"
