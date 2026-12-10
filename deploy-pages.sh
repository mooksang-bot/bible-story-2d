#!/bin/zsh
# 한국 고전풍 성경 이야기 앱 → GitHub Pages (mooksang-bot/bible-stories)
set -e
SRC="${0:A:h}"; REPO=mooksang-bot/bible-stories
TMP=$(mktemp -d)
git clone -q https://github.com/$REPO.git "$TMP/site" 2>/dev/null || { mkdir -p "$TMP/site"; git -C "$TMP/site" init -q -b main; git -C "$TMP/site" remote add origin https://github.com/$REPO.git; }
cd "$TMP/site"; find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp "$SRC"/index.html "$SRC"/app.js "$SRC"/art.js "$SRC"/board.js "$SRC"/stories.js "$SRC"/style.css .; touch .nojekyll
git add -A; git commit -q -m "${1:-앱 업데이트}" || { echo "바뀐 것 없음"; exit 0; }
git push -q -u origin main; echo "배포 완료"
