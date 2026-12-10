# 나의 기도 수첩

- 사용자가 앱 수정을 요청하면 이 폴더의 원본을 수정한 뒤 같은 비공개 ChatGPT Site에 배포하고 성공을 확인한다. 로컬에서만 작업하라는 요청이 있으면 배포를 건너뛴다.
- Sites 프로젝트 ID는 `.openai/hosting.json`에 있다. 기존 Sites 저장소를 열고 호스팅 설정을 체크아웃에 복사한 뒤 `node build-site.mjs <Sites 체크아웃의 dist 경로> --worker`로 배포 파일을 만든다. Sites의 저장 및 배포 기능으로 기존 주소를 사용한다.
- 마스터 권한은 Sites에서 확인한 소유자 이메일의 SHA-256 값으로 설정한다. 소유자가 바뀌면 `.openai/master-email.sha256`를 새 값으로 바꿔 배포한다.
- 사이트 주소는 https://my-prayer-notebook.whitethyme2048.chatgpt.site 이다. 사용자가 공유 범위를 바꾸라고 요청할 때까지 비공개로 유지한다.
- `prayer-entries.js`의 기도제목은 일반 Git에서 제외하며, 이 비공개 Site의 배포에만 포함한다.
