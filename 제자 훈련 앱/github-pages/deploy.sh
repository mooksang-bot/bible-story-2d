#!/bin/zsh
# 세계로 중앙 교회 조직도 + 제자 훈련 앱 → GitHub Pages (mooksang-bot/church-org)
set -e
SRC="${0:A:h}"; REPO=mooksang-bot/church-org
# 배포할 때마다 조직도 제목 아래 [수정중 N ^^] 숫자 1 올림
[[ -n $NO_BUMP ]] || perl -0pi -e 's/(<b id="edit-count">)(\d+)/$1.($2+1)/e' "$SRC/index.html"
TMP=$(mktemp -d)
git clone -q https://github.com/$REPO.git "$TMP/site" 2>/dev/null || { mkdir -p "$TMP/site"; git -C "$TMP/site" init -q -b main; git -C "$TMP/site" remote add origin https://github.com/$REPO.git; }
cd "$TMP/site"; find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp "$SRC"/*.html "$SRC"/*.js "$SRC"/*.css .; [[ -d "$SRC/photos" ]] && cp -R "$SRC/photos" .; touch .nojekyll
git add -A; git commit -q -m "${1:-앱 업데이트}" || { echo "바뀐 것 없음"; exit 0; }
git push -q -u origin main; echo "배포 완료"
