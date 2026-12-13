# 작업지시: 아론과 훌 청년부 현황표 (youth.html) + 조직도 청년부 창 확장

폴더: `/Users/mooksang/Desktop/성경 이야기/제자 훈련 앱/github-pages/`
모든 화면 글·주석은 한국어. 커밋·푸시·배포(deploy.sh)는 하지 말 것(마스터가 함). 외부 라이브러리 금지(순수 HTML/CSS/JS).

## 0. 공통 원칙
- **스마트폰 우선**: 폭 360~430px 기준. 긴 내용은 아래로 이어 붙여 손가락으로 세로 스크롤(작은 스크롤 칸·고정 높이 금지). 글씨 크게(본문 18px 이상), 버튼 높이 44px 이상.
- 디자인은 index.html의 어두운 빨강·금색(아이언맨) 테마 색 변수(`--accent`, `--card`, `--line`, `--ink`, `--muted`, `--soft`)를 그대로 따라 youth.html에 복사해 쓴다.
- 기존 동작은 깨지 않는다.

## 1. 저장소: 공유 저장소 + 비밀번호 암호화
- `shared-db.js`의 `createSharedDb('youth')` 사용 (API: `db.collection(name).get()/onSnapshot()/doc(id).set(data)/delete()`, 경로는 `name/id`, 문서 하나 JSON 45,000자 이하).
- 이 저장소는 **누구나 읽을 수 있으므로 모든 문서 내용을 암호화**한다: Web Crypto `PBKDF2(SHA-256, 200000회) → AES-GCM 256`. 저장 형태 `{ v:1, iv:base64, ct:base64 }`.
- 소금(salt)·확인용: 문서 `meta/check` = `{ salt:base64, iv, ct }` (평문 "youth-ok" 암호화). 없으면 첫 화면에서 "청년부 비밀번호 만들기"(두 번 입력), 있으면 "청년부 비밀번호 입력". 맞으면 키를 sessionStorage가 아니라 **메모리**에만 두고, 편의상 "이 기기에서 기억" 체크 시 localStorage에 비밀번호 저장(try/catch).
- 비밀번호 틀리면 "비밀번호가 맞지 않습니다".
- 컬렉션(모두 암호화된 내용):
  - `members/{id}`: name, group('아론'|'훌'), role(''|'회장'|'총무'|'서기'|'회계'), phone, birth(YYYY-MM-DD), address, job, joined(등록일), firstVisit(새가족 첫 방문일), isNew(bool), mentor(새가족 담당자 이름), team(조 이름), teamLeader(bool), photo(160px 정사각형 jpeg dataURL, 얼굴 중심: 세로 사진은 위에서 25% 지점 기준으로 자름), memo
  - `attendance/{YYYY-MM-DD}`: { [memberId]: 'P'(출석)|'L'(지각)|'A'(결석) }
  - `offering/{id}`: date, memberId, kind('십일조'|'감사'|'주정'|'선교'|'건축'|'기타'), amount(원), memo
  - `visits/{id}`: date, time, memberId, by(심방자), status('예정'|'완료'), note
  - `prayers/{id}`: memberId, date, text, answered(bool), answerNote
  - `events/{id}`: date, endDate, title, place, note
  - `service/{YYYY-MM-DD}`: { 찬양:'', 방송:'', 안내:'', 식당:'', 기도:'', 헌금위원:'' }
  - `notices/{id}`: date, title, text

## 2. youth.html (새 파일) — 위쪽 탭, 휴대폰에서 가로로 넘기는 탭 줄
상단: "아론과 훌 청년부 현황표", 담당 김병구 목사, 홈(🏠 → index.html) 버튼, Esc 누르면 index.html로(입력칸·열린 창 있으면 무시).
맨 위 요약 카드: 전체 인원(아론/훌), 이번 주 출석률, **이번 달 생일자**, **3주 이상 연속 결석자(장기 결석)**, 새가족 수.
탭:
1. **명단**: 아론/훌/전체 필터, 이름 검색. 카드(사진, 이름, 소속, 직분/조). 누르면 상세 창(모든 항목 보기·수정·삭제, 사진 올리기). "청년 추가" 버튼.
2. **출석**: 날짜(기본 이번 주일) 선택, 명단에서 한 사람씩 출석/지각/결석 버튼. 월별 표(사람×주일) 아래로 이어서. 월 출석률(아론·훌·합계).
3. **헌금**: 기록 추가(날짜·이름·종류·금액). 사람별 월별 합계 표, 이번 달 종류별 합계. 금액은 천 단위 쉼표.
4. **심방**: 일정 추가, 예정/완료 구분 목록(날짜순), 완료 시 내용 기록. **장기 결석자는 "심방 추천"으로 위에 표시**.
5. **기도제목**: 사람별 기도제목 추가, 응답 체크·응답 내용.
6. **행사**: 청년부 행사 일정표(날짜순, 지난 행사는 아래 흐리게).
7. **새가족**: isNew 인 사람: 첫 방문일, 몇 주째, 담당자, 출석 횟수. "정착 완료" 버튼(isNew=false).
8. **조·봉사**: 조별 명단(조장 표시), 주일별 봉사 배치표(service).
9. **공지**: 공지 목록. "카톡용 복사" 버튼: 이번 주 공지 + 다가오는 행사 + 생일자 + 봉사 배치를 카톡에 붙이기 좋은 글로 만들어 클립보드 복사.
URL 파라미터 `?group=아론` 또는 `?group=훌` 이면 명단 탭을 그 소속으로 필터해서 열기. `?tab=명단` 등으로 탭 지정.

## 3. index.html 청년부 창 수정 (data-dept="youth" 창, 함수 openDept)
- 부장 카드(신상미 부장·아론 25~39 / 김은경 부장·훌 20~24): 지금은 누르면 개인정보 창(openPerson). → **사진 칸을 누르면 `youth.html?group=아론`(신상미) / `youth.html?group=훌`(김은경)로 이동**(같은 창). 이름 아래 작은 "개인정보" 버튼은 기존 openPerson 유지.
- 부장 카드 옆(같은 줄, 휴대폰에서는 아래)에 **"임원진" 박스**: 회장·총무·서기·회계 4칸. 각 칸: 사진, 직분, 이름. 이름·사진·기본정보는 youth 공유 저장소의 members 중 role이 그 직분인 사람에서 가져온다. 비밀번호 입력 전이면 "비밀번호 입력 후 표시" 문구 + 누르면 youth.html?tab=명단. (index.html에서 youth 저장소를 읽으려면 shared-db.js와 youth.html의 암호화 코드를 `youth-crypto.js`로 분리해 둘 다에서 쓴다. 저장된 비밀번호가 localStorage에 있으면 자동 해독.)
- 창 아래에 큰 버튼 **"📋 예배 현황표 열기"** → youth.html.
- 교사 칸은 그대로.

## 4. 확인
- `node -e` 등으로 youth-crypto.js 암복호화 왕복 테스트 한 번(Node 20 webcrypto: `globalThis.crypto`).
- 끝나면 바뀐 파일 목록과 확인 결과를 한국어로 짧게 보고.
