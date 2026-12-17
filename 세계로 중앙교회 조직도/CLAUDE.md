# 세계로 중앙교회 조직도

- 진짜 파일: `../제자 훈련 앱/github-pages/index.html` (여기 `조직도.html`은 그 파일로 연결된 바로가기)
- 배포: `github-pages/deploy.sh "메시지"` → https://mooksang-bot.github.io/church-org/
- 같은 폴더에 제자 훈련 앱(training.html)도 있으니 함께 배포됨. 푸시는 private 원격(bible-story-private)으로만.
- **고칠 때마다 바로 배포** (2026-12-13 마스터님 요청: 여기서 수정하면 스마트폰에도 바로 적용): 수정 → `github-pages/deploy.sh "메시지"` → 오른쪽 창(show-right.sh) 순서로 매번. 휴대폰 주소 https://mooksang-bot.github.io/church-org/
- 사진은 `github-pages/photos/`(얼굴 중심 정사각형 320px), index.html `defaultPhotos`에 등록. deploy.sh가 photos 폴더도 올림.
- **모든 사진은 마우스를 올리면 사진+개인 정보 카드** (2026-12-17 마스터님 "항상"): 새 사진 자리를 만들면 index.html `hoverTargets`·`hoverInfo()`에 꼭 추가. 휴대폰은 사진 누르면 정보 창.
