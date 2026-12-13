# 작업지시: 조직도·청년부 현황표 고퀄리티 "블링블링" 디자인

폴더: `/Users/mooksang/Desktop/성경 이야기/제자 훈련 앱/github-pages/`
대상: `index.html`(조직도), `youth.html`(청년부 현황표). `training.html`은 건드리지 말 것.
한국어 주석. 외부 라이브러리·CDN 금지(Google Fonts 링크만 허용). 커밋·푸시·deploy.sh 금지.
참고 디자인: GitHub의 ui-ux-pro-max 류 "Luxury / Glassmorphism / Aurora" 스타일 — 고급 호텔 앱 같은 느낌.

## 규칙
- **기능·HTML 구조·JS 동작은 바꾸지 않는다.** 새 파일 `bling.css`(+ 필요하면 아주 작은 `bling.js`)를 만들어 두 페이지 `<head>` 끝에 연결하고, 기존 CSS 위에 덮어씌우는 방식.
- **스마트폰 우선**(360~430px). 가로 스크롤 생기면 안 됨. 글씨 대비 4.5:1 이상 유지.
- `prefers-reduced-motion: reduce` 이면 모든 반짝임·움직임 끔.
- 휴대폰에서 버벅이지 않게: 애니메이션은 transform/opacity만, 반짝이 입자는 최대 40개, `backdrop-filter`는 카드에만.

## 디자인 내용
1. **배경**: 아주 어두운 와인·네이비 그라데이션 위에 천천히 흐르는 오로라(빨강·금·보라 흐림 원 2~3개, 20초 이상 느린 이동) + 작은 금빛 별 반짝임(bling.js가 화면에 고정된 점 30~40개를 랜덤 위치에 만들고 opacity 깜빡임).
2. **제목** "세계로 중앙 교회 조직도": 금색 그라데이션 글자 + 왼→오 빛이 지나가는 shimmer(6초마다).
3. **카드**(교역자 칸, 교구, 장로, 제자훈련 반, 창 dialog): 유리 느낌(반투명 + blur 12px), 1px 금색 그라데이션 테두리, 은은한 안쪽 빛. hover/터치 시 살짝 떠오름(translateY -3px) + 금빛 그림자.
4. **담임목사 칸(.primary)**: 루비 빨강 그라데이션 + 금테 + 테두리를 도는 빛(conic-gradient 회전 8초).
5. **사진(.portrait, .pastor-photo, .person-photo)**: 원형 금테 2px + 바깥 링 빛, 6초마다 사진 위로 사선 하이라이트가 스치는 효과(::after). 사진 없을 때 "사진" 글자는 은은한 금색.
6. **버튼**: 금색→호박색 그라데이션 테두리 pill, 누를 때 살짝 눌림. 주요 버튼("📋 예배 현황표 열기", 저장)은 채워진 금 그라데이션 + 반짝 sweep.
7. **dialog 배경막**: 짙은 블러 + 어둡게. dialog 열릴 때 살짝 커지며 나타남(0.25초).
8. **youth.html 탭 줄**: 선택된 탭은 금빛 밑줄이 미끄러지듯, 요약 카드 숫자는 큰 금색 숫자.
9. 폰트: 제목은 'Gowun Batang' 또는 기존 제목 폰트 유지, 본문은 기존 유지.

## 확인
- Chrome 390px 폭과 1280px 폭에서 index.html, index.html 청년부 창 열린 상태, youth.html 스크린샷 찍어 깨진 곳 없는지 확인.
- 끝나면 바뀐 파일과 확인 결과 짧게 한국어로 보고.
