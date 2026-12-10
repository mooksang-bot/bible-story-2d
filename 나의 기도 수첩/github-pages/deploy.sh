#!/bin/zsh
# 나의 기도 수첩 → GitHub Pages 배포 (mooksang-bot/prayer-notebook)
set -e
SRC="${0:A:h}"
TMP=$(mktemp -d)
git clone -q https://github.com/mooksang-bot/prayer-notebook.git "$TMP/site" 2>/dev/null || { mkdir -p "$TMP/site"; git -C "$TMP/site" init -q -b main; git -C "$TMP/site" remote add origin https://github.com/mooksang-bot/prayer-notebook.git; }
cd "$TMP/site"
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R "$SRC/index.html" "$SRC/app.js" "$SRC/style.css" "$SRC/app.webmanifest" "$SRC/assets" .
V=$(cat app.js style.css index.html | shasum -a 256 | cut -c1-16)
sed -i '' "s/<meta name=\"app-version\" content=\"[^\"]*\">/<meta name=\"app-version\" content=\"$V\">/" index.html
echo "{\"version\":\"$V\"}" > version.json
touch .nojekyll
git add -A
git commit -q -m "${1:-앱 업데이트}" || { echo "바뀐 것 없음"; exit 0; }
git push -q -u origin main
echo "배포 완료: $V"
