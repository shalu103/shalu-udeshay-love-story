#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
mkdir -p public
cp -R assets public/
cp index.html styles.css app.js books.js cover.webp logo.png pre.webp hands.webp public/
cat story-assets/pages.tar.gz.part-* | tar -xzf - -C public
cat story-assets/hindi-art.tar.gz.part-* | tar -xzf - -C public/assets
