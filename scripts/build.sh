#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
mkdir -p public
cp index.html styles.css app.js books.js cover.webp logo.png pre.webp hands.webp public/
cat story-assets/pages.tar.gz.part-* | tar -xzf - -C public
