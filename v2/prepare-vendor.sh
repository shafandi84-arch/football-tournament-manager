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

npm pack qrcode-generator@1.4.4 --pack-destination "$tmp" --silent
tar -xOf "$tmp/qrcode-generator-1.4.4.tgz" package/qrcode.js > vendor/qrcode.js
grep -qi 'MIT license' vendor/qrcode.js

mkdir -p vendor/app
cp registration.html vendor/app/index.html
cp language.mjs dashboard.mjs view.mjs demo.mjs engine.mjs fan.html pro.css vendor/app/
cp ../QR-LICENSE.txt vendor/app/
