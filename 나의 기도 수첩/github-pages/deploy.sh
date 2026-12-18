#!/bin/zsh
# 나의 기도 수첩 → GitHub Pages 배포 (mooksang-bot/prayer-notebook)
set -e
SRC="${0:A:h}"
TMP=$(mktemp -d)
git clone -q https://github.com/mooksang-bot/prayer-notebook.git "$TMP/site" 2>/dev/null || { mkdir -p "$TMP/site"; git -C "$TMP/site" init -q -b main; git -C "$TMP/site" remote add origin https://github.com/mooksang-bot/prayer-notebook.git; }
cd "$TMP/site"
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R "$SRC/index.html" "$SRC/app.js" "$SRC/shared-db.js" "$SRC/verses.js" "$SRC/style.css" "$SRC/app.webmanifest" "$SRC/assets" .
V=$(cat app.js shared-db.js verses.js style.css index.html | shasum -a 256 | cut -c1-16)
sed -i '' "s/<meta name=\"app-version\" content=\"[^\"]*\">/<meta name=\"app-version\" content=\"$V\">/" index.html
# 휴대폰이 옛 app.js·style.css를 붙잡지 않게 파일 주소에 버전 붙임
sed -i '' -E "s/(href=\"style\.css|src=\"app\.js|src=\"shared-db\.js|src=\"verses\.js)\"/\1?v=$V\"/" index.html
echo "{\"version\":\"$V\"}" > version.json
touch .nojekyll
git add -A
git commit -q -m "${1:-앱 업데이트}" || { echo "바뀐 것 없음"; exit 0; }
git push -q -u origin main
echo "배포 완료: $V"
# 오른쪽 창에 새 버전 띄우기: Pages 반영을 기다린 뒤, 오른쪽 창 "화면 N" 번호로 [수정중 N ^^] 표시
( for i in {1..40}; do curl -s "https://mooksang-bot.github.io/prayer-notebook/version.json?t=$RANDOM" | grep -q "$V" && break; sleep 3; done
  N=$(( $(cat ~/.claude/bin/show-right.count 2>/dev/null || echo 0) + 1 ))
  SHOW_WT="$SRC" ~/.claude/bin/show-right.sh "https://mooksang-bot.github.io/prayer-notebook/?edit=$N&v=$V" "수정중 $N ^^" >/dev/null 2>&1 ) &!
