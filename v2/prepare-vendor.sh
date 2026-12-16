#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl --fail --silent --show-error --location https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz -o "$tmp/xlsx.tgz"
tar -xzf "$tmp/xlsx.tgz" -C "$tmp" package/dist/xlsx.full.min.js package/LICENSE
mkdir -p vendor
cp "$tmp/package/dist/xlsx.full.min.js" vendor/
cp "$tmp/package/LICENSE" vendor/SheetJS-LICENSE.txt
