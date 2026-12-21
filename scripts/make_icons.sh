#!/bin/sh
# Renders assets/icon.svg to the PNG sizes the manifest needs. Requires rsvg-convert (librsvg2-bin).
set -e
cd "$(dirname "$0")/.."
for s in 16 32 48 128; do rsvg-convert -w $s -h $s assets/icon.svg -o src/icons/icon-$s.png; done
echo "icons written to src/icons/"
