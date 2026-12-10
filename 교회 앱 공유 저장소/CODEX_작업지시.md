# 작업 지시: 성경필사 출석부 · 제자 훈련 앱을 "로그인 없는 공유 저장소"로 옮기기

한국어로 일하세요. 커밋·푸시·배포는 하지 마세요. 끝나면 바꾼 파일 목록과 남은 문제만 짧게 보고하세요.

## 배경
두 앱은 Claude 아티팩트용으로 만들어져 `claude.use('db')`, `claude.use('user')`, `claude.use('assets')`를 씁니다.
이제 GitHub Pages(로그인 없음)에서 돌려야 합니다. 저장소는 구글 Apps Script 웹 앱입니다(`Code.gs` 참고, 이 폴더에 있음. 고치지 마세요).

## 저장소 API (Code.gs)
- 주소: `shared-db.js` 안의 상수 `SHARED_DB_URL` (지금은 `'__SET_ME__'`, 나중에 채움)
- 읽기: `GET {URL}?app=<앱이름>&prefix=<경로 앞부분>` → `{ok, docs:[{path, data, updatedAt}], now}`
  - `keys/`, `settings/`로 시작하는 문서는 절대 돌려주지 않음(비밀번호).
- 쓰기: `POST {URL}` body는 JSON 문자열, **Content-Type: text/plain** (CORS 사전요청 피하기)
  - `{app, action:'set'|'update'|'delete', path, data, key?}` → `{ok, data, updatedAt}` / `{ok:false,error}`
  - `keys/*`, `settings/*`, `leaders/*`, `notices/all` 쓰기는 `key`(마스터 키)가 맞아야 함.
  - `{app, action:'check', path, field, value}` → `{ok, match}` : 비밀번호 확인용 (문서의 field 값과 value 비교)
  - `{app, action:'verifyMaster', key}` → `{ok, match}`
- 문서 하나 45,000자 제한.

## 할 일
1. `교회 앱 공유 저장소/shared-db.js` 를 만드세요. 두 앱이 쓰는 claude db API의 부분집합을 흉내 내는 작은 라이브러리:
   - `createSharedDb(appName)` → `db` : `db.doc(path)`의 `get()/set(data)/update(data)/delete()/onSnapshot(cb, errCb)`, `db.collection(path)`의 `get()/onSnapshot(cb, errCb)`, `.where/.orderBy/.limit`가 쓰이면 클라이언트에서 처리.
   - 스냅샷 모양은 원래와 같게: 문서 `{id, exists, data(), metadata:{fromCache:false}}`, 컬렉션 `{docs:[...], empty, size, metadata}`.
   - onSnapshot은 처음 1회 + 15초마다(화면이 보일 때만) + 내가 쓴 직후 다시 읽어 바뀌었을 때만 콜백.
   - 마지막으로 읽은 데이터는 localStorage에 캐시해서 오프라인/느릴 때 먼저 보여 주기.
   - 마스터 키는 localStorage `shared-db:master-key`에 저장, 쓰기 요청에 자동으로 `key`로 붙임. `setMasterKey(k)`(verifyMaster로 확인 후 저장), `isMaster()` 제공.
2. **성경필사 출석부**: 원본은 `성경필사/claude-original.html`(814줄). 이 내용을 바탕으로 `성경필사/github-pages/index.html`(+ 필요하면 js/css 분리)을 만드세요.
   - `claude.use('db')` → `createSharedDb('pilsa')`.
   - `claude.use('user')`: 로그인이 없으므로 `canEdit` = 마스터 키 입력된 경우만. "마스터 창" 탭에 **마스터 키 입력칸**을 넣고 확인되면 마스터 기능 열기.
   - 리더 비밀번호(keys/leader-aaron, keys/leader-hur, keys/master-all)를 클라이언트가 직접 읽어 비교하던 부분은 `action:'check'`로 바꾸세요.
   - `assets`(사진 업로드): 사진을 작게 줄여(최대 240px JPEG) data URL로 문서에 저장. `/_blob/a5214b...` 배경 그림은 `assets/painting.jpg`로 바꾸세요. 다른 `/_blob/`은 없으면 기본 모양으로.
   - 원본의 디자인·애니메이션·기능은 그대로 유지. "claude.ai에 로그인" 같은 문구는 지우기.
3. **제자 훈련 앱**: `제자 훈련 앱/github-pages/training.html` 의 `claude.use('db'/'user'/'assets')` 부분(1892줄 근처)을 같은 방식으로 `createSharedDb('training')`로 바꾸세요. 이 앱의 비밀번호는 `settings/entry`, `settings/leader`, `settings/leader2`, `settings/master` 문서에 있습니다 — 클라이언트에서 직접 비교하던 곳을 `check`로 바꾸세요. 반 번호(`?class=1`~`5`)가 주소에 있으면 앱 이름을 `training-<번호>`로 해서 반마다 저장소를 나누세요(2반은 `training-2`).
   - 그리고 `제자 훈련 앱/github-pages/훈련반.js` 16줄의 2반 Claude 링크를 `training.html?class=2`로, 다른 반도 `training.html?class=N`으로 연결하세요.
4. **옮겨 올 데이터 넣는 스크립트**: `교회 앱 공유 저장소/import.mjs` 를 만드세요. `node import.mjs <SHARED_DB_URL> <마스터키>` 로 실행하면
   - `import/pilsa/<컬렉션>/<id>.json` → app `pilsa`, path `<컬렉션>/<id>`
   - `import/training2/<컬렉션>/<id>.json` → app `training-2`
   각 JSON 파일은 `{id, data, version, ...}` 모양일 수 있으니 `data`가 있으면 그걸 저장. 비밀번호 문서(keys, settings)도 마스터 키로 저장. (지금은 실행하지 말고 만들기만.)
5. 두 앱 github-pages 폴더에 `shared-db.js`를 복사해 두고 `<script src="shared-db.js">`로 불러오세요.
6. `node --check`로 문법만 확인하세요. 브라우저 시험은 하지 않아도 됩니다.

## 지키기
- 개인정보(주민번호·연락처 등)는 저장소에 올리는 기능을 새로 만들지 마세요.
- 다른 폴더·파일은 고치지 마세요.
