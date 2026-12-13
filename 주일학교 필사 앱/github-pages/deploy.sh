#!/bin/zsh
# 주일학교 필사 앱 → GitHub Pages (mooksang-bot/sunday-pilsa)
set -e
SRC="${0:A:h}"; REPO=mooksang-bot/sunday-pilsa
TMP=$(mktemp -d)
git clone -q https://github.com/$REPO.git "$TMP/site" 2>/dev/null || { mkdir -p "$TMP/site"; git -C "$TMP/site" init -q -b main; git -C "$TMP/site" remote add origin https://github.com/$REPO.git; }
cd "$TMP/site"; find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R "$SRC"/index.html "$SRC"/shared-db.js "$SRC"/assets .; touch .nojekyll
# 배포 번호: 폰(홈 화면 앱 포함)이 새 버전을 알아채고 스스로 새로고침하게
B=$(date +%Y%m%d%H%M%S); echo "$B" > version.txt; sed -i '' "s/__BUILD__/$B/" index.html
git add -A; git commit -q -m "${1:-앱 업데이트}" || { echo "바뀐 것 없음"; exit 0; }
git push -q -u origin main; echo "배포 완료"
