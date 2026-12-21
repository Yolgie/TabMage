#!/bin/sh
# Packages src/ into dist/tabmage-<version>.zip (usable for Chrome Web Store and Firefox AMO).
set -e
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./src/manifest.json').version")
mkdir -p dist
rm -f "dist/tabmage-$VERSION.zip"
(cd src && zip -qr "../dist/tabmage-$VERSION.zip" .)
echo "dist/tabmage-$VERSION.zip"
