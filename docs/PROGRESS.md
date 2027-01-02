## 2026-12-27 · P7.4 TW 오라클 관리자 화면 운영 리허설

P6.7 커밋 9be7fb2의 GitHub main 반영을 확인했다. E242/M223, E253/M234, E257/M238 검토 후 tests/p74-hosted-blog-browser.mjs를 실행했다. [단계별 결과](P6_VERIFICATION.ko.md#p74-tw-오라클-관리자-화면-운영-리허설). 첫 실행의 복원 목록 탐색 오류 E258/M239를 수정하고 새 글에서 전 구간 통과. 공개 HTML·이미지 복원과 최신 비공개 수정본 보존을 분리해 검증했다. 임시 글·그림 정리 후 기존 파일 해시와 서비스 상태를 재확인했다. 제품 코드 변경과 재배포는 없었다. 다음 관리자·발행 UI 변경 시 동일 검사를 실행한다. 실제 운영 환경 수락과 P7.5 출시 판정은 보류한다.

## 2026-12-27 · P6.7 TW 오라클 테스트 서버의 권한과 격리 복원

[검증 절차와 결과](P6_VERIFICATION.ko.md#tw-오라클-테스트-호스트). main 23fd07a 기준 공개 HTTPS 응답과 Brave 관리자·익명 권한 검사를 통과했다. 08:31 KST 백업 529371바이트를 root 전용 경로에 남겼다. 서버의 격리 환경에서 tests/p6-host-http.mjs와 tests/p67-restored-blog.mjs로 만료·로그인 제한, 실제 백업 복원, 이미지 공개 범위와 삭제 권한을 확인했다. 원본과 복원본의 공개 글·관리 데이터 및 파일 해시가 일치했다. 실행 중인 서비스와 원본 데이터는 변경하지 않았다.

E242/M223의 경로 및 출처 분리를 재검토했다. 용량 조회 오류 E257/M238은 명시적 경로로 수정해 재검증했다. 제품 결함은 재현되지 않았다. 다음 P7.4에서 실제 관리자 화면의 후보 글 발행 과정을 점검한다. 운영 환경 수락·백업 보존 정책은 별도다.

## 2026-12-27 · P2.3.d·P3.1.a·P6.2 Tufte 서식 범위와 집필 도구

- 원본 Tufte 요소에 집중하고 집필 보조 도구는 발행 본문에 추가하지 않는다는 피드백을 [디자인 원칙](../DESIGN.md)에 반영했다. packages/document/src/tuftePolicy.ts와 editor-react 명령·붙여넣기, HTML 변환, packages/render/src 발행 검사에 허용 범위를 적용했다. 밑줄·취소선·아래 첨자·형광 강조·임의 정렬을 제한한다. 일관된 기존 JSON의 미지원 서식은 보존하고 발행 시 진단한다.
- Playground overlay의 TufteToolbarMenus.tsx, TufteWritingTools.tsx, FloatingLinkEditorPlugin, TuftePlayground.css에 New Thought, 목차 이동, 찾기·바꾸기, 집중 모드, 단축키 안내와 모바일 링크 편집을 반영했다. 글자·단어 수를 표시하고 useTufteDraftRecovery.ts와 TufteRecoveryPanel.tsx에서 브라우저 수동 저장본 비교·복원·삭제를 지원한다.
- pnpm check, pnpm typecheck:playground, 정적 빌드(E247/M228 우회), pnpm test:playground-tufte 통과. 로컬 Brave에서 공식 예제 9개 섹션·노트 7개 편집/JSON 재열기/발행과 upstream-full-document 시각 검사 통과. 375·759·760·761·1024·1440px에서 iframe 제외 차이 0픽셀. 블록 조작·단축키·노트 붙여넣기·복구·접근성·블로그 회귀 통과.
- TW 오라클에 기존 파일 백업 후 편집기와 블로그 반영. 서비스 active, 공개 글·CSS HTTPS 200. Brave 320·375·1280px에서 로그인과 초안 열기·편집기 메뉴 확인. 배포 URL에서 playground/test-tufte-policy.mjs로 Markdown·붙여넣기·발행 제한·이전 JSON 보존·저장본 복원, playground/test-writing-tools.mjs로 320·375·768·1280px에서 목차·검색과 교체·집중 모드·도움말·링크 편집 통과.
- [E253–E255](ERROR_LOG.md)와 [M234–M236](ERROR_PREVENTION.md) 재검토. 다음 서식·도구 변경 시 기존 JSON과 입력 경로, 선택·복구 대상, 검색 포커스와 좁은 화면의 링크 조작을 다시 검사한다. 이번 검증은 Brave이며 iPhone 실기기·Safari·실제 한글 IME·VoiceOver는 포함하지 않았다.

## 2026-12-27 · P3.1.a·P6.2 반응형 상단 툴바 및 TW 오라클 반영

[DESIGN.md](../DESIGN.md)의 새 시안을 독립 편집기에 적용했다. ToolbarPlugin/TufteToolbarMenus.tsx, TufteBlockMenu.tsx, index.tsx, TuftePlayground.css에서 가용 폭별 명령, 현재 블록 선택기, Insert와 More 메뉴, 키보드 이동을 구현했다. 기존 우클릭·선택 메뉴 및 전용 명령을 재사용한다. 이전 7개 제한을 대체한다.

- E247/M228의 정적 빌드 절차와 E249/M230·E250/M231을 검토했다. pnpm typecheck:playground와 정적 빌드 통과. Brave 로컬 및 TW 오라클 10443에서 tests/playground-quick-actions-browser.mjs 통과. 320·375px 터치 에뮬레이션은 10개 두 줄, 768px는 12개 한 줄, 1280px는 17개 한 줄이다. 방향키 이동, H2·H3·문단 변환, 서식·이력·링크·주석, 목록·인용 삽입과 그림·표 대화상자를 확인했다. 755·1024·1050px 경계 보조 검사와 루트 글꼴 두 배 검사에서 가로 넘침이 없었다.
- 로컬 tests/p6-accessibility-browser.mjs, playground/test-{tufte-shortcuts,block-operations,document-roundtrip,layout-roundtrip,responsive-publication,floating-toolbar,html-media-import,html-document-import,json-migration,json-rejection}.mjs 통과. JSON 재열기 및 HTML 발행 일치, 우클릭·드래그와 단축키를 확인했다. 업로드는 Vite에서 별도 통과했다. E251/M232·E252/M233을 다음 배치 변경 시 재검사한다.
- TW 오라클의 기존 editor를 /opt/lexical-tufte-ui-prev-5Tr40FZF/editor에 보존하고 정적 편집기만 교체했다. 블로그 데이터와 인증 설정은 유지했다. iPhone 실기기, OS 실제 한글 조합, VoiceOver, 브라우저 자체 200% 확대는 이번 검증에 포함하지 않았다.

## 2026-12-27 · P3.1.a·P6.2 독립 편집기 상단 빠른 실행

E249/M230, E250/M231을 검토했다. ToolbarPlugin/TufteToolbarMenus.tsx와 TufteBlockMenu.tsx, index.tsx, TuftePlayground.css, packages/editor-react/src/toolbar.tsx에서 기존 명령과 아이콘, 노트 삽입 조건을 공유한다. 실행 취소·다시 실행·굵게·기울임·링크·사이드노트·마진노트 7개를 한 번에 실행한다. 선택 서식과 이력 상태, 플랫폼별 단축키를 표시한다. 배치 원칙은 DESIGN.md에 기록했다.

pnpm check, pnpm typecheck:playground, E247/M228 방식의 정적 빌드 및 로컬 Brave tests/p6-accessibility-browser.mjs 통과. 로컬에서 Enter로 굵게 실행 후 선택과 편집 포커스를 확인했다. TW 오라클 10443 정적 편집기를 백업하고 교체했다. tests/playground-quick-actions-browser.mjs를 로컬과 배포 주소에서 320·375px 터치 에뮬레이션, 768·1280px 마우스로 실행해 7개 명령과 메뉴 표시 검사를 통과했다. iPhone 실기기·실제 IME 조합·VoiceOver는 이번 검사에서 제외했다. 다음 툴바 변경 시 M230·M231을 함께 재확인한다.

## 2026-12-27 · P5.8·P3.1.a·P6.2 공통 디자인 원칙 적용

공통 Design Principle/DESIGN.md를 제품 [DESIGN.md](../DESIGN.md)로 구체화했다. packages/blog/src/publicSite.ts와 packages/theme/blog.css에서 목록·날짜·탐색을 정리하고 scripts/build-theme-styles.mjs에서 발행 스타일에 포함했다. examples/blog/src/main.tsx와 style.css에서 로그인 오류와 포커스, 현재 글과 저장 상태를 표시한다. TuftePlayground.css에서 작은 화면과 확대 시 메뉴 이름을 보존한다.

- E247/M228의 임시 소스 해석 설정으로 정적 편집기를 빌드했다. E248/M229, E249/M230을 검토했다. pnpm check, pnpm typecheck:playground, Brave에서 node tests/blog-example-browser.mjs와 node tests/p6-accessibility-browser.mjs 통과. 최초 접근성 재검사 명령의 작업 디렉터리를 저장소 루트로 바로잡았다.
- 로컬과 TW 오라클 Tailscale HTTPS에서 Brave 320px 어두운 테마, 375px·1280px 밝은 테마로 각각 목록·본문·로그인·글 선택·초안·편집기·메뉴 21개 화면의 가로 넘침과 메뉴 이름 표시를 확인했다. 로그인 실패와 재입력, 320px 루트 글꼴 두 배 검사는 로컬에서 진행했다. 스타일 삽입은 CSP에 차단되어 루트 크기만 변경했다. 확대 후 메뉴가 한 열로 표시된다.
- 기존 배치 파일을 별도 보존하고 공개 렌더러·CSS·관리 앱·정적 편집기만 교체했다. lexical-tufte-blog 재시작 후 scripts/check-public-host.mjs의 글과 CSS 검사에서 문제가 없었다. 서버의 글과 인증 설정은 유지했다. 다음 메뉴·테마 변경 시 M230을 재검사한다. 브라우저 자체 200% 확대, iPhone Safari 실기기, VoiceOver는 미검증이다.

## 2026-12-27 · P6.7·P7.4 TW 오라클 테스트 서비스 이전

E245/M226, E246/M227, E247/M228을 검토했다. 여유 공간 20GB를 확인하고 TW 오라클의 전용 systemd 서비스 lexical-tufte-blog에 Node 24.24.0과 기존 ARM64 블로그 이미지의 앱, main 85f41a3의 정적 편집기 및 업로드 처리기를 배치했다. 앱은 /opt/lexical-tufte, 상태는 /var/lib/lexical-tufte에 둔다. Tailscale Serve에서 동일 계정으로 한정하여 HTTPS 9443은 블로그, 10443은 편집기로 연결했다.

pnpm build와 pnpm typecheck:playground, 배치용 Vite 빌드, scripts/check-public-host.mjs의 글·CSS 검사를 통과했다. 이전 전후 글 데이터와 업로드 PNG 해시를 대조했다. 서비스 재시작 전후 Brave 390×844에서 글 읽기·관리자 로그인·Secure 및 HttpOnly 쿠키·편집기 한글 입력을 확인했다. 로그인 없는 관리 API는 401, 계정 정보 없는 직접 요청은 403이었다. 맥미니의 두 Serve 경로와 프록시, 블로그를 중단하고 원본 볼륨과 백업을 보존했다. iPhone 실기기와 운영 복구 전체 수락은 대기다.

## 2026-12-26 · Mac mini 테스트 환경의 Tailscale 접속

사용자 LaunchAgent와 Tailscale Serve에서 편집기 8443, 블로그 9443을 같은 계정으로 제한했다. 다른 기기에서 HTTPS 응답을 확인했다. Brave 390×844 터치 에뮬레이션에서 본문 입력·발행 글 읽기·관리 로그인과 쿠키를 확인했고 잘못된 출처와 사용자 식별 없는 프록시 요청은 403이었다. E246/M227을 검토했다. 실제 iPhone Safari 수락은 대기 중이다.

## 2026-12-26 · P6.7·P7.4 테스트 서버를 Mac mini로 전환

원격 시범 배치는 E245/M226을 검토하고 사용자 요청으로 철거했다. Mac mini Colima의 전용 Compose 프로젝트에서 블로그를 127.0.0.1:5192에 기동했다. Brave 관리자 로그인, 한글 글 작성·저장·발행, 비로그인 본문 읽기와 관리자 API 401을 확인했다. 정지 후 볼륨을 백업하고 원본 재시작과 별도 볼륨 복원 후 글 제목을 확인했다. 복원용 프로젝트는 정리했다. 원격 운영 수락은 보류한다.

## 2026-12-26 · P3.2 기본 IME 조기 확정 재검증

P3.1.g/P6.8 커밋 `e35091b`을 GitHub main에서 확인했다. E169/M150 및 E244/M225를 검토하고 `playground/native-korean-input.swift`의 입력 소스 갱신과 포커스 진단, `playground/test-macos-korean-ime.mjs`의 키 순서와 조합 검사를 보강했다. 강제 ABC 전환 실험에서 수정 전에는 영문 f까지 입력됐고 수정 후에는 KeyM 이후 전송이 중단됐다.

`pnpm build`, `pnpm typecheck:playground` 후 5218에서 macOS Brave 1440×900으로 검증했다. Swift 타입과 Node 구문 검사 통과. 최종 `pnpm test:macos-korean-ime` 3회 연속으로 공백과 ⌘⇧X 6개 경로에서 한글 조합·확정과 JSON 재열기·HTML 바이트 일치를 확인했다. `--blocks` 1회도 통과했다. 재현 절차를 추가하고 E169/M150을 재검토했다. 과거 조기 종료 전체의 원인은 미확정이다.

## 2026-12-26 · P3.1.g/P6.8 실제 한글 조합 중 블록 이동

main `7e0903f`에서 E169/M150·E209/M190을 검토했다. macOS Brave 159.1.101.66, 1440×900, 5218 포트에서 [두벌식 블록 검사](P6_VERIFICATION.ko.md#p68-두벌식-블록-검사)로 E244를 재현했다. `playground/overlay/packages/lexical-playground/src/plugins/DraggableBlockPlugin/index.tsx`의 조합 중 핸들 누름을 수정했다. M225를 추가하고 E/M을 재검토했다.

`pnpm build`, `pnpm typecheck:playground`(수정 후 재실행), Swift 타입·Node 구문 검사 통과. `pnpm test:macos-korean-ime --blocks`에서 실제 두벌식 조합 중 이동 명령과 드래그 차단, 공백 확정 후 드래그·복제·삭제·Undo/Redo 각 3단계·위로 이동과 JSON 재열기·발행 HTML 동일성을 확인했다. Brave에서 playground의 test-block-operations.mjs, test-tufte-shortcuts.mjs, test-document-roundtrip.mjs도 통과했다. 별도 기본 IME 검사는 간헐적 조기 확정과 포커스 또는 입력 소스 변경으로 재검증이 남았다. 모바일 실기기와 낭독은 미검증이다.

## 2026-12-26 · P8.4 main 재점검

P3.2 커밋 `92aed60`을 GitHub main에서 확인하고 Colima Linux arm64에서 `docker build -t lexical-tufte-blog:main-92aed60 .`을 실행했다. 이미지 ID는 `sha256:08d65083712e846cdb29224b9c579b0002f3aa3f9be218e70e1dc67affd005cf`다. E239/M220·E241/M222 검토 후 Trivy 0.77.0 DB(2026-12-26 07:15 UTC)를 내려받고 `trivy image --skip-db-update --image-src docker --scanners vuln,secret --format json lexical-tufte-blog:main-92aed60`으로 검사했다.

Debian 13.8 패키지 79개에서 Critical 0, High 52(고유 16종), Medium 81, Low 66, Unknown 29로 이전과 같았다. FixedVersion 표시, Node 패키지 취약점, secret은 각 0건이다. `pnpm audit --json`도 0건이었다. 일회용 컨테이너에서 `apt-get -o APT::Update::Error-Mode=any update` 후 `apt-get -s upgrade` 결과 업그레이드·보류 모두 0개였다. `apt-cache policy`와 `dpkg-query -W`로 libc-bin·libc6 2.41-12+deb13u6, libzstd1 1.5.7+dfsg-1+deb13u1, login.defs·passwd 1:4.17.5-0+deb13u1을 대조했다. 현행 node:24-trixie-slim 태그와 고정 이미지의 Node는 모두 v24.24.0이다. 적용할 보안 패치가 없어 고정 버전을 유지한다. 다음 DB 또는 Debian 보안 저장소 갱신 시 High 16종을 재확인한다.

E243/M224의 VM 경로 설정을 검증한 뒤 같은 이미지로 `pnpm test:docker-blog`를 실행했다. Brave에서 비루트·읽기 전용·로그인·발행·정상 종료·재시작·강제 종료 복구·볼륨 백업과 별도 복원을 통과했다. 테스트 Compose 프로젝트와 볼륨 정리를 확인했다. 운영 호스트는 보류 중이다.

## 2026-12-26 · P3.2 macOS 실제 두벌식과 단축키 검증

main `45b8147`에서 고정 설치, `pnpm build`, `pnpm typecheck:playground` 후 별도 5218 포트에서 [Brave 수락 검사](P6_VERIFICATION.ko.md#macos-한국어-ime-확인)를 실행했다. E169/M150의 키 누락과 종료 이벤트 판정 오류에 따라 `playground/native-korean-input.swift`와 `playground/test-macos-korean-ime.mjs`를 보강했다. Swift 타입과 Node 구문 검사를 통과했다.

두벌식 ㅎ→하→한, ㄱ→그→글을 확인했다. 공백 확정과 조합 중 ⌘⇧X 후 공백을 각각 2회 통과했다. 취소선·슬래시 메뉴 개입 없이 ‘한글 ’ 한 번 입력, Save JSON → Export HTML → Open JSON → Export HTML 본문과 발행 바이트 일치를 확인했다. `node --test tests/ime-key-policy.test.mjs` 2건, Brave의 `playground/test-tufte-shortcuts.mjs` 및 `tests/editor-ime-keyboard-browser.mjs`도 통과했다. Escape·229·Process 검사는 합성 이벤트다. 모바일 실기기 수락은 남아 있다.

## 2026-12-26 · P3.1.e 개발 서버 초기 빌드 재검증

기존 로컬 main의 변경 6개를 `56a782d`와 대조했다. AGENTS.md의 리뷰 절차, pnpm-lock.yaml의 editor-ports 선언 두 곳, package.json의 editor-react 의존성 빌드, InlineImageNode.exportJSON의 단일 조회와 복제는 최신 main에서 확인했다. 두 오류 문서의 초기 실행 증거를 E105/M097과 E106/M098에 연결했다.

빈 폴더에 git archive를 풀어 고정 설치와 dev:editor를 검증했다. 5173 사용 중이라 Vite가 선택한 5174에서 Brave로 편집기를 확인했다. `node --test packages/lexical/test/{document-asset-commands,note}.test.mjs` 26건 통과.

## P7.2·P8 후속 — 다운로드 테스트용 ZIP

2026-12-26 · [demo.sh](../demo.sh)와 [시작 안내](../README.md)를 추가했다. E240/M221·E242/M223을 검토하고 저장소 파일만 git archive로 묶어 빈 폴더에 풀었다. macOS Node 26에서 기존 node_modules·빌드·Playground 캐시 없이 bash demo.sh로 5191과 5192를 함께 시작했다. pnpm 전역 저장소는 재사용했다. Brave에서 실제 5192 관리자 로그인과 초안 작성, 5191에서 playground/test-document-roundtrip.mjs의 편집·JSON 재열기·발행 HTML 동일성·잘못된 입력 보존을 확인했다. tests/blog-example-browser.mjs는 격리 서버에서 이미지·발행·정적 내보내기·백업 복원을 통과했다. pnpm check 통과 및 SIGINT 뒤 두 포트 해제를 확인했다. 다음 배포 때도 로컬 미추적 파일에 의존하지 않는지 ZIP에서 확인한다. Linux·WSL과 운영 수락은 미검증이다.

## P3.2 실제 한글 입력 사전 점검과 예약 대기

2026-12-26 · E169/M150·E209/M190. `pnpm build`와 `pnpm typecheck:playground` 뒤 별도 Brave 창에서 편집 표본 포커스를 확인했다. 키 전송 권한과 두벌식 입력 소스는 확인됐으나 macOS 화면이 잠겨 운영체제 수준의 전경 포커스 검사에서 중단됐다. [두벌식 검증 절차](P6_VERIFICATION.ko.md#macos-한국어-ime-확인)와 스위프트 사전 검사를 추가했다. Swift 타입·Node 구문 검사, 잠금 시 입력 전 중단, 키 정책 2건 및 Brave 합성 조합 경계 회귀를 통과했다.

실제 한글 입력과 모바일 기기 조작은 사용자 환경에서 수락 대기다. VoiceOver는 생략하고 운영·스테이징 접속은 보류한다. P7.5 출시 수락 및 P9 착수 조건을 유지한다. 현재 실행 가능한 로컬 점검을 마쳐 5분 반복 예약의 일시 중지 조건에 도달했다. 재개하면 잠금 해제와 실행 권한부터 확인한다.

## P8.4 로컬 이미지 재검사

2026-12-26 · E239/M220·E240/M221·E241/M222. 갱신한 `pnpm-lock.yaml`과 `pnpm-workspace.yaml`을 반영해 Colima의 Linux arm64에서 Docker 이미지를 재빌드했다. Debian 서명 저장소의 설치 후보 확인 뒤 `login.defs`와 `passwd`를 `1:4.17.5-0+deb13u1`로 고정했다. 최종 이미지 digest는 `sha256:6c483b767b364a6cffffbcb6cde6daefa9d4ae9a2d0d7dcb10e560488b6eab3f`다. `dpkg-query`로 두 버전을 대조했다.

Trivy 0.77.0의 같은 DB로 비교한 결과 Debian High가 54건(고유 17종)에서 52건(고유 16종)으로 줄었다. 잔여 항목은 Medium 81건, Low 66건, Unknown 29건도 포함한다. Critical·수정 버전이 표시된 항목·런타임 Node 패키지 취약점·secret은 각각 0건이다. 최종 `pnpm test:docker-blog`에서 Brave 관리자 로그인·발행, 종료와 재시작, 강제 종료 후 글·그림 보존과 별도 볼륨 복원이 통과했다. 테스트 프로젝트를 정리하고 전용 Colima 인스턴스를 종료했다. 다음 점검은 수정 버전 제공이나 베이스 digest 변경 시 수행한다.

P3.2 재확인에서 macOS 키 전송 사전 검사와 접근성 권한이 모두 허용으로 바뀌었다. 다음 작업은 Brave의 격리된 표본으로 한국어 IME 조합·확정을 확인하는 것이다. 실기기 수락은 해당 환경에서 수행한 증거가 필요하다.

## P8.4 워크스페이스 감사 후속 검증

2026-12-26 · E239/M220. Playwright 1.55.1과 html-validate 10.17.1을 적용했다. Lexical 0.52.0을 유지하면서 happy-dom 21.0.4, ws 8.23.0, glob 14.0.9를 해당 부모에만 고정했다. 최초 감사의 High 4건·Moderate 3건은 중간 단계의 High 1건·Moderate 3건을 거쳐 최종 `pnpm audit --json`의 모든 등급 0건으로 줄었다.

고정 설치와 `pnpm check` 682건, headless DOM 생성·해제, 공개 HTML 재가져오기·재발행, Brave 블로그 백업 복원·제어형 편집기·의미 DOM, tarball 8개를 확인했다. 다음 점검은 새 lockfile을 반영한 로컬 Docker 이미지와 기존 Debian 항목의 재검사다. 운영·스테이징 접속은 사용자 지시에 따라 보류 중이다.

## P8.4 워크스페이스 의존성 점검

서버 접속 보류 중 로컬에서 가능한 E239/M220 후속 작업을 진행했다. 두 예제의 Vite 8.3.7과 문서 HTML 파서 parse5 8.1.1을 적용했다. `pnpm audit --json`에서 Critical 1→0, High 5→4, Moderate 3→3을 확인했다. `pnpm install --frozen-lockfile`, `pnpm check` 682건, Brave 블로그·제어형 편집기, 발행 HTML 구조와 JSON 재가져오기, tarball 8개를 검증했다. 다음 점검은 Playwright·happy-dom·ws와 html-validate 경유 의존성이다. Docker 이미지 재검사는 별도다.

## P6.7·P7.4 운영 수락 절차 재점검

다음 실행 순서를 [운영 수락 절차](P6_VERIFICATION.ko.md#p67에서-p74로-이어지는-검증-순서)에 정리했다. Docker 백업 명령은 저장소 밖의 제한된 경로를 사용하고, 실패 뒤 원래 서비스를 재기동한다. 별도 복원 프로젝트의 포트와 브라우저 출처는 서브셸에서 함께 지정한다. Bash·zsh 구문 검사와 대체 CLI를 통한 정상 백업·실패 뒤 재기동·복원 출처 격리를 확인했다. 실제 컨테이너 데이터 복원은 P8의 실행 증거를 참조한다. 운영 주소와 테스트 권한은 확인 대기다. E242/M223.

## P8 Docker 패키징과 로컬 수락

- **P8.1–P8.2** 정적 내보내기와 관리자 서버 배포 경계를 [Docker 가이드](DOCKER.ko.md)에 기록했다. Node 24.24.0 및 Debian 13의 digest, pnpm 11.25.0과 lockfile을 고정했다. 비루트 최종 이미지에서 서버 import를 검사하고 브라우저 번들과 Node 런타임 의존성을 분리했다.
- **P8.3–P8.4** 루프백 포트, 파일 secret, UID 1000, 별도 데이터 볼륨, 읽기 전용 root, capability 제거, 상태 검사와 SIGTERM을 실제 Docker에서 확인했다. 임시 인증서로 구성한 로컬 HTTPS 프록시에서 발행 CSP·CSS, 요청 출처 거부와 Secure 쿠키를 확인했다. Trivy 0.77.0에서 secret·앱 의존성·Critical은 각각 0건이다. Debian High 46건은 고유 CVE 11종이며 해당 DB의 수정 버전은 없었다. E237–E241/M218–M222.
- **P8.5–P8.6** macOS arm64의 별도 Colima 프로필에서 Docker Engine 29.5.2와 Compose 5.8.1을 사용했다. 캐시 없는 빌드와 최종 이미지 재빌드 뒤 Brave에서 로그인·글·이미지 발행, 정상 종료(0), 강제 종료 뒤 커밋 복구, 이전 세션 거부와 별도 볼륨의 공개본·관리 초안 복원을 확인했다. 최종 이미지 크기는 약 102 MB였다. 설치·백업·롤백·마이그레이션·문제 해결 절차를 문서화했다.

사용자 지시에 따라 P6.7·P7.4 운영 서버 접속과 1.0 출시 판정은 보류했다. `pnpm check` 682건, 호스트 정책과 Brave 블로그 회귀를 통과했다. 전체 workspace의 `pnpm audit --json`은 High 4건·Moderate 4건을 반환했다. High 항목은 Playwright, happy-dom과 ws이며 최종 이미지의 Node 패키지 검사 대상에서는 검출되지 않았다. 착수와 완료 시 M183/M204/M215 및 P8에 추가한 E/M 연결과 등록 사례 50건을 확인했다. 작업 기반은 `0e37d12`이고 실제 검증은 현재 작업 트리의 Docker 컨텍스트로 수행했다. 홈브류 도구와 별도 Colima 프로필을 준비했으며, 검증 후 테스트 컨테이너·볼륨을 정리하고 프로필을 종료했다.

## 운영 접속 보류 후 로컬 검증

- **P7.5 로컬 리허설** — 격리된 Changesets workspace에서 8개 `1.0.0` tarball을 생성했다. 패키지 소비 환경에서 v1 → v2 정본 이전, v2 저장·재열기 및 같은 HTML 재발행, 미지원 포맷 거부 후 원본 편집 상태 보존을 확인했다. 같은 임시 workspace의 Brave 블로그 작성·수정·발행과 독립 백업 복원도 통과했다. P6.7·P7.4 운영 접속 검증을 보류했고 1.0 출시 판정은 수락 대기다. [리허설 명령](RELEASE.ko.md)
- **P2.2.c.2·P3.2** — Brave에서 인용 편집 375/1440px, F01–F09 의미 DOM과 왕복, 조합 키 정책 2건, 390px 터치 에뮬레이션과 노트 포커스 회귀를 재검증했다. macOS에 두벌식 입력 소스가 활성화돼 있지만 현재 프로세스의 키 이벤트 전송 권한 사전 확인은 실패했다. 실제 한글 IME, 모바일 실기기와 실제 낭독은 별도 수락에 남겼다. 사용자 지시에 따라 VoiceOver를 생략했다. E169/M150.

착수 및 완료 시 E169/E208–E209/E231/E234–E235와 M150/M190/M212/M215–M216을 검토했다. 기반 커밋은 `0e37d12`이며 리허설은 작업 트리 변경을 임시 workspace에 복사해 실행했다. `pnpm check`에서 패키지 테스트 680개와 실행기 테스트 2개를 통과했다. `0.1.0-next.0` 경로도 재실행해 tarball 8개를 확인했다. P8·P9의 선행 조건은 작업표에 유지했다.

## P6.7·P7.4 공개 호스트 검증 준비

운영 호스트에서 발행 HTML과 공개 자산을 비교할 `pnpm verify:public-host`를 추가했다. 임시 인증서를 사용한 로컬 HTTPS에서 실제 예제 블로그의 CSP와 CSS 응답을 검사했다. 신뢰되지 않은 인증서, 누락 CSP, 편집 속성이 들어간 발행 HTML, 리디렉션, 없는 자산, CSS 경로의 HTML 대체 응답은 실패로 판정했다. [실행 절차](P6_VERIFICATION.ko.md#실제-호스트의-공개-응답-확인)

GitHub 저장소의 홈페이지 값과 배포 목록에서 실제 호스트가 확인되지 않았다. P6.7과 P7.4는 운영·스테이징 URL 및 테스트용 권한이 필요하다. M150과 M204를 확인했고 등록된 E/M 사례 50건과 `git diff --check`가 통과했다.

## P7.2–P7.5 쇼케이스와 출시 리허설

- **P7.2** [F01–F22 쇼케이스](SHOWCASE.ko.md)에 공식 예제, 표·노트 예제, 추가 예제의 HTML과 편집용 JSON을 생성했다. Brave에서 375/1440px와 밝은·어두운 테마, 글 3개의 ID, 키보드 노트 토글, 두 ImageQuilt의 원본 치수 및 세 JSON의 재열기와 HTML 내보내기를 확인했다. [블로그 예제](../examples/blog/README.md)에 설치·정적 발행·데이터 디렉터리 복원 절차를 추가했다. E236/M217.
- **P7.3** [출시 절차](RELEASE.ko.md)와 Changesets 고정 버전 그룹을 추가했다. `pnpm release:dry-run`이 임시 workspace의 고정 lockfile로 `0.1.0-next.0`을 산출했다. 패키지 8개의 내부 의존성 버전, ESM·타입·SSR·정본 왕복·테마 자산·라이선스를 검증했다. 루트 패키지 manifest에는 기존 버전이 유지된다. E234–E235/M215–M216.
- **P7.4** 같은 후보의 블로그를 Brave로 작성·수정·발행·비공개·복원·삭제했다. 별도 디렉터리의 파일 백업에서 공개 글과 이미지, 관리자 인증 및 초안을 검증했다. 운영·스테이징 주소와 테스트용 권한이 확보되면 실제 호스트의 TLS·역할·보존 정책과 함께 수락을 진행한다.
- **P7.5** 운영 검증이 열려 있어 1.0 출시 판정은 대기다.

착수 시 P6의 운영 환경 제한, 패키지 소비 M097, 빌드 순서 M183과 W001을 확인했다. `pnpm check`에서 패키지 테스트 680개 및 실행기 검증 2개, E/M 등록 사례 검사, `pnpm review:regression E234 after`, `pnpm release:dry-run --with-blog`를 통과했다. 예제 편집기 번들의 기존 W001 경고가 다시 표시됐다. 다음 점검은 운영 환경에서의 P6.7 및 P7.4다.

## P7.1 사용 가이드

[사용 가이드](USER_GUIDE.ko.md)에 Playground 빠른 시작, F01–F22 메뉴·테마 사용법, React 제어형 편집기, JSON 저장과 HTML 발행 API, 호스트 어댑터, 노드 추가와 업그레이드 경계를 정리했다. 루트 README 및 문서 인덱스에 연결했다. P6.7의 실제 운영 수락이 대기 중인 동안 로컬에서 검증 가능한 문서 항목을 진행했다.

로컬 Node 26.14.0·pnpm 11.25.0에서 `pnpm install --frozen-lockfile`, `pnpm package:check`의 tarball 8개, `pnpm typecheck:playground`를 통과했다. 가이드에서 추출한 Node 명령을 실행해 한국어 제목이 든 HTML을 생성했고 React 예제를 TypeScript로 검사했다. Brave에서 `playground/test-document-roundtrip.mjs`와 `tests/blog-example-browser.mjs`를 통과했다.

P6→P7 전환 시 등록된 E/M 48건의 연결과 문서 관련 E117·E169·E222–E224 및 패키지 소비 M097, 순차 실행 M183을 점검했다. 새 실행 오류는 관찰되지 않았다. 예제 편집기 번들의 기존 W001 경고는 유지된다. 다음 점검은 P7.2의 기능별 전시 예제와 운영 설치 설명이다. 배포와 npm 공개는 작업표의 수락 조건을 따른다.

## P6 남은 접근성 및 호스트 검증

- **P6.2** Brave에서 본문 Tab 갇힘, 어두운 테마의 검은 툴바 화살표, 좁은 메뉴의 제목 줄 간격을 수정했다. 밝은·어두운 테마의 axe 위반 0건, 대비 확인 대상 422건의 최저 10.95:1, 실제 Tab·Enter·방향키·Escape·Space 탐색과 복귀를 확인했다. 메뉴와 노트 캡처 8장 중 포커스·색·줄 간격이 바뀐 화면을 육안으로 검토했다. 공용 편집기의 375/1440px 목록 들여쓰기와 원본 보존, 편집 노트 Alt+Down/Escape 및 Playground JSON·HTML 왕복을 재검증했다. VoiceOver는 생략했다. E231–E233/M212–M214.
- **P6.7** 로컬 예제의 프레임 정책·응답 헤더, 관리 세션·백업 캐시 제한, 비인가 백업·복원·삭제 거부, 발행된 이미지의 MIME 및 비공개 전환 뒤 접근 제한을 재검증했다. 기존 복원·삭제·정적 내보내기도 통과했다. GitHub 저장소 홈페이지 값이 비어 있고 배포 목록은 빈 배열, Pages 조회는 404였다. 실제 운영·스테이징 주소와 테스트용 권한이 확인될 때까지 운영 수락 항목을 열어 뒀다.

작업 시작에 E169/E223/E226/E228과 M150/M204/M207/M209를 확인했다. 완료 시 `pnpm review:regression E231 after`의 접근성·목록 회귀, 공용 노트·Playground 문서 왕복, `node tests/p6-host-http.mjs` 및 Brave의 `node tests/blog-example-browser.mjs`를 확인했다. E/M 등록 48건과 `git diff --check`를 통과했다. 브라우저 세션은 Brave 실행 파일만 사용했다.

## P6 Brave 수락 재검증

사용자 지시에 따라 이번 브라우저 수락을 macOS Brave 159.1.101.63에 한정했다. 착수 시 E169/E226/E227과 M150/M207/M208을 검토했다.

- **P6.1** 편집 → JSON 저장 → 재열기 → HTML 발행, 화면 폭 5개와 밝은·어두운 테마를 재검증하고 PNG 20장을 생성했다. Vite 오류 표시기 예외와 React의 도구 모음 렌더 경고를 수정했다. 브라우저 범위를 넓힐 때 기존 Firefox 실행 오류를 다시 확인한다. E229–E230/M210–M211.
- **P6.2** 375px의 밝은·어두운 편집기, 영문 메뉴 3개, 발행 노트의 axe 위반 0건과 노트 Tab·Space 동작을 확인했다. 어두운 테마의 인라인 코드 대비를 1.21:1에서 10.95:1로 높이고 흰 배경이 남은 메뉴 항목을 수정했다. 밝은 테마의 인라인 코드는 16.84:1이었다. 전체 수동 접근성 검증은 남겼고 VoiceOver는 생략했다. E228/M209.
- **P6.7–P6.8** 로컬 HTTP의 세션·권한 경계와 Brave에서 관리자 편집·발행·복원·삭제, Playground의 삽입·이동·Undo/Redo·포커스 회귀를 통과했다. 운영 호스트는 별도 수락이다.

`pnpm build`, `pnpm typecheck:playground`, `pnpm review:regression E228 after`와 `E229 after`를 실행했다. E229 재실행은 E230에 등록한 동일 명령과 검증을 포함한다. E/M 등록 사례 45건을 검증했다. 브라우저 세션은 Brave 실행 파일만 사용했다.

## P6 품질 및 운영 검증

[P6 수락 증거표](P6_VERIFICATION.ko.md)에 브라우저·장치·호스트와 명령을 기록했다. P6에 들어가기 전 전체 E/M 색인을 확인하고 브라우저 실행(E169/M150), 합성 조합(M190), 빌드 전파 및 발행 접근성을 중점으로 검토했다.

- **P6.1** Brave Chromium·Playwright WebKit의 실제 편집·저장·재열기·발행, 375·759·760·761·1440px 밝은/어두운 테마를 통과했다. 40개 PNG를 새로 생성했다. 시각 증거에서 발견한 HTTP fixture의 한글 인코딩 문제를 수정했고 제목을 검증에 포함했다. Firefox는 두 버전에서 실행 오류를 재현했다. E169/E227·M150/M208.
- **P6.2** axe에서 편집기 입력 이름과 모바일 코드·디버그 출력의 스크롤 접근성 오류를 발견해 수정했다. 재검사 대상 위반 0건. 실제 브라우저 키 입력으로 Tab·Space·포커스 테두리와 노트 열기/닫기, 대표 대비 18.80:1 및 13.44:1을 검사했다. axe에서 수동 검토로 분류된 대비 항목과 실제 스크린리더는 별도 유지한다. E226/M207.
- **P6.3–P6.4** 공식 샘플과 저장 표본의 HTML 제약 및 바이트 단위 재발행, 자산 누락·JSON·UTF-8·업로드 및 저장 실패를 검증했다. 50,000자와 노트 200개의 입출력 p95를 측정하고 로컬 회귀 상한을 테스트에 적용했다.
- **P6.5–P6.6** 독립 소비 환경에서 tarball 8개, ESM·타입·편집기 SSR을 검증했다. 작성용 청크에 서버 의존성이 들어오면 빌드를 차단한다. 블로그 로그인과 실제 편집 청크를 분리하고 다운로드 시점을 브라우저에서 검사했다. W001을 갱신했다.
- **P6.7** 실제 로컬 HTTP와 관리자 UI에서 공개 CSP·Trusted Types 제한, 요청 출처, 세션 만료, 로그인 요청 제한, 공개/비공개 자산 및 백업·복원·삭제 경계를 확인했다. 실제 운영 호스트는 별도 수락이다.
- **P6.8** 포인터·키보드·좁은 폭 터치, 바깥 드롭·취소·합성 조합에서의 무변경, 복합 표의 복제와 Undo, JSON 재열기 후 동일 발행 HTML을 검사했다. WebKit의 합성 조합 검사를 마지막에 격리했다. E209/M190.

`pnpm check` 680개, `pnpm package:check` 8개 패키지, `pnpm typecheck:playground`, `pnpm test:browser` 34개를 통과했다. E/M 등록 사례 42건의 연결과 `pnpm review:regression E226 after`, `pnpm review:regression E227 after`의 수정 후 회귀를 확인했다.

Windows 실제 저장, 모바일 실기기, 실제 OS IME·보조기술과 외부 영상 재생은 실행 환경 수락에 남겼다. VoiceOver는 사용자 지시에 따라 생략했다. 원격 CI는 실행하지 않았다.

## P5 파일시스템 저장소와 블로그 운영 예제

P5 착수 시 E/M 전체 색인에서 저장 형식·원자적 쓰기·복구·권한 경계를 검토했다. 백업 UTF-8 및 크기 한도(E198/E201), 임시 파일 정리(E200), 발행의 환경 분리와 브라우저 선행 빌드(M183)를 적용했다.

| 항목 | 구현 및 수락 근거 |
| --- | --- |
| P5.1.a | `packages/adapter-fs`에서 전용 디렉터리 잠금, 임시 파일 동기화, 교체와 디렉터리 동기화를 구현했다. 두 Node 프로세스에서 같은 리비전의 한 쪽만 저장된다. 슬러그·식별자 충돌 및 Windows 예약 이름, 심볼릭 링크 거부, 백업의 새 리비전 복원, 손상 진단, 잠금 또는 교체 실패의 이전 상태 보존을 로컬 검사했다. |
| P5.1.b | 공용 PublicationStore 및 AuthorizedRecoveryService를 파일 포트에 연결했다. 초안 리비전·공개 세대 번호·복구 시퀀스를 독립적으로 검사한다. 다시 열기, 비공개 전환, 이전 공개본을 복원해도 최신 초안이 남는 조건과 비공개 복구의 권한을 확인했다. |
| P5.2–P5.3 | 생성·편집·미리보기·저장·발행·수정·비공개·삭제 흐름 및 오래된 수정의 거부를 검증했다. 별도 리비전 확인으로 주소를 바꾸고 기존 주소의 HTTP 308과 정적 내보내기의 연결을 확인했다. 시간대 아카이브·태그·페이지네이션을 단위 검사했다. |
| P5.4–P5.5 | 순수 공개 페이지 빌더의 제목·요약·canonical·Open Graph, RSS·Atom·sitemap·robots 및 제목 이스케이프를 확인했다. 정적 출력에 공개 데이터·테마·관리 이미지를 포함하며 유실 자산과 기존 출력 경로를 거부한다. 초안 백업은 별도 저장 계약으로 왕복한다. |
| P5.6–P5.7 | 로컬 예제에서 루프백 바인딩, 요청 Host 및 변경 요청 Origin 검사, 서버 세션과 비인가 복구 거부를 확인했다. 관리 이미지 업로드는 10 MiB, 실제 포맷과 MIME 및 체크섬을 검사하고 SVG를 거부한다. 비공개 이미지와 관리 데이터는 익명 공개 요청에서 제공되지 않는다. |
| P5.8 | `examples/blog`에서 재사용 TufteEditor를 연결했다. Brave·WebKit에서 실제 본문 입력과 이미지 첨부, 편집 초안 미리보기·저장·발행, 공개본/초안 분리, 재발행, 주소 변경, 정적 내보내기, 복구본의 편집 화면 반영, 비공개·복원·삭제를 확인했다. E223–E225/M204–M206. |

`pnpm check` 680개, `pnpm package:check` 8개 패키지, Brave·WebKit 블로그 회귀를 통과했다. 로컬 반복 절차로 `pnpm review:regression E225 after`를 실행했고 E/M 등록 사례 40건의 연결을 검증했다. 공용 브라우저 회귀와 Python pytest 16개, TypeScript 클라이언트에서 실제 Python HTTP·SQLite를 거치는 호환성 검사도 통과했다. Python 실행 파일 누락의 재발과 대책을 E124/M113에 갱신했다. 실행 절차는 [예제 블로그 README](../examples/blog/README.md), 저장 경계와 잠금 복구 절차는 [어댑터 README](../packages/adapter-fs/README.md)에 남겼다. Windows 실제 저장 장치의 내구성과 운영 호스트의 권한·정리 정책은 P6 수락에 남긴다. VoiceOver와 원격 CI는 사용자 지시에 따라 생략했다.

## P4 발행 렌더러와 호환성 검증

P3의 남은 실기기·실제 입력 수락은 P6에 연결돼 있다. P4 시작 전 E/M 전체 색인을 검토하고 발행 ID(M146), 원본 DOM·시각 비교(M110/M165), 폰트 로딩과 실패(M145/M153), 빌드 순서(M183)를 우선 확인했다.

| 항목 | 변경 및 검증 |
| --- | --- |
| P4.1 | `packages/blog/test/publication.test.mjs`에서 실제 SQLite 공개 스냅샷과 순수 정적 렌더러의 HTML 바이트가 같고 재실행 결과가 결정적임을 확인했다. `tests/server-browser.mjs`의 공개 HTTP 페이지에서 CSP와 JS 비활성으로 5개 폭을 확인했고, 두 글의 ID 및 좁은 폭 토글이 서로 간섭하지 않았다. DOM에서 편집기 속성과 실행 스크립트를 검사했다. |
| P4.2 | `packages/theme`의 두 발행 CSS를 분리했다. 삽입 테마는 1440px 호스트 안에서도 761·760·759·375px 열에 대응한다. 관리 화면의 배경·제목·문단·루트 크기와 라벨이 유지됐다. Brave 및 WebKit의 `tests/theme-modes-browser.mjs` 결과를 확인했다. |
| P4.3/P4.3.a | `pnpm test:upstream-full-page`와 `pnpm test:upstream-sections`로 고정 예제 9개 섹션·60개 블록·7개 노트 및 글꼴을 검사했다. 375·759·760·761·1024·1440px에서 검증된 단일 영상 영역 밖 픽셀 차이 0. 공식 예제와 F01–F22 로컬 fixture의 [비교 기준과 허용 차이](ADR_PUBLICATION_THEME_P4.ko.md)를 기록했다. |
| P4.4 | `packages/render/styles.css`에서 넓은 폭의 투명 체크박스를 탭 순서에서 제외했다. 좁은 폭은 JS 없이 이름이 부여된 기본 체크박스의 포커스 테두리·Space·클릭이 작동한다. CSS와 JS를 둘 다 끈 문서에서도 노트가 보였다. E219/E221·M200/M202. |
| P4.5 | Brave 글꼴 검사로 ET Book 및 실제 한글 serif/sans 글리프, Source Han OTF 비교, 폰트 요청 차단과 대체 사용을 확인했다. Playground에서 편집·미리보기·발행, 밝은/어두운 테마, 연속 긴 노트와 합본 ID·카운터 및 375·759·760·761·1440px 가로 넘침을 확인했다. 폰트 검증 중 빈 편집기의 첫 JSON 열기 오류를 고쳤다. E220/M201. |
| P4.6 | `@lexical-tufte/theme`의 편집용·전체 발행·삽입 발행 CSS를 구축했다. 빌드에서 한글 글꼴 해시·범위 중복·현대 한글 11,172자·라틴 제외 및 실제 파일 경로를 검증한다. 패키지에는 한국어 WOFF2·고정 ET Book WOFF·라이선스가 들어간다. Playground가 편집 테마를 직접 연결하며, 패키지 소비와 테마의 CSP/no-JS 검증을 실행했다. E222/M203. |

`pnpm check` 674개 및 `pnpm package:check` 7개 패키지를 통과했다. E219–E222와 M200–M203을 연결했다. 등록된 E/M 37건을 검사했고, 로컬 반복 절차로 E219와 E222의 수정 후 회귀를 재실행해 통과했다. 실제 스크린리더·모바일 실기기·외부 영상 재생과 다른 OS의 폰트 대체 동작은 P6에 유지한다. 사용자 지시에 따라 VoiceOver와 원격 CI는 생략했다.

## P3 순차 구현 및 수락 검증

| 작업 | 구현·검증 결과 |
| --- | --- |
| P3.1.g.1–g.2 | [블록 수락표](EDITOR_BLOCK_ACTIONS.ko.md)를 정리했다. `DraggableBlockPlugin/index.tsx`에서 + 메뉴와 동일한 유형을 검색하는 슬래시 메뉴를 구현했다. 1440/375px에서 포커스와 취소 시 리터럴 보존, 그림 삽입 취소, 정의 목록 삽입 확정과 입력 경계를 확인했다. E212/M193. |
| P3.1.g.3–g.5 | `packages/lexical/src/blockOperations.ts`를 공용 명령으로 연결했다. 선택, 위·아래 이동, 명시적 섹션 이동, 복제·삭제와 한 번의 Undo/Redo를 검증했다. 기본 드래그의 섹션 경계 거부와 Alt 드래그 성공, 다중 문단 선택의 무변경 및 안내, 노트 ID 재발급·제목 앵커와 내부 링크·관리 자산 보존을 확인했다. 연결할 수 없는 문서 자산의 붙여넣기는 거부한다. E216/M197. |
| P3.1.g.6–g.7 | 375px에서 **Block Actions**, **Insert After Block**의 실제 터치 포인터 경로, 이동·복제·정의 목록 삽입 및 라이브 영역의 발표 문자열을 확인했다. 네 차수의 대표 경로에서 JSON 저장·재열기 후 발행 HTML이 바이트 단위로 동일했다. E213/M194. |
| P3.2 | 공용 편집기와 Playground의 키보드·선택·포커스·클립보드·Undo/Redo를 회귀 검증했다. 합성 한국어 조합과 375/390px 터치 에뮬레이션을 포함했다. |
| P3.3.a–b | `TufteArticlesPreview.tsx`의 격리 iframe, 공용 렌더러, 발행 HTML과 의미 DOM 비교 및 입력 진단을 확인했다. `useTufteDraftRecovery.ts`에서 로컬 복구 상태와 나가기 보호를 구현했다. 복구 목록, 변경 경로와 JSON 비교, 충돌, 확인·취소, 저장 한도 실패 후 마지막 정상본 보존 및 공개 HTML과의 독립성을 재로딩까지 검증했다. E214/E218·M195/M199. |
| P3.4.a–b | `packages/editor-ports/src/imageUpload.ts`의 AssetStore 계약을 로컬 개발 서버와 연결했다. 같은 파일의 해시 ID·같은 바이트, 허용 origin, MIME·매직바이트·10 MiB·SVG 거부, 취소·전송 오류·재시도, Alt text·장식 및 캡션 수정·삭제를 검사했다. 이미지 단독 배치의 본문·여백·전체 폭 이동과 자산 ID·URL의 JSON·HTML 보존을 확인했다. [파일 보존 및 이관 계약](../playground/README.ko.md#그림-업로드와-자산-보존). E212/E215·M193/M196. |
| P3.5 | 375px에서 사이드노트·마진노트의 본문을 탭해 직접 편집하고 JSON 저장·재열기와 HTML 발행을 확인했다. 미리보기 375px와 발행 759/760/761px에서 읽기용 토글을 따로 검증했다. E217/M198. |

`pnpm check`, `pnpm package:check`, `pnpm typecheck:playground`, 공용 `pnpm test:browser`와 WebKit·Brave의 Playground 회귀를 로컬에서 실행했다. 공식 예제와 F01–F07, F08–F13 문서 편집·발행, F14–F18 레이아웃 및 F19–F22 배치를 연결해 검사했다. 대표 발행 폭은 375/759/760/761/1440px이다. E210–E218과 M191–M199를 완료 리뷰에서 연결했다. 등록된 E/M 사례 33건의 연결을 검사했고, `pnpm review:regression E218 after`로 변경 경로와 복원 검사를 재실행해 통과했다. 다음 P단계에 들어갈 때 전체 오류 기록을 다시 검토한다.

사용자 지시에 따라 VoiceOver를 생략했다. 실제 한국어 IME 및 모바일 실기기와 보조기술의 P6 수락, 운영 자산 호스트의 이관·권한 검증은 별도 항목으로 유지한다. 운영 호스트에서는 발행용 HTML과 자산 URL을 함께 제공해야 한다. 원격 CI는 실행하지 않았다.

## 2026-12-13 P3.1.d–f 컨텍스트 입력·재사용 편집기·기능 발견

- **P3.1.d** Playground에서 Shift+F10과 Context Menu 키를 현재 커서에 연결하고 Escape 포커스 복귀를 확인했다. 공개 예제의 컨텍스트 UI 및 IME 키 경계·모바일 touch 회귀와 메뉴 삽입·Undo/Redo를 통과했다. 접근성 트리와 키보드 경로를 검사했으며 VoiceOver는 사용자 지시로 생략했다. E211/M192.
- **P3.1.e** 공용 편집기 경계와 독립 예제 소비를 `pnpm check`, 패키지 6개 소비 검사, 전체 브라우저 34개로 확인했다. 복수 인스턴스·readonly·교체·언마운트·재마운트와 호스트 어댑터의 지연 응답을 검증했다.
- **P3.1.f** 영문 메뉴·속성 패널·공식 예제의 대표 기능을 `pnpm test:tufte-actions` 및 `playground/test-sample-acceptance.mjs`로 재검증했다. JSON·재열기·발행 및 기존 메뉴 역할이 유지된다. P3.1.g.1의 조작 규칙은 [수락표](EDITOR_BLOCK_ACTIONS.ko.md)에 기록했다.

## 2026-12-13 P3.1.c 블록 유형에 따른 컨텍스트 메뉴

- 제목 앵커는 h2↔h3 변환에서 유지한다. 앵커 또는 문단 서식이 유실되는 변환은 공용 Lexical 명령에서 차단하고 우클릭 메뉴에서 숨겼다. 단위 14개와 WebKit의 클릭 대상·앵커·삽입·Undo/Redo 검사를 통과했다. E210/M191.

## 2026-12-13 P3.1.b 텍스트 선택 플로팅 툴바

- Tufte 편집기에 공용 아이콘·키 안내를 사용하는 플로팅 툴바를 연결했다. 한 블록의 텍스트를 선택하면 굵게·기울임·밑줄·링크·인라인 코드·강조를 제공한다. 문서 제목·부제목에는 인라인 코드만 표시한다. 접힌 범위·공백·노트 내부·코드 블록·조합 중에는 팝업을 숨기고 일반 링크 선택은 기존 링크 편집기로 연결된다.
- **Sidenote**와 **Margin Note**는 허용된 본문에서 선택한 텍스트를 보존하고 읽기 순서의 끝에 추가한다. 역방향 범위, Undo/Redo, 실제 링크 작성, 제목 코드와 노트의 저장·재열기·동일 HTML 발행을 검증했다.
- 1440·375px WebKit·Brave에서 팝업의 화면 범위·아이콘·접근성 이름 및 **Alt+Shift+F → 방향키 → Enter → Escape**를 확인했다. 기본 Escape blur, 프로그램 선택 반영 시점, Safari 합성 조합 간섭을 기록했다. E207–E209/M188–M190 및 E081/M068. 실제 OS IME·보조기술은 별도 수락이다.
- `pnpm check` 단위 671개와 실행기 자체 2개, Playground 타입 검사, 두 브라우저의 E207, 기존 메뉴·블록 조작·문서 왕복 및 Contextual UI 회귀가 통과했다. CI와 VoiceOver는 생략했다.

## 2026-12-13 메뉴 아이콘과 플랫폼별 단축키 표시

- P3.1.a 사용자 피드백을 반영했다. **Document Elements**, **Formatting & Layout**, **Editing** 버튼과 우클릭 그룹에 아이콘을 표시했다. 이전에 아이콘이 없던 문맥 명령과 문단 스타일에도 아이콘을 추가했다.
- 등록된 단축키를 펼친 메뉴에 직접 표시했다. 예를 들어 **Bold**는 macOS `⌘B`, Windows `Ctrl+B`다. **Redo**는 macOS `⌘⇧Z`, Windows `Ctrl+Y / Ctrl+Shift+Z`다. 메뉴 이름과 접근성 단축키 속성이 서로 중복되지 않는다. E206/M187.
- WebKit·Brave의 E206 회귀에서 Mac/Windows/Linux 플랫폼별 키 표기와 편집·Undo/Redo, 375px의 메뉴 경계, 삽입·우클릭·포커스 복귀와 JSON/발행 왕복을 확인했다. Windows/Linux 플랫폼은 Mac에서 에뮬레이션했다. `pnpm check`와 Playground 타입 검사도 통과했다.

## 2026-12-13 P3.1.a 편집 명령 레지스트리와 키 검증

- `playground/overlay/packages/lexical-playground/src/plugins/tufteActions.ts`에 영문 이름, 아이콘, 미리보기, 단축키와 공통 명령 payload를 연결했다. 툴바와 + 삽입의 H3, 툴바와 우클릭의 Sidenote에 같은 아이콘과 이름을 확인했다. 선택 위치와 스키마 검사, 제목별 실제 글꼴 크기, 위치 기준 삽입·드래그·포커스 복귀는 기존 경로에서 재검증했다.
- Tufte 모드에서 upstream H1·체크리스트·코드 블록 등 메뉴 범위 밖의 키와 개발자 도구 조합이 가로채지지 않도록 했다. 기본 굵게·기울임·밑줄·이력 및 기존 링크·취소선·서식 지우기 조합을 제공한다. 접근성 이름은 영문 동작 이름이고 키는 `aria-keyshortcuts`와 툴팁에 표시된다. E203/M184.
- Mac의 WebKit과 Brave에서 macOS/Windows/Linux 플랫폼 값으로 굵게·취소선 및 Undo/Redo, 미지원 키, 합성 조합 중 단축키 가드를 검사했다. 375px에서 툴바 항목 범위와 접근성 키 안내를 확인했다. Windows/Linux 실제 장비의 OS 전역 예약 키와 실제 IME·보조기술은 확인 범위가 아니었다.
- P2 → P3 전환에서 전체 E/M 색인과 저장·키·이력·빌드 관련 기록을 리뷰했다. E204/M185의 타입 검사와 E205/M186의 DOM 선택 반영 대책을 적용했다. 다음 P3.1.b에서 실제 선택 범위·조합·포커스와 공용 동작 표시를 확인한다.
- `pnpm check`의 단위 테스트 671개와 실행기 자체 2개, Playground 타입 검사, WebKit·Brave의 E203 등록 검증, E204, 패키지 6개 소비 및 `pnpm test:contextual-ui`가 통과했다. 공유 빌드와 브라우저 검사는 순서대로 실행했다. CI와 VoiceOver는 생략했다.

## 2026-12-13 P2.5.b 비정상 JSON과 부분 저장 검증

- **데이터 경계** 공용 검증에서 중복 note·asset ID, 끊어진 자산 참조, 지원하지 않는 URL·속성의 정확한 위치를 확인했다. JSON 문자·노드 깊이·개수·텍스트·자산 수는 한도 값과 한도 초과를 각각 검사했다. 일반 validator에서도 접근자 배열을 읽지 않고 희소 배열을 진단한다. E036/M033.
- **Playground** WebKit·Brave에서 잘린 JSON, 잘못된 UTF-8, 바이트·문자 한도, 알 수 없는 필드의 거부와 선택 원본 파일의 바이트를 검증했다. 두 번째 파일 선택을 취소한 뒤 첫 읽기가 끝나도 열린 DOM·저장 JSON·발행 HTML과 Undo/Redo가 유지됐다. 여러 추가 문서 중 하나가 잘못됐을 때 미리보기는 이전 묶음을 유지했다. E198/E199·M179/M180.
- **백업** 읽기·쓰기 기본 한도를 16 MiB로 맞추고 과대 출력을 교체 전에 거부했다. 임시 파일의 부분 쓰기·동기화·닫기·교체 실패에서 이전 백업의 바이트와 임시 파일 정리를 확인했다. 대상은 로컬 파일시스템이며 OS 강제 종료는 이번 검사에 포함되지 않았다. E200/E201·M181/M182.
- **검증** `pnpm check` 단위 671개와 실행기 자체 2개, Playground 타입 검사, tarball 6개 소비, E036·E198–E201 등록 실행과 두 브라우저의 기존 JSON 마이그레이션·HTML 문서 가져오기 회귀가 통과했다. 공용 빌드가 겹친 실행의 탐색 타임아웃을 기록하고 순차 실행으로 전환한 뒤 `pnpm test:browser` 34개가 통과했다(E202/M183). CI와 VoiceOver는 생략했다.

## 2026-12-13 P2.5.a 저장 마이그레이션과 피드백 유지

- **저장 형식** WebKit·Brave의 `playground/test-json-migration.mjs`에서 v1 구형 노트, v2 Lexical format 1의 열기·편집·저장·재열기·발행·합본 미리보기를 확인했다. 세 버전 축의 미지원 입력은 위치 진단을 반환했다. 기존 DOM·JSON·Undo/Redo와 원본 파일 바이트를 비교하고 원본을 다시 열었다. v2 다운로드는 저장 형식 descriptor를 보존한다. [지원 계약](DOCUMENT_SCHEMA_V1.ko.md#p25a-저장-형식과-복원).
- **복원 경계** 재발한 배열 getter 실행(E036/M033)과 과도한 입력 깊이의 스택 초과(E196/M177)를 공통 descriptor 검사로 차단했다. v2를 직접 열지 못했던 E197은 제품과 미리보기에 공통 마이그레이션을 적용해 수정했다(M178). SQLite에서는 정상 백업 복원 후 이전과 같은 문서·새 리비전을 확인했고, 잘못된 버전·CAS 경합·쓰기 실패 때 상태 보존을 확인했다.
- **피드백** Google SRE, IHI PDSA, DORA를 검토해 작업 ID에 피드백의 반영 위치·통과 기준·다음 검토 시점을 연결했다. 로컬 실행기는 단계별 소요 시간·결과·건너뛴 명령을 기록한다. E196은 3045ms, E197은 7141ms로 통과했고 자체 시험에서 빌드가 종료 코드 7일 때 브라우저 단계가 건너뛰어졌다. 첫 기준 측정과 P2.5.b의 다음 점검을 [피드백 실행 절차](REGRESSION_REVIEW.ko.md#피드백을-유지하고-개선하는-방법)에 남겼다.
- **검증** `pnpm check` 단위 665개 및 실행기 자체 2개, Playground 타입 검사, tarball 6개 소비, 전체 브라우저 회귀 34개, E196·E197 등록 재실행과 WebKit·Brave의 기존 문서·HTML 가져오기 회귀가 통과했다. CI와 VoiceOver는 생략했다. 다음 작업은 P2.5.b의 참조·비정상 입력 및 취소·부분 저장 경계다.

## 2026-12-12 P2.4.a 전체 Tufte HTML 문서 가져오기

- Playground의 **Open HTML Document**와 `@lexical-tufte/document/html-document`를 추가했다. 단일 article 또는 단일 article을 담은 HTML 문서를 파싱해 검증한 JSON을 만든다. 브라우저 진입점은 편집기 로딩 전후의 순수 발행 HTML을 비교한 뒤 상태를 교체한다. [지원 범위와 반복 명령](HTML_DOCUMENT_IMPORT_P24.ko.md).
- 공식 예제의 9개 섹션·60개 블록·7개 노트, 프로젝트의 단일 발행 article, 제3자 Tufte 문서를 WebKit·Brave에서 검증했다. 공식 원본의 활성 iframe은 해당 속성 위치로 거부했으며, 허용 정책으로 명시적으로 바꾼 입력에서 코드 예시 텍스트를 그대로 보존했다. 프로젝트 발행 HTML 재가져오기와 저장 JSON 재열기의 동일 발행, 목록 순번 점프 등 거부 전후 편집 DOM·JSON·Undo/Redo를 확인했다.
- 375·759·760·761·1440px에서 키보드 노트 토글, 표 헤더·접근 가능한 이름·Tab 포커스·내부 스크롤과 문서 너비를 확인했다. 공식 예제의 파서 공백, 표 fixture의 데스크톱 너비, 편집 후 번호가 달라지는 목록, 서브패스 타입과 회귀 등록 오류를 각각 E192–E195/M173–M176에 기록했다. 완료 리뷰에서 공용 영상 정책과 이전 상태 보존 대책 E189/E190·M170/M171도 재검증했다.
- `pnpm check` 단위 661개 및 검증 실행기 2개, `pnpm typecheck:playground`, `pnpm package:check` 6개, `pnpm test:browser` 34개, 신규 등록 E192–E195와 기존 코드·영상 가져오기 제품 테스트가 통과했다. 이번 수락은 브라우저 실행으로 확인했고 CI와 VoiceOver는 생략했다. 다음 작업은 P2.5.a의 지원 버전별 마이그레이션·원본 복원 검증이다.

## 2026-12-12 P2.3.e 통합 왕복과 P2.4 발행 비교

- **P2.3.e** [F10–F19 통합 왕복 검증표](MEDIA_ROUNDTRIP_P23E.ko.md)와 `pnpm test:p23e`를 추가했다. 편집 → JSON 저장·재열기 → HTML 발행에서 노트 인접 순서, 그림의 섹션·캡션 구조, 표·코드·영상과 ImageQuilt를 확인했다. WebKit·Brave에서 두 실행이 통과했고 반응형 경계는 375·759·760·761·1440px에서 확인했다.
- **P2.4.0·P2.4.b** [전체 문서 HTML 가져오기 단계](HTML_DOCUMENT_IMPORT_P24.ko.md)를 작업표에 연결했다. Lexical 보조 HTML과 순수 발행의 대표 코드·영상·표·노트 DOM을 비교했다. 실제 미리보기의 로컬 링크에 필요한 샌드박스 주소를 정규화한 뒤 다운로드 합본과 두 article DOM이 일치했다.
- **오류 리뷰** Lexical 보조 HTML의 코드 언어와 강조 토큰 손실을 브라우저에서 재현했다. `CodeBlockNode.ts`를 수정하고 같은 브라우저 하네스에 언어·토큰·탭·개행 검사를 추가했다. E191 단계 검증과 M172 통과를 확인했다. P2.3 → P2.4 전환에서 공용 URL 정책 E189/M170, HTML 가져오기 무변경 경계 E190/M171와 새 E191/M172를 함께 점검했다. 전체 문서 진입점 구현 시 같은 경계를 다시 검사한다.
- **실행 결과** `pnpm check`의 워크스페이스 단위 658개와 검증 실행기 자체 테스트 2개, `pnpm typecheck:playground`, `pnpm review:regression E191`, `pnpm test:browser` 34개 스크립트가 통과했다. 전체 문서 가져오기(P2.4.a)와 실제 기기·외부 서비스 수락은 열려 있다. VoiceOver와 CI는 생략했다.

## 2026-12-12 P2.3.d 코드·영상 외부 HTML 조각 변환

- **편집 경로** Playground의 **Import HTML Blocks**로 지원되는 코드·영상 조각을 마지막 섹션에 추가한다. 편집기의 일반 HTML 붙여넣기와 분리된 파일 명령으로 실행하며, 성공한 가져오기는 Undo 한 번으로 되돌린다. 브라우저 외부에서는 `@lexical-tufte/document/html-media-fragment` 진입점을 사용한다. [지원 범위와 검증 절차](HTML_MEDIA_FRAGMENT_P23D.ko.md).
- **지원과 거부** 코드 언어·폭·방향·정렬·공백·탭·줄바꿈·강조 토큰과 figure/div 영상의 URL·제목·비율을 확인했다. 영상 URL 및 iframe 정책은 변환·편집·발행에서 공용으로 사용한다. 미지원 구조·속성·URL은 위치 진단을 반환하고 입력 전체를 거부한다. 기존 문서는 DOM·JSON·발행 HTML 비교로 보존을 확인했다. E189–E190/M170–M171.
- **실행 결과** 등록 `pnpm review:regression E189` 및 E190, `pnpm check` 단위 658개, `pnpm typecheck:playground`, `pnpm package:check` 6개 패키지와 `pnpm test:browser` 34개 스크립트가 통과했다. WebKit·Brave 제품 경로에서 가져오기 → Undo/Redo → JSON 저장·재열기 → 발행 HTML의 재가져오기와 거부를 확인했다. 기존 F14–F18 레이아웃과 문서 왕복도 통과했다. 영상 응답은 대체했으며 실제 공급자 재생과 전체 HTML 문서의 변환은 별도다. CI와 VoiceOver는 생략했다.

## 2026-12-12 그림 자산 교체와 표 캡션 회귀

- **P2.3.b** Playground에서 일반 그림 및 ImageQuilt의 **Document image asset**을 교체할 수 있다. ImageQuilt는 문서 자산의 실제 픽셀 치수 두 값을 요구하고 없는 자산·이동한 대상·변경된 이미지 스냅샷을 거부한다. 기존 캡션과 폭·형제 노드를 유지한다. WebKit·Brave에서 치수 누락 진단, 교체·Undo/Redo, 저장 → 재열기 → HTML 발행 및 삭제된 자산 참조로 여는 작업의 거부를 확인했다. E186/M167.
- **P2.3.c** **Edit Table Dimensions**에 선택 캡션을 추가했다. 발행의 `table > caption`이 표의 접근 가능한 이름을 제공하고 관련 스크롤 영역에도 이름을 붙인다. 375·759·760·761·1440px에서 표 내부 스크롤, 헤더, 재열기·재발행과 접근 가능한 이름을 WebKit·Brave로 확인했다. E187/M168.
- **P2.3.d** 같은 F14–F18 왕복에서 기존 코드·언어·공백·비디오 주소 및 비율을 재검증했다. 외부 HTML 변환 정책 통합과 실제 YouTube 재생은 열린 상태다.
- **검증** `pnpm check`의 워크스페이스 단위 테스트 655개와 실행기 자기 테스트 2개, `pnpm test:browser` 34개, 등록 E186·E187·E188이 통과했다. 별도 Playground 타입 검사에서 발견한 노트 메뉴의 리터럴 타입 문제를 수정했고, `pnpm typecheck:playground`로 overlay 반영부터 검사까지 재실행할 수 있다. CI 및 VoiceOver는 생략했다. 외부 자산 공급자의 원본 치수, 운영 호스트, 실기기와 실제 입력·보조기술 수락은 별도다.

## 2026-12-12 로컬 회귀 검증의 반복 실행과 효과 리뷰

- [실행 절차](REGRESSION_REVIEW.ko.md)와 `AGENTS.md`에 기존 검사가 놓친 조건, 보강한 검사, 수정 전후 결과를 연결하는 기준을 반영했다. 오류가 재발하면 기존 E/M 기록을 갱신하고 실제 환경 검증은 별도로 남긴다.
- `pnpm review:regression`은 등록 오류를 단계별로 실행한다. 최초 실패에서 의존 검사를 중단하고 종료 코드·로그·실행 시점의 커밋과 작업 트리 상태를 기록한다. `pnpm check`에 등록 검증과 실행기 자기 검증을 연결했다.
- `pnpm check`, E014/M012·E177/M158·E178/M159 등록 회귀가 모두 통과했다. E014의 실패 주입에서 다음 단계가 건너뛰어졌고, E178은 격리 복사본의 보호 조건 제거 시 기대한 단언이 실패하고 복원 시 통과했다. 원격 CI는 생략했다.
- 재실행에서 `pnpm check`의 워크스페이스 단위 테스트 652개와 실행기 자체 테스트 2개, 등록 E014·E177·E178, `pnpm test:browser` 34개 스크립트가 통과했다. CLI 전체에 빌드 실패를 주입해 종료 코드 7의 전파, 의존 단계의 미실행과 증거 JSON 보존을 확인했다. 미등록 ID와 잘못된 실행 단계는 종료 코드 2를 반환했다. E178의 격리 보호 조건 제거·복원 시험에서도 의도한 실패와 통과를 각각 확인했다.

## 2026-12-12 공식 예제 DOM 대응 완료 및 노트 종류 전환

- **P2.2.e** [F01–F22 DOM 대응표](UPSTREAM_DOM_PARITY_P22E.ko.md)와 [newthought 앵커 결정](ADR_NEWTHOUGHT_NOTE_ANCHOR.ko.md)을 현재 구현으로 갱신했다. 9개 섹션·60개 블록·7개 노트의 속성·자식 순서와 실제 편집 → JSON 저장 → 재열기 → HTML 발행을 검증했다. 레거시 embed 주소는 정확한 경로에 `UNSAFE_EMBED`를 반환했으며 기존 편집기 상태를 유지하고 HTML을 생성하지 않았다.
- **공식 예제 시각 비교** 375·759·760·761·1024·1440px에서 공식 영상의 부모 기준 패딩과 발행의 래퍼 기준 16:9를 각각 실측했다. 글꼴 CSS 라우트와 영상·코드·노트 제어부 공백의 비교 조건을 수정한 뒤 여섯 폭에서 iframe 바깥 RGBA 차이 0을 확인했다. ET Book 4개 face·이미지 5개·노트 7개를 로컬 자산으로 확인했다. E183–E184/M164–M165.
- **P2.3.a (F10–F12)** 공용 `SET_TUFTE_NOTE_KIND_COMMAND`를 **Convert to Margin Note**, **Convert to Sidenote**로 툴바와 우클릭 메뉴에 연결했다. 전환 시 기존 ID·선택 범위·서식·링크·이미지를 유지한다. 그림 안 마진노트의 사이드노트 변환은 스키마에 따라 거부한다. WebKit·Brave로 실제 양방향 메뉴, Undo/Redo, JSON 재열기·HTML 발행과 이미지 치수를 검사했다. 발행에서 375·760px은 Space 토글을, 761·1440px은 여백 표시를 확인했다. E185/M166.
- **검증** 워크스페이스 빌드·타입 검사와 단위 652개, `pnpm test:browser` 34개 스크립트, 공식 예제 전체 페이지 회귀, WebKit·Brave의 Playground 문서 왕복을 통과했다. Playground 블록 조작·F14–F18·F19–F22·발행 노트 브라우저 회귀도 통과했다. CI와 VoiceOver는 생략했다.
- **다음 구현** P2.3.b의 관리 그림 자산 경계를 확인했다. 일반 그림의 호스트 자산 교체는 로컬 어댑터에서 검증됐다. ImageQuilt의 기존 자산·치수는 보존되며 현재 외부 공급자 응답은 새 원본의 픽셀 치수를 제공하지 않는다. 운영 호스트, 실기기·네이티브 Safari, 운영체제 IME/공용 클립보드, 실제 YouTube 재생은 수락표에 열려 있다.

## 2026-12-12 F13 호스트 그림 교체, F17 발행 진단, P2.2.d 직렬화 검증

- **F13** `TufteEditor`의 호스트 자산 선택기에서 일반 그림을 교체할 수 있다. 커서가 있는 캡션의 그림을 기본 대상으로 잡고, 같은 대체 텍스트도 순번과 캡션으로 구분한다. Brave에서 테스트 어댑터의 리비전을 선택해 JSON 저장·재열기와 HTML 발행을 확인했다. 다른 그림, 캡션, 너비가 유지됐다. 연결 중 그림을 이동하는 회귀와 만료·갱신·재시도도 통과했다. E177/E179·M158/M160. 운영 공급자 환경은 수락 대기다.
- **F17** 스키마가 허용하는 코드 자식의 인라인 서식이 발행 과정에서 사라지는 것을 수정했다. 정확한 자식의 `format` 경로에 `UNSUPPORTED_RENDER_PROPERTY`를 반환하고 HTML 생성을 차단하며 JSON은 보존한다. 렌더러 단위 회귀 통과. E178/M159.
- **P2.2.d.1** [필드 대조표](CAPABILITY_F01_F09_P22D.ko.md)에 정본 스키마 35개 타입을 정리하고 추가·누락·중복 및 필드 불일치 검사를 전체 타입으로 확대했다.
- **P2.2.d.2** Brave의 대표·거부 fixture에서 저장·재열기, 순수 renderer의 의미 DOM과 노트의 키보드 토글을 검증했다. 1440/375px에서는 같은 대표 문서의 목록·인용문·사이드노트 툴바 명령, Undo/Redo, 한국어 CDP 조합 취소 뒤 JSON과 HTML 보존을 확인했다.
- **F18** Brave의 실제 YouTube iframe 요청에 루프백 origin Referer가 포함됐다. 재생 버튼을 눌렀으나 영상 시각은 0에 머물렀고 오류 코드는 확인되지 않았다. 기존 Vimeo 재생 확인은 유지한다. E176/M157.
- **회귀 보완** 블록 메뉴가 열린 직후 포커스가 본문에 있을 때 Escape로 닫히도록 했다. 포커스가 우클릭한 블록으로 돌아오는지 브라우저에서 확인했다. 발행 보조 HTML은 실제 발행과 동일한 scoped 스타일에서 5개 폭을 비교했다. macOS의 글꼴 proof는 해시를 대조한 원본 OTF와 WOFF2를 같은 브라우저에서 비교했다. E179–E182/M160–M163.
- **검증** `pnpm build`, `pnpm typecheck`, `pnpm test` 650개, `pnpm test:browser` 34개 스크립트 및 P2.2.d.2 semantic DOM 별도 실행, 호스트 자산 단위 회귀 8개 및 Brave의 교체·갱신, 노트 편집 17개와 그림·표 레이아웃 회귀, WebKit의 F14–F18 편집 → JSON 저장 → 재열기 → HTML 발행과 375·759·760·761·1440px 검사를 통과했다. macOS 전체 브라우저 회귀는 `CHROMIUM_PATH`에 설치된 Brave를 지정하고 `FONT_SOURCE_DIR`에 해시가 고정된 원본 OTF를 주어 실행했다. Playwright 고정 Chromium이 필요한 스크립트는 134.0.6998.35 headless shell을 사용했다. 린트·편집기 경계·회귀 계약 검사도 통과했다. CI와 VoiceOver는 생략했다. 운영 호스트·물리 모바일·Safari 전체 UI와 운영체제 IME/공용 클립보드 수락은 [수락 검증표](archive/VERIFICATION_PLAYGROUND_ACCEPTANCE_2026-12-11.ko.md)에 남겼다.

## 2026-12-12 F01–F22 남은 수락 검증과 F16·IME 수정

- **F16** WebKit에서 포커스된 표가 좌우 방향키로 움직이지 않는 것을 창 표시/헤드리스 모두 재현했다. 렌더러는 첫 행 셀에 Tab 탐색 지점을 제공하고, 발행 호스트는 `table-scroll.js`를 선택적으로 불러 좌우 방향키를 지원할 수 있다. Brave·WebKit에서 375px 기준 두 경로와 문서 전체가 가로 스크롤되지 않는 것을 확인했다. 내려받는 article과 미리보기는 스크립트 없이 Tab으로 열을 탐색할 수 있다. E173/M154.
- **F06** 조합 중 Escape가 Lexical 기본 blur로 넘어가는 문제를 수정했다. Brave의 합성 조합 Escape/229/Process, 일반 Escape·포커스 복귀, 375·1440px 목록 들여쓰기 깊이와 Tab 경계를 확인했다. 실제 macOS 한국어 입력기로 글자를 조합하는 검증은 열려 있다. E174/M155.
- **F12·F13** Brave의 키보드 복사·붙여넣기에서 복제 노트 ID와 이미지가 보존됐다. 로컬 호스트 자산 검색·리비전 교체·재열기, 실패와 늦은 응답 방어를 검증했다. 운영체제 공용 클립보드 및 실제 배포 호스트의 그림 자산 교체는 수락 대기다. E175/M156.
- **F01·F04·F05·F10·F11·F14·F15·F17·F19·F20·F21** Mac의 창 표시 WebKit에서 대표 폭의 그림·전체 폭·표·코드·비디오 구조와 한글 글꼴·다크 모드·합본 회귀를 확인했다. Chromium의 390px 모바일 에뮬레이션도 통과했다. 네이티브 Safari는 시험 페이지가 열린 것까지 확인했고 UI 도구는 시간 초과, 화면 캡처 권한은 false였다. 물리 모바일·외장 키보드 및 다른 OS의 글꼴 수락은 장비가 필요하다.
- **F18** 두 외부 플레이어가 실제 응답했다. 같은 샌드박스·referrer 설정의 Vimeo iframe을 창 표시 WebKit에서 재생해 영상 시각이 1초를 넘은 것을 확인했다. YouTube는 플레이어를 표시했으나 영상 시각 증가를 확인하지 못했다. E176/M157.
- **검증** `pnpm build`, `pnpm test` 649개, 렌더 패키지의 보조 스크립트 포함 검사, Brave와 WebKit의 Playground 회귀를 통과했다. VoiceOver와 CI는 사용자 지시에 따라 생략했다. 미검증 항목은 [수락 검증표](archive/VERIFICATION_PLAYGROUND_ACCEPTANCE_2026-12-11.ko.md)의 상태로 관리한다.

## 2026-12-12 F04 제품 한글 웹폰트 연결과 실제 글리프 검증

- 본명조·본고딕 Regular 고정 OTF에서 각각 현대 한글 11,172음절 및 원본에 있는 자모·한자·CJK 문장부호 서브셋을 생성했다. ASCII 없이 WOFF2 8개를 제공하고 OFL 이름, 원본 SHA-256·cmap·hmtx, 바이트 재현 및 배포 파일 목록을 확인했다. [폰트 원본·재생성 기록](LICENSE_AND_FONTS_R13.ko.md#2026-12-12-f04-제품-웹폰트)
- 편집기·**Preview Articles**·발행이 같은 폰트 자산과 서체 우선순위를 사용한다. Brave의 샌드박스 미리보기에서 로드한 외부 CSS가 적용되지 않아 미리보기에는 같은 규칙을 직접 적용했다. 발행 호스트는 공식 Tufte CSS와 renderer의 `styles.css` 및 상대 경로의 `fonts/`를 제공한다. E170–E172/M151–M153.
- `node playground/test-korean-fonts.mjs`를 Brave와 WebKit에서 통과했다. 세 화면의 폰트 로딩·8개 파일 요청 차단·375/1440px 레이아웃, 순수 라틴 문서의 한글 WOFF2 요청 0개를 확인했다. Brave의 렌더링 글리프에서 두 한글 계열, ET Book Roman·Bold·Italic·Old Style 및 혼합 문장의 라틴/한글 구성을 확인했다. 한글 파일 차단 후 편집기는 Apple SD Gothic Neo, 미리보기·발행은 AppleMyungjo 및 Apple SD Gothic Neo를 사용했고 ET Book은 유지됐다.
- Playground 진입점 TypeScript 검사, 기존 문서·블록·반응형 브라우저 회귀 및 renderer 패키지 `npm pack --dry-run` 검사를 통과했다. 한글 굵기·기울임은 브라우저 합성이다. 물리 모바일·다른 운영체제의 대체 글꼴 수락은 열어 두었고 사용자 지시에 따라 VoiceOver와 CI는 생략했다. 다음 점검은 F16의 WebKit 표 가로 스크롤과 F04의 실기기 수락 시 관련 E170–E172/M151–M153을 참조한다.

## 2026-12-11 F01–F22 다른 브라우저·실기기·보조기술 수락 점검

- Mac mini에서 Brave와 Playwright WebKit으로 공식 예제와 F01–F22 수락 경로를 확인했다. 실행 결과와 남은 조건은 [항목별 수락표](archive/VERIFICATION_PLAYGROUND_ACCEPTANCE_2026-12-11.ko.md)에 기록했다.
- 포인터로 연 메뉴의 Escape, 깨끗한 브라우저의 기본 문서·첫 저장, 합성 클립보드의 선택 반영 시점을 보완했다. Brave의 표 방향키 스크롤과 실제 ET Book 글리프·macOS 한글 fallback을 확인했다. E166–E169/M147–M150.
- Firefox 실행 초기화 오류, Safari WebDriver 설정, 실제 VoiceOver 낭독 및 모바일 기기 가용성의 제한을 기록했다. PLAN의 전체 수락 체크는 열린 상태다.

## 2026-12-11 F19–F22 ImageQuilt·반응형·테마·복수 글 발행 검증

- **F19 — ImageQuilt.** 삽입 창에 캡션을 추가했다. **Edit ImageQuilt**에서 기존 그림의 URL·대체 텍스트·픽셀 크기를 수정하며 그림 자체의 우클릭으로도 진입한다. 관리 자산은 URL·크기를 자산과 일치시키고 대체 텍스트를 편집한다. 일반 이미지의 0px 입력 거부, 본문 폭↔전체 폭 전환, 두 실제 이미지의 원본 픽셀 크기와 캡션 및 대체 텍스트의 HTML 보존을 확인했다. E162/M143.
- **F20 — 반응형.** 편집기 노트 본문을 좁은 화면에서도 열어 편집할 수 있고, 발행에서는 모바일과 759·760px에서 사이드노트의 Space 토글과 마진노트 터치를 확인했다. 761px부터 두 노트가 여백에 표시된다. 그림·표·목록이 섞인 문서와 긴 무공백 목록에서 폭을 실측했다. 375px에서 공식 CSS만 적용한 긴 목록의 문서 폭은 2852px이었으며, 발행 보조 CSS 적용 후 375px이었다. E163/M144.
- **F21 — 밝은/어두운 테마와 폰트.** 편집 본문·메뉴·대화상자에 시스템의 밝은/어두운 테마를 적용했다. 발행은 고정 Tufte CSS의 테마를 사용하고 한글 본명조·본고딕 후보를 발행의 serif/sans 스택에 포함한다. 실제 폰트 요청을 차단하고 두 테마의 편집기·메뉴·발행 배경, 서체 스택과 레이아웃을 검사했다. 실제 사용 글꼴의 한글 글리프 품질은 기기별 수락 대상이다. E164/M145.
- **F22 — 복수 article.** **Preview Articles**에서 현재 문서와 추가 JSON을 함께 열고 **Export Articles HTML**로 발행했다. 같은 글을 두 번 열어 article·제목·노트 ID 유일성, 글 안의 앵커 클릭과 토글 독립, article의 카운터 초기화 및 연속 노트가 다음 글에 겹치지 않는 것을 확인했다. 잘못된 추가 JSON은 진단하며 앞서 열린 미리보기와 편집 JSON을 보존한다. 단독 HTML의 기존 앵커는 유지되며 합본 HTML에서 글별로 범위가 정해진다. E165/M146.
- **실행 결과.** `node playground/test-responsive-publication.mjs`로 Mac mini Playwright WebKit에서 JSON 저장 → 새로고침·재열기 → JSON/HTML 재발행의 동일성을 확인했다. 단독·합본 발행과 375·759·760·761·1440px의 밝은/어두운 테마를 검사했다. 기존 문서 왕복·블록 조작·발행 노트·F14–F18 브라우저 회귀, Playground 진입점 TypeScript 검사, 임시 ESM 빌드의 렌더러 단위 테스트 73개가 통과했다. AGENTS.md에 따라 CI는 생략했다. 실기기·실제 스크린리더 및 타 브라우저 수락 체크는 열린 상태다. 다음 점검은 E162–E165/M143–M146을 참조한다.

## 2026-12-11 F14–F18 그림·전체 폭·표·코드·비디오 왕복 검증

- **F14 — 그림.** 동일한 이미지로 본문 폭 그림과 전체 폭 그림을 만들고 **Body Width**와 **Full Width**를 왕복했다. JSON 재열기 후 HTML에서 이미지·alt·캡션·마진노트를 확인했다. 761px에서 전체 폭 그림의 마진노트가 페이지 밖으로 밀리는 문제를 수정했다. 브라우저에서 본문 폭과 전체 폭의 차이 및 모바일 배치를 확인했다. E157/M139.
- **F15 — 전체 폭 블록.** 노트가 있는 문단 다음에 **Full-width Block**을 추가하고 전체 폭 표도 별도로 삽입했다. 발행된 블록·표 영역은 섹션 폭의 약 90%였고 데스크톱에서 전체 폭 블록이 앞 노트의 float 아래에 위치했다. F16의 열·셀 폭 지정 표도 전체 폭 배치 안에서 스크롤된다.
- **F16 — 표.** **Body Width**, **Full Width**, **Horizontal Scroll** 간 전환, 셀 텍스트 편집, **Edit Table Dimensions**의 열 너비·선택 행 높이·선택 셀 너비 입력과 열 개수 오류 거부를 확인했다. 발행 HTML에 `colgroup`·치수·`thead`·행/열 헤더를 보존한다. 편집기와 발행 모두 가로 넘침을 표 안으로 제한한다. 발행된 표 영역의 이름, 포커스 및 가로 휠 스크롤을 검증했다. Headless WebKit의 방향키 스크롤과 실제 스크린리더 표 탐색은 수락 대기다. E158/E161/M140.
- **F17 — 코드.** **Inline Code**와 **Code Block**을 적용하고 **Edit Code Language**와 **Full Width**를 사용했다. 발행의 `pre > code`에서 줄바꿈·탭·선행 공백을 그대로 보존했고 긴 줄은 코드 안에서 스크롤됐다. 저장된 언어와 강조 토큰은 JSON 재열기와 발행에 보존된다. 사용자 입력의 새 강조 토큰 자동 생성은 이 동작에 포함되지 않는다. E159/M141.
- **F18 — 비디오.** **Video Embed**로 YouTube와 Vimeo를 삽입하고 **Edit Video Embed**에서 제목·래퍼·비율·폭을 수정했다. 공식 `figure` 16:9와 전체 폭 `div` 4:3을 편집기와 발행에서 실측했다. 위장 호스트 거부, 저장된 URL·제목, 재열린 비디오의 우클릭 속성 창을 확인했다. 공급자 응답은 테스트에서 대체했으며 실제 스트리밍 재생은 수락 대기다. E160/M142.
- **실행 결과.** `node playground/test-layout-roundtrip.mjs`로 Mac mini Playwright WebKit에서 편집 → JSON 저장 → 새로고침·재열기 → 저장/HTML 재발행을 실행했다. 최초 발행과 재발행의 HTML 및 양쪽 JSON이 일치했다. 375·759·760·761·1440px에서 편집기와 발행 페이지에 문서 전체의 가로 넘침이 없음을 확인했다.
- 기존 문서 왕복·블록 조작·발행 노트 브라우저 회귀, Playground 진입점 TypeScript 검사 및 임시 ESM 빌드의 렌더러 단위 테스트 72개가 통과했다. AGENTS.md에 따라 CI는 생략했다. 실기기, 실제 보조기술과 공급자 재생 수락을 위해 전체 기능 체크박스를 유지한다. 다음 점검에서 E157–E161과 M139–M142를 참조한다.

## 2026-12-11 F08–F13 인용문·노트·그림 편집과 발행

- **F08** — 인용문 텍스트의 캐럿에 직접 사이드노트와 마진노트를 삽입한다. 툴바·우클릭·Lexical 명령은 같은 삽입 가능 여부를 확인한다. 브라우저 왕복에서 인용문 안의 노트 순서, 고유 ID의 label/input/span 연결과 마지막 출처 블록을 확인했다.
- **F09** — 제사에서 인용문 추가·출처 입력·순서 변경을 편집기에서 실행했다. 저장·재열기·발행 후 WebKit 접근성 트리에서 첫 인용문, 해당 출처, 다음 인용문의 순서를 확인했다. 실제 스크린리더 낭독은 수락 대기다.
- **F10** — 서로 다른 발행 prefix의 두 글에 각 10개의 긴 사이드노트를 배치했다. article별 카운터 초기화, 노트 ID 유일성, 개별 토글 연결, 데스크톱 노트 간 겹침과 가로 overflow 부재를 확인했다. 발행 CSS에 노트 안의 긴 무공백 텍스트 줄바꿈을 적용했다.
- **F11** — 발행 DOM에서 759·760px의 마진노트를 포커스된 체크박스의 Space 및 WebKit 터치 에뮬레이션으로 각각 열고 닫았다. 키보드 포커스 표시, 다른 글의 노트 상태 격리, 761px의 기본 여백 표시와 노트의 강조·링크·코드를 확인했다. 물리 모바일·운영체제 키보드 탐색은 별도 검증 대상이다.
- **F12** — 이미지 크기와 검증된 카탈로그 이미지 URL·alt를 발행한다. 실제 Playground의 합성 클립보드 이벤트로 이미지가 든 노트를 복사·붙여넣은 뒤 새 ID를 확인했고, 메뉴 이동 후 같은 ID와 이미지·크기가 유지됐다. 저장·재열기와 HTML width/height도 확인했다. 실제 OS 클립보드는 별도 검증 대상이다.
- **F13** — **Edit Figure Image**에서 기존 일반 그림의 URL·alt를 수정한다. 관리 자산에 연결된 그림의 URL은 기존 자산 계약을 따르고, alt는 편집할 수 있다. 기존 캡션·마진노트를 보존하면서 변경된 그림 URL·alt를 저장·재열기·발행으로 확인했다.
- 검증 명령: `node playground/test-document-roundtrip.mjs`, `node playground/test-published-notes.mjs`, `node playground/test-block-operations.mjs`, Playground 진입점 범위 `tsc --noEmit`. 전체 F 항목의 보조기술·실기기 수락 체크박스는 유지한다. CI 미실행.

## 2026-12-11 F02 문서 제목 인라인 코드·앵커와 메뉴 글자 크기

- 문서 제목과 부제목에서 선택한 글자를 **Document Elements → Inline Code**로 서식 지정할 수 있다. `title`과 `subtitle` 문자열 및 기존 JSON은 그대로 읽을 수 있다. 새 선택적 `titleCode`·`subtitleCode`는 UTF-16 구간을 보존한다. 렌더러는 해당 구간을 이스케이프된 `<code>`로 발행한다. [문서 계약](DOCUMENT_SCHEMA_V1.ko.md#정본과-운영-메타데이터).
- **Editing → Edit Heading Anchor**에서 문서 제목 및 h2·h3의 앵커를 추가·수정·삭제한다. 편집 시 다른 제목의 앵커나 잘못된 ID를 거부하고, 발행 시 생성된 article·노트 ID와의 충돌도 검출한다.
- 상단 메뉴와 블록 옆 `+`에서 **Document Title**, **Subtitle**, **Section Heading (H2)**, **Subheading (H3)**는 편집 화면의 실제 글자 크기 규칙을 공유한다. **Section**은 구획 삽입이므로 기본 메뉴 크기로 표시한다.
- **통과:** Mac mini Playwright WebKit에서 `node playground/test-document-roundtrip.mjs`로 제목·부제목의 코드, h1/h2 앵커 변경 및 h3 앵커 제거, 잘못된 ID와 중복 ID 거부, 잘못된 코드 구간 거부 후 문서 보존을 검사했다. 새로고침 후 열린 JSON의 구조와 발행 HTML이 동일했으며, 발행 HTML의 `<h1><code>`, 부제목의 `<code>`와 h2 앵커를 확인했다. 상단에서 제목 4종의 계산된 크기를, `node playground/test-block-operations.mjs`에서 `+`의 h3 미리보기와 삽입 결과의 크기를 비교했다. Playground 진입점 TypeScript 검사 통과. 다른 브라우저·보조기술 수락과 CI는 이번 실행 범위에서 제외했다.

## 2026-12-11 공식 Tufte 예제와 F01–F22 메뉴 대조 및 서체 반영

- 고정 upstream 예제와 F01–F22를 문서 요소·편집 조작·CSS 동작별로 대조했다. [Playground 기능 대조표](../playground/README.ko.md#공식-예제와-f01f22-메뉴-대조)에 지원 범위와 남은 항목을 기록했다.
- 기존 명령을 바탕으로 목록 항목·용어/정의, 들여쓰기·내어쓰기·재정렬, 인용 출처 URL·섹션 문헌·제사 안 인용문, 노트 이미지 삽입·편집, 그림 여백 주석, 노트 삭제, 기존 표의 폭·스크롤 전환을 영문 메뉴에 연결했다. 영상 삽입 창의 figure/div 래퍼와 화면비는 기존 저장 계약과 발행 렌더러를 사용한다.
- 메뉴와 본문이 ET Book/Source Han 서체 스택, 본문 크기와 줄 높이를 공유하도록 CSS 변수를 사용한다. 그룹 제목에는 노트 글자 크기를 사용하고 글자 및 Tufte 서식 항목에 해당 스타일을 표시한다.
- **통과:** Playwright WebKit의 `node playground/test-block-operations.mjs`에서 메뉴와 본문에 적용된 font-family/font-size 및 Old-style Numerals 서체를 확인했다. `node playground/test-document-roundtrip.mjs`에서 노트 이미지 삽입·alt 편집, 그림의 여백 주석, 목록·정의 항목, 인용 출처 URL, 표 배치 변경, 영상 div/4:3을 영문 메뉴로 조작하고 JSON 저장·재열기와 HTML 발행을 확인했다. Playground 진입점 TypeScript 검사 통과. CI 미실행.

## 2026-12-11 Document Elements 목록과 메뉴 대조

- 문서 제목이나 본문 밖에 커서가 있으면 **Document Elements**에서 본문용 그룹이 사라지던 동작을 변경했다. 구조·목록·인용·주석·그림·표·동영상·링크와 코드 항목을 노출하고 해당 위치에서 쓸 수 없는 버튼을 비활성화한다.
- 상단 메뉴에 **Quote Attribution**, **Figure Caption**, **Table with Headers**를 연결했다. 인용 출처는 기존 명령으로 삽입하며, 그림 캡션은 기존 캡션에 커서를 두거나 새 캡션을 추가한다. 표 입력 창은 헤더 행·열을 따로 선택한다.
- **통과:** WebKit의 `node playground/test-block-operations.mjs`에서 제목을 선택했을 때 본문용 항목이 표시되고 비활성화되는 것을 확인했다. `node playground/test-document-roundtrip.mjs`에서 세 항목을 직접 사용해 저장·재열기 후 인용 출처, 그림 캡션, 표 헤더가 발행 HTML에 보존되는 것을 확인했다. Playground 진입점 TypeScript 검사 통과.

## 2026-12-11 Playground 영문 메뉴 재구성

- Tufte 툴바에 **Document Elements**, **Formatting & Layout**, **Editing**을 각각 구성했다. 요소 삽입, 서식·폭 변경, 변환·이력 조작을 각 그룹의 독립 항목으로 정의했다. `+`는 현재 부모가 허용하는 문서 요소를 같은 분류로 표시하고, 우클릭 메뉴는 클릭한 요소에 적용 가능한 세 그룹만 연다. [현재 메뉴 구성](../playground/README.ko.md#tufte-편집-메뉴).
- 제목, 인용, 주석, 표, 그림, 코드 및 임베드의 기존 편집 명령을 재사용한다. 이미지·ImageQuilt·표·비디오의 입력 창과 문서 저장·열기·발행 버튼을 영어로 표시한다. 표의 배치는 삽입 창에서, 그림과 코드 블록의 폭은 **Formatting & Layout**에서도 선택한다.
- **통과:** Playwright WebKit에서 세 상단 메뉴와 `+` 분류, 문단 산세리프와 Undo, 문맥 메뉴의 키보드 탐색 및 기존 블록 조작을 확인했다. 영문 메뉴로 ImageQuilt·스크롤 표를 삽입하고 코드 폭을 변경한 뒤 정본 JSON 및 HTML 발행 왕복을 확인했다. `node playground/test-block-operations.mjs`, `node playground/test-document-roundtrip.mjs`, Playground 진입점 TypeScript 검사 통과. CI 미실행.

## 2026-12-11 Playground Tufte 메뉴 및 블록 조작 회귀

- 기준: `playground-editor`의 `0e37d12` + 로컬 변경. 고정 Tufte 예제와 F01–F22를 기준으로 상단 서식·삽입, 왼쪽 `+`, 문맥 메뉴와 표 셀 메뉴를 정리했다. Tufte 모드의 메뉴에서 임의 글꼴·크기·색상, 체크리스트·페이지 조판, GIF·Excalidraw·투표·수식·스티키 노트·외부 서비스 일반 임베드, 병합·색상·고정 등 미지원 표 기능을 제외했다. [노출 목록](../playground/README.ko.md#tufte-편집-메뉴).
- 수정: 검색 결과가 0개여도 `+` 메뉴에서 Escape로 편집기에 복귀한다. 드래그 삽입선과 실제 배치는 같은 뷰포트 좌표에서 대상 블록의 위·아래 절반을 기준으로 판단한다. 같은 부모 안의 실제 이동만 한 단계 이력으로 기록한다. E154/M136 참조.
- **통과:** Mac mini `127.0.0.1:5173`의 Playwright WebKit(1440×900). `node playground/test-block-operations.mjs`에서 `+`로 대상 바로 아래 h3 삽입 및 커서 이동, 우클릭한 문단에 사이드노트 삽입, 키보드 메뉴 탐색 후 우클릭한 섹션 다음에 섹션 추가, 각 구조의 Undo/Redo 및 취소 후 포커스를 확인했다. 실제 드래그의 위·아래 배치, 섹션 간 드롭 거부와 이력 보존, 표 메뉴의 지원·미지원 항목도 검사했다.
- 기존 `node playground/test-document-roundtrip.mjs`와 Playground 진입점 범위의 TypeScript 검사 통과. 다른 브라우저·물리 터치·한국어 IME·스크린리더 수락은 별도로 남으며 CI는 실행하지 않았다.

## 2026-12-11 Playground 편집 → JSON 저장 → 재열기 → HTML 발행

- 기준: `playground-editor`의 `0e37d12` + 로컬 변경. Playground에 **JSON 저장**, **JSON 열기**, **HTML 발행**을 연결했다. 제목·부제목과 제목 앵커는 문서 메타데이터에 저장하며, 본문은 공유 스키마로 검증한 정본 JSON을 순수 `renderArticle`에 전달한다. JSON을 열 때 파싱 전후의 문서를 비교한 다음 편집 상태를 교체한다.
- 처음에는 예제의 해시태그·자동 링크 변환이 JSON 검증을 막았고, 새 스크롤 표의 자동 열 너비 설정이 HTML 발행을 막았다. Tufte 모드의 자동 변환과 기본 너비 부여를 수정했다. E153/M135 참조.
- **통과:** Mac mini의 `127.0.0.1:5173`에서 Playwright WebKit(1440×900)으로 `node playground/test-document-roundtrip.mjs` 실행. 제목·부제목 변경, epigraph·사이드노트·캡션 있는 그림·스크롤 표·코드·YouTube 공유 링크를 실제 툴바로 편집했다. JSON 다운로드 → 페이지 새로고침 → 파일 열기 → 재저장 결과가 구조적으로 같았고, 발행 HTML은 바이트 단위로 같았다. HTML의 제목 앵커, 인용 출처, 노트 토글과 ID, 그림 캡션, 표 2행, 코드 텍스트, iframe URL을 확인했다.
- **거부 경로 통과:** 미지원 노드를 넣은 JSON은 현재 문서를 바꾸지 않고 거부했다. 사용자가 지정한 표 열 너비는 JSON 왕복에서 보존됐고, HTML 발행은 해당 속성 경로를 진단했다.
- **타입 검사:** Playground 진입점과 그 의존 범위의 `tsc --noEmit`은 Node 타입을 포함해 통과했다. 고정 upstream 전체의 `tsc --noEmit`은 런처가 설치 범위에서 제외한 `lexical-fast-check`·`lexical-mdast`의 의존성 누락으로 실패했다. 전체 공통 패키지·CI·다른 브라우저·실기기 접근성은 이 실행 범위에 포함하지 않았다. YouTube는 iframe 출력 및 URL을 검사했고 네트워크 재생은 모의 처리했다.

## 2026-11-16 P3.1.e 누적 테스트/fixture 계약·legacy refresh 일정 보완 (실행 대기)

- `test:browser`/편집기 관련 스크립트의 파일 참조를 GitHub 트리와 대조해 누락·스크립트 내 중복이 없음을 정적 확인했다. 실제 빌드/브라우저 실행은 하지 않았다.
- `legacy-host-asset-guard-browser.mjs`의 오래된 stale 오류 문구를 공통 자산 선택기 UI에 맞게 정정했다. 동시 모달 취소·언마운트는 React 상태 변경 완료까지 기다리도록 수정하고, 복원 URL 갱신의 상태 알림 확인을 추가했다.
- `HostAssetRefresh` legacy 호환 모드에서 실패 재시도 `nextAt`과 원래 만료 예약 `expiryAt`을 분리했다. 자동 재시도 성공은 기존 만료 확인 예약을 남기고, 수동 갱신은 새 만료로 갱신한다. 원래 `host-asset-provider-browser.mjs` 회귀 기대를 보존하기 위한 수정이다.
- `scripts/check-editor-regression-contracts.mjs` 및 `check:editor-regression-contracts`를 추가해 테스트 경로/fixture ID/버튼·다이얼로그 이름/오류 문구/legacy 일정 검사 코드를 연결했다.
- **컴파일·검사·Playwright·CI 미실행**. 변경 성공 여부는 다음 일괄 테스트에서 판정. [기록](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-16 P3.1.e 공통 문서 명령 플러그인 및 예제 역의존 차단 (검증 대기)

- 발견: 제어형 `TufteEditor`가 `BlockContextMenu`의 섹션/목록/정의목록/인용문/그림/inline 명령 등록을 빠뜨리고, 독립 예제만 7개 효과(effect)로 등록하고 있었다.
- 수정: 31개 변경 명령의 readonly 우회 거부를 포함한 `TufteDocumentCommandsPlugin`을 `TufteEditingSurface`에 1회 마운트하고, 독립 예제의 중복 등록을 삭제했다. 키보드 목록 명령은 editable일 때만 등록한다.
- 제어형 예제에 구조 명령 호스트 버튼과 `controlled-document-commands-browser.mjs` 회귀를 작성했다. 예제 역의존 및 호스트 스토리지 직접 접근 금지 등 정적 경계 검사, tarball JS/TS API 확인을 추가했다.
- **빌드/타입 검사/Playwright/CI는 실행 보류**. P3.1.e 전체 수락은 미완료. [상세](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-13 P3.1.e R7 IME 이벤트·모달 포커스 경계 (검증 대기)

- `isImeKeyboardEvent`를 만들어 IME `isComposing`/229/`Process`를 함께 식별한다. 노트 이동·경계 삭제·Enter, 호스트 자산 선택/연결, 이미지 속성 편집, 선택 서식 단축키에 조합 보호 조건을 추가했다.
- 이미지 선택 창의 입력 조합 중 `Escape`·`Tab` 처리 금지, 조합 시작 시 pending 연결 중단, 다른 인스턴스 모달의 포커스 유지, 단독 닫기 후 스크롤 없는 트리거 포커스 복귀를 보강했다.
- 새 브라우저 합성 IME 회귀와 순수 정책 테스트, 기존 모바일 터치 취소 후 포커스 검사를 작성했다. `test:ime-focus`/기존 브라우저 게이트에 등록했다. **실행/빌드/CI 보류**, 실기기 한국어 IME/보조기술은 미수락. [세부](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-13 P3.1.e R7 반복 마운트와 모바일 touch 회귀 (검증 대기)

- 외부 자산 `resolve()` 대기 중 Alpha 편집기 10회 언마운트/재마운트 + 늦은 응답 폐기, 두 편집기 정본 격리, picker/refresh 중복 등록 부재, 최종 1회 정상 저장에 대한 브라우저 회귀를 작성했다.
- Chromium 390px 모바일 touch 모드에서 자산 picker 열기·검색·라디오 선택·revision/alt·연결·취소, 모달 범위, 터치 영역 44px, touch pointer, 터치 커서 선택 후 브라우저 `insertText` 입력을 추가했다(실제 OS 키보드/IME 아님). 공통 CSS에 coarse pointer 접근성 크기 규칙 반영.
- `test:editor-stress`, `test:mobile-editor`와 일괄 브라우저 게이트 연결. **빌드·타입 검사·Playwright/CI 전부 미실행.** 실제 iOS Safari, OS IME/클립보드/스크린리더 등은 수락 대기. [세부 기록](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-12 P3.1.e R7 복수 편집기와 비동기 요청 격리 회귀 보강 (미실행)

- 호스트 통합 예제에 Beta readonly 및 마운트 전환 테스트 조작면을 추가했다. Alpha/Beta 외부 자산 모달 동시 오픈·서로 다른 pending resolve, Alpha 취소/언마운트 후 Beta 성공, Beta readonly 중 늦은 응답 거부, Tab 포커스 순환·Escape/복귀를 검증하는 새 브라우저 테스트 코드를 작성했다.
- 공통 `HostAssetPicker`는 다른 편집기의 모달이 열려 있으면 닫는 창의 트리거로 포커스를 빼앗지 않도록 수정했다. 동시 모달 포커스 유지 회귀도 추가했다.
- `pnpm test:editor-lifecycle` 추가, `test:host-assets-controlled`·`test:browser`에 회귀 등록. **빌드·Playwright·CI 실행 보류**. R7 OS IME·실제 클립보드·screen reader·모바일 터치·타 브라우저는 별도 수락 필요. [세부 매트릭스](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-12 P3.1.e 로컬·호스트 이미지 선택 창 분리 (실행 검증 대기)

- 독립 예제의 기존 혼합 창에서 호스트 이미지 검색·revision·연결 UI 및 독자 상태/effect를 삭제했다. 로컬 자산 창은 유지하며 외부 자산은 공통 `HostAssetPicker`가 처리한다.
- `preferExistingTarget`으로 독립 예제의 단일 이미지 자동 교체 동작만 보존하고, 일반 제어형 `TufteEditor` 기본값은 유지한다. 공통 `HostAssetRefresh`는 계속 한 번만 마운트한다.
- 호스트 브라우저 회귀 3개를 새 UI 선택자로 변경, 로컬/호스트 검색 격리 및 정본 자산 참조를 검증하는 신규 `asset-picker-boundaries-browser.mjs` 작성. `test:asset-pickers` 스크립트와 `test:browser`를 업데이트했다. **빌드/테스트/CI 미실행**. [상세](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-12 P3.1.e 외부 이미지 URL 갱신 단일 컨트롤러 이관 (검증 보류)

- 독립 예제의 자체 URL 갱신 타이머·재시도·복원·visibility 처리 로직을 제거하고 HostAssetRefresh를 하나만 마운트했다. legacyTiming, onStatus, 버튼 이름·수동 갱신 우선권을 선택적 호환 설정으로 유지하며 일반 TufteEditor의 기본 동작은 변경하지 않는다.
- REFRESH_TUFTE_HOST_ASSETS_COMMAND로 문서 복원 후 갱신을 명시적으로 요청한다. 수동 클릭당 resolve 1회, 단일 버튼, 빠른 resume 무중복, 호스트 자산 참조·복원 검사를 작성했다.
- 기존 host 브라우저 스위트와 JS/TS 소비자 게이트에 변경을 연결했다. **전체 빌드·타입 검사·테스트는 실행하지 않았다.** 혼합 자산 선택 다이얼로그 최종 분리는 남았다. [상세](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-12 P3.1.e 외부 이미지 자산 연결 및 검색 공통화 (실행 검증 대기)

- `connectHostImage()`에 고정/최신 버전, 기존 이미지 교체/노트 추가, 현재 노트·이미지 ID와 전체 속성 재검증, 취소/이전 요청 차단을 일원화했다. `HostAssetPicker`와 예제의 직접 resolve/mutation 로직은 이 함수를 호출한다.
- `searchHostImages()`·`listHostImageRevisions()`·`HOST_IMAGE_MEDIA_TYPES`로 공통 검색·revision 필터를 공유한다. headless 7개 회귀, tarball JS/TS 소비 검사, `test:host-asset-connection` 및 기존 host bridge 묶음을 작성/확대했다.
- 기존 독립 예제의 혼합 다이얼로그와 별도 URL 갱신 컨트롤러는 아직 유지된다. 두 갱신기를 중복 마운트하지 않았다. **현재 빌드·테스트·Playwright 실행 미완료**. [상세](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-12 P3.1.e 독립 예제 외부 자산 공통 정책 적용 (실행 검증 대기)

- 예제의 외부 이미지 연결/수동 URL 갱신 시 응답 검증을 `isUsableResolvedImage()`로 통일하고, 갱신 예약·재시도를 `nextImageRefreshAt()`/`imageRefreshRetryDelay()`로 공유한다. 비동기 이미지 연결은 열었을 때의 노트·이미지/속성·요청 revision을 다시 검사하고 취소/언마운트 generation guard를 적용한다.
- 기존 자산 선택 UI·스토리지·구형 refresh 동작은 유지했다. 새 `legacy-host-asset-guard-browser.mjs` 및 공통 정책 누락 revision 테스트, targeted `test:host-asset-bridge`와 packed JS 검사 작성. **빌드·테스트 미실행**. [상세](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-12 P3.1.e 문서 내부 자산 연결 명령 공통화 (실행 검증 대기)

- `registerDocumentAssetCommands`와 `CONNECT_TUFTE_DOCUMENT_ASSET_COMMAND`를 구현했다. `TufteDocumentAssetCommandsPlugin`으로 제어형 `TufteEditor.value.assets`와 단독 예제의 로컬 목록을 연결했다.
- 기존 로컬 자산 선택·연결 버튼은 공통 명령을 호출하며, 오래된 대상 노트·이미지 스냅샷을 거부한다. 외부 `AssetProvider` 검색·revision·URL 갱신 경로는 이번에 변경하지 않았다.
- 신규 headless 7개 테스트, `pnpm test:document-assets`, 패키지 공개 API 소비 검사 작성. **컴파일·전체 테스트·Playwright 미실행**. [상세](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-12 노트 이미지 속성 편집 공통화 (실행 검증 대기)

- `TufteNoteImageEditorPlugin`·`OPEN_TUFTE_NOTE_IMAGE_EDITOR_COMMAND` 추가, 예제의 직접 핸들러 제거. 기존 UI/접근성/Undo·Redo, 자산 정체성·read-only·호스트 저장 책임을 유지했다.
- 브라우저 회귀 `reusable-note-image-editor-browser.mjs`를 작성하고 기존 이미지 chooser/dimensions 테스트와 묶어 실행 스크립트에 연결했다. **실제 실행하지 않았다.** [상세](EDITOR_REACT_EXTRACTION.ko.md).

## 2026-11-12 노트 구조 명령 누적 자동 검증 완료 범위

- `d3eae84` 기준 제품/테스트 수정 없이 frozen/static/build/typecheck·unit641(신규 구조12 포함)·package6·갱신정책·Python16/실제HTTP·revision모델12그룹 통과. browser 최초45/46 → 동일 소스 단독 재실행 후 최종46/46, 공식6폭 pixel 마스크 밖 차이0.
- 실제 호스트 툴바의 insert/split/merge/move·ID/rich payload·Undo/Redo·형제 JSON 보존, readonly 단일 거부 안내 및 remount 단일 명령 등록을 확인했다. [최신 보고서](archive/VERIFICATION_DEFERRED_2026-11-12.ko.md), [소스/환경/로그 증거](verification/deferred-20261112.json).
- E139–E150/M127–M132를 재점검했고 E151/M133의 정의목록 클릭 timeout은 원인 미확정으로 남기고 동일 소스 재실행 통과를 구분했다. 실제 OS/운영·장시간 수명 및 R2–R7/P3.1.e 전체 수락은 남긴다. CI 미실행. 아래 검증 대기 절은 당시 이력이다.

## 2026-11-12 P3.1.e 노트 구조 명령 공통화 (검증 대기)

- 기존 예제의 insert/split/merge/move 함수와 버튼 종속을 제거하고, `packages/lexical/src/noteStructureCommands.ts`에 호스트 중립 명령 네 개 및 등록/해제 함수를 추가했다. `TufteNoteInteractionPlugin`에서 모든 편집기 인스턴스에 연결하고 외부 노트 편집기 명령으로 export했다.
- ID 고유성·잘못된 부모/중첩/조합/readonly 거부, 구조 변경의 History push, 기존 노트 저수준 대수·rich payload 보존을 적용했다. `TufteEditor.editorRef`를 선택적으로 제공해 호스트 툴바가 명령을 dispatch하도록 했다.
- headless 12개 시나리오와 두 제어형 편집기의 실제 구조 명령·undo/redo·격리/readonly/remount 브라우저 테스트를 작성했다. 패키지 공개 JS/TS 소비 검사 확대 및 `pnpm test:note-structures`/전체 브라우저에 등록.
- **실제 컴파일·테스트 실행 미실행**. [P3.1.e 이관 현황](EDITOR_REACT_EXTRACTION.ko.md)과 [계획](PLAN.ko.md)에 다음 Work 검증 순서를 기록했다. 11월 11일 45/45 결과는 이번 코드에 소급하지 않는다. CI 지시대로 생략.

## 2026-11-11 공통 노트 상호작용·클립보드 누적 실행

- `d4d724f` + 테스트 fixture 수정으로 frozen/static/build/typecheck·unit629·package6·갱신정책·Python16/실제HTTP·revision모델12그룹 통과. browser 최초42/45 → 실패3개 수정 후 최종45/45. 공식6폭 pixel 마스크 밖 차이0.
- E148/M131의 예제 버튼·공통 공개 명령 경로를 실제 수락했다. 두 controlled 편집기의 탐색·알림 횟수·readonly/remount, CRLF/LF paste·rich payload/ID 보존, copy 새ID·cut 이동ID·중첩 거절/JSON 불변성 통과.
- E149–E150/M132: 실제 노트/본문 caret을 명시하고 Linux 폰트 검사 process의 DejaVu 참조 환경을 고정했다. 제품 코드·기준값·허용 오차 변경 없음. [최신 보고서](archive/VERIFICATION_DEFERRED_2026-11-11.ko.md), [소스/로그·최초/최종 증거](verification/deferred-20261111.json). 실제 OS/운영·장시간 수락과 전체 게이트는 유지. CI 미실행.

## 2026-11-11 노트 플러그인 이관 후 E148 수정·정적 재점검

- 예제의 잔여 `enterNote()/leaveNote()` 호출을 발견하고 플러그인의 공개 `ENTER_TUFTE_NOTE_COMMAND`/`LEAVE_TUFTE_NOTE_COMMAND`로 일원화했다. 키보드/버튼 두 경로를 공유하며 등록 해제도 같은 effect에서 처리한다.
- 기존 `tests/note-browser.mjs`의 버튼 클릭 회귀 및 패키지 소비자 공개 명령 검사 추가. [정적 검토 25/25·실행 제한](archive/VERIFICATION_NOTE_INTERACTIONS_2026-11-11.ko.md). 오류 E148·대책 M131 기록.
- 실제 frozen/build/type/browser 미실행. 11월 3일 42/42 결과를 신규 이관으로 소급 적용하지 않는다. CI 미실행.

## 2026-11-11 P3.1.e 노트 인터랙션·아이콘 버튼 공통화

- `TufteNoteInteractionPlugin`으로 기존 노트 진입/복귀·이미지 선택·클립보드/CUT 재식별·붙여넣기 거부·IME·키보드 가장자리 명령을 이동하고, `TufteEditingSurface`에 설치했다. 제어형 `TufteEditor`에도 `onNotice` 인터페이스 제공.
- `ToolbarButton`에 기존 12개 예제 버튼의 aria-label/title 및 포커스 보존 `onMouseDown` 연결. 예제의 중복 명령 effect·버튼 정의 제거.
- 두 편집기 독립 노트 키보드 회귀와 tarball 공개 API 검사를 작성. GitHub 원본 블록 동일성·연결 **정적 검사 19/19**. 빌드·타입·실제 Chromium/전체 suite는 **미실행**. 이전 42/42 통과 증거는 신규 소스로 소급하지 않는다.
- 후속: frozen/build/타입/패키지/브라우저 검사 → 명령·삽입 UI의 host-neutral API 추가 이관; CI 지시대로 생략.

## 2026-11-03 공통 호스트 자산 선택·자동 URL 갱신 누적 검증

- `558bdcd`에 예제 Window 타입 선언과 신규 브라우저 fixture 2개를 수정해 frozen/static/build/typecheck·unit629·package6·갱신정책·Python16/실제HTTP·revision모델12그룹 통과. browser 첫40/42 → 최종42/42, 공식6폭 pixel 마스크 밖 차이0.
- E145–E147/M130: 예제 타입 TS2352, 노트 좌표 클릭의 실제 selection 오류, 정지한 가상 시계의 즉시 callback 대기를 수정했다. 제품 갱신/선택기 구현과 실패 차단·JSON·Undo·시간 경계 단언은 유지했다.
- [최신 보고서](archive/VERIFICATION_HOST_ASSETS_2026-11-03.ko.md), [실패/최종 결과·소스/로그 증거](verification/host-assets-deferred-20261103.json). 실제 DAM/수동 접근성/다른 브라우저·장시간 수명 수락과 R4–R7/P3.1.e 전체 게이트는 유지한다. CI 미실행.

## 2026-11-03 밀린 테스트 전수 실행 — controlled editor 포함

- e39b8a1 기준, 제품/테스트 수정 없이 frozen/static/build/typecheck·unit629·package6·Python16/HTTP·revision모델12그룹 통과. browser40/40통과, 공식6폭 pixel mask 밖 차이0.
- 새 controlled editor의 두 인스턴스·onChange/echo·metadata와 Undo·invalid input/onError·외부 교체·readonly·unmount/remount를 실제 브라우저에서 확인했다. [전체 보고서](archive/VERIFICATION_DEFERRED_2026-11-03.ko.md), [기계 판독 증거](verification/deferred-20261103.json).
- E139–E144/M128–M129의 재발 여부와 환경/독립 DOM/저장 경계를 재점검했고 신규 오류 없음. CI 및 실제 OS IME/스크린리더·타 브라우저/운영 서비스는 미실행. 자동화 범위를 P3.1.e 전체 수락으로 확대하지 않는다.

## 2026-11-01 밀린 자동 테스트 전수 실행

- e0efb2c 이후 수정 포함 [전체 보고서](archive/VERIFICATION_DEFERRED_2026-11-01.ko.md), [기계 판독 증거](verification/deferred-20261101.json).
- frozen/static/build/typecheck·unit629·package5·Python16/HTTP·revision모델12그룹 통과. 최종 코드의 browser39/39통과, 공식6폭 pixel mask 밖 차이0. 실제 OS IME/스크린리더/서비스·타 브라우저 미검증, CI 미실행.
- E142–E144/M129: 수동 갱신 버튼 supersession 경로, revision 저장 확인/독립 이미지 비교, 이미지 클릭→NodeSelection→실제 Backspace 삭제와 늦은 resolve 검사를 수정했다. 기존 generation guard/문서 JSON/HTML/페이지 오류 검사는 유지했다.

## 2026-10-31 자산 기능 추가 후 밀린 자동 테스트 전수 실행

- f8ed41b의 누적 자산/외부provider 기능 포함 실행. [전체 보고서](archive/VERIFICATION_ASSETS_DEFERRED_2026-10-31.ko.md), [기계 판독 증거](verification/assets-deferred-20261031.json).
- frozen/static/build/typecheck·unit629·package5·Python16/실제HTTP·revision모델12그룹 통과. browser39개 모두 실행, selector 수정 재실행 포함 최종39/39통과. 이전 자산 등록 UI 실패도 해결. 공식6폭 pixel mask 밖 차이0.
- E139–E141/M128: lockfile/상태 TDZ, host-only envelope 저장/관리 JSON 출력, chooser 로딩 잔류와 timer/선택 재시도 fixture를 수정했다. 기존 저장/본문/HTML/키보드 회귀 유지. 실제 서비스/OS IME/스크린리더·타 브라우저는 미검증, CI 미실행.

## 2026-10-31 미뤄둔 자동 테스트 전수 실행

- 원격79d7553의 누적 테스트와 ol value1 reset 수정을 별도 검증 브랜치에 결합했다. [전체 보고서](archive/VERIFICATION_FULL_DEFERRED_2026-10-31.ko.md), [파일별 결과/로그 해시](verification/full-deferred-20261031.json).
- frozen/static/build/typecheck·unit629·package5·Python16/실제HTTP·revision모델12그룹 통과. browser38개 모두 실행, 최종37통과/자산UI미구현1실패. 공식6폭 pixel mask 밖 차이0. all-nodes locator timeout은 독립 성공과 분리 기록했다.
- E137/E138/M127의 fixture/의존성/이력·note 삽입 commit·ul 파생값 정책을 수정했다. 실제 OS IME/스크린리더/타 브라우저는 미검증, CI 미실행. 상위 기능 게이트를 전수 통과로 닫지 않는다.

## 2026-10-31 P2.2.d.1 capability 대조 시작·root 손실 차단

- [F01–F09 첫18타입 매트릭스](CAPABILITY_F01_F09_P22D.ko.md) 작성. schema/editor/renderer와 공통 필드를 분리했다. 모든 타입/필드 조합 실행 완료는 아니다.
- E135/M125: root 방향/정렬의 schema-valid 값이 발행에서 사라짐을 새4개 실패로 재현했다. nondefault는 위치 포함 진단·html:null, 기본값 성공과 editor canonical 저장 보존 회귀 포함6개 추가.
- frozen 의존 환경의 pnpm check594개(Lexical401/render57, 실패/skip0)·build/typecheck/static 및 package5개 통과. browser/full pixel/Python/CI는 미실행. [소스/로그 증거](verification/root-capability-20261031.json).
- 시작/종료에 E128/M118·E133/M123·E134/M124를 점검했다. P2.2.d.1은 미완료이며 다음은 목록 start/value와 나머지 타입/속성 정책 대조다.

## 2026-10-31 C2.c Tab·DOM 읽기 순서 자동화

- 실제 Tab/Shift+Tab으로 인용 버튼17개 정/역순 도달·종료와 편집된 발행 HTML의 blockquote 본문→footer→cite 순서 검사. 기존 명령/이력/텍스트/DOM재열기 검사를 포함한 browser1440/375px 통과.
- [자동화/수동 잔여 범위](archive/VERIFICATION_QUOTATION_ACCESS_2026-10-31.ko.md), [증거](verification/quotation-tab-order-20261031.json). 제품 코드·schema·golden 변경 없음. unit/build/typecheck/package/full browser/pixel/Python/CI 미실행.
- E133/M123·E134/M124를 시작/종료 재점검했고 새 오류 없음. 실제 스크린리더/OS IME는 P6.2/P6.6에 남아 C2.c 및 상위 인용 게이트 미완료. 다음 독립 코드 작업은 P2.2.d.1 capability 대조다.

## 2026-10-31 C2 생성 이력·키보드 실행/포커스 보강

- 생성/추가6종의 한 Undo/Redo·인접 section 보존 회귀6개 추가. 실제1440/375px에서 Enter/Space 버튼 실행 후 editor activeElement 복귀 및 본문·문헌·section-footer 텍스트 입력 검사.
- 전체 unit588(Lexical400)·생성37+편집63=집중100개·UI두 폭 통과. 제품 코드 변경 없음. [수락 범위/잔여](QUOTATION_COMMANDS_P22C.ko.md), [실행 증거](verification/quotation-keyboard-20261031.json). build/typecheck/package/full browser/pixel/Python/CI는 재실행하지 않았다.
- E133/M123·E134/M124를 시작/종료에 재점검했고 새 오류 없음. C2.a/b를 자동화 범위에서 체크, C2.c와 상위 P2.2.c는 유지. 다음은 실제 Tab 탐색·의미 읽기 순서와 P6 수동 검증 연결이다.

## 2026-10-31 C2 인용 기능 통합 검증 보강

- 삭제6종의 range/composition/note 거부18개를 추가해 내용·선택·진단/이력 무변경을 검사했다. 실제 UI가 만든 epigraph2항목의 DOM canonical export→JSON→새 DOM editor 재열기와 native/pure HTML의 순서·본문·cite 비교를 보강했다.
- 최종 pnpm test582개(Lexical394; 실패/skip0), 집중63개(기존 생성31개와 합계94개), UI1440/375px 통과. 제품 소스·schema·golden 변경 없음. build/typecheck/package/full browser/pixel/Python/CI는 이번에 재실행하지 않았다.
- E134/M124 보조 harness의 body 교체를 독립 탭으로 격리했다. 최초 후속 locator timeout과 최종 성공을 구분했다. 시작/종료에 E133/M123·M122를 재대조했다.
- [C2 범위와 남은 수락](QUOTATION_COMMANDS_P22C.ko.md), [로그/소스 해시](verification/quotation-acceptance-20261031.json). C2 및 상위 인용 기능 체크는 유지한다. 다음은 생성 명령 history 전수와 키보드/포커스·텍스트 수정 행렬이다.

## 2026-10-31 P2.2.c C1.b epigraph 항목 추가·이동

- APPEND_TUFTE_EPIGRAPH_ITEM_COMMAND/MOVE_TUFTE_EPIGRAPH_ITEM_COMMAND와 예제 UI 추가·위/아래 버튼 구현. 같은 epigraph의 직접 자식 quote 단위로 추가/이동하며 기존 노드·본문/출처·노트 ID·caret을 보존한다. 범위/IME/note/잘못된 구조·이동 경계는 진단·무변경이다.
- 최종 check564개(Lexical376, 실패/skip0), 집중45개, 실제 UI1440/375px, package5개 통과. 추가·양방향 이동·한 Undo/Redo·canonical 저장/재열기·순수 발행 검사. 최초 검사1실패는 E133/M123의 내부 dirty flag 비교 재발로 의미 선택 비교를 적용했다.
- 시작/종료에 E133/M123·M122 및 관련 경계 기록을 점검했다. [명령 계약](QUOTATION_COMMANDS_P22C.ko.md), [증거](verification/epigraph-items-20261031.json). C1.b와 P2.2.c.1을 체크했고 다음은 C2 통합 수락 행렬이다. 전체 browser/공식pixel/Python·실제 OS IME/스크린리더·CI는 재실행하지 않았다.

## 2026-10-31 P2.2.c C1.a 인용문 URL·구조 삭제

- SET_TUFTE_QUOTE_CITE_COMMAND와 REMOVE_TUFTE_QUOTATION_COMMAND를 public export하고 예제 toolbar에 URL 수정/해제 및 6종 삭제를 연결했다. URL은 기존 validator 정책을 재사용하고 서식·자식/노트 ID·caret을 보존한다. 마지막 epigraph/section/quote 삭제 경계와 구조 오류의 무변경 진단을 검사한다.
- E133/M123: cite 삭제가 History의 단일 unchanged text 최적화로 merge되는 실패를 재현했다. 부모 semantic wrapper를 공개 $copyNode로 교체해 자식/metadata를 보존하고 headless와 실제 UI의 한 Undo/Redo를 검증했다. 단순 dirty flag 표식 우회는 실제 UI에서 실패해 제거했다.
- 최종 pnpm check551개(실패/skip0; Lexical363), quotation63개(기존31+신규32), 실제 UI1440/375px 및 package5개 통과. canonical 저장/재열기·순수 renderer와 URL/출처/노트 보존을 검사했다. 전체 브라우저/공식pixel/Python과 CI는 재실행하지 않았다.
- [계약/남은 작업](QUOTATION_COMMANDS_P22C.ko.md), [실행·소스 해시](verification/quotation-editing-20261031.json). C1.a를 체크하고 C1.b 같은 epigraph 내부 항목 추가·이동과 C2 전체 수락은 유지한다. 시작/종료에 M122 및 M117–M121을 점검했고 다음은 C1.b다.

## 2026-10-31 P2.2.c.1 인용문 편집 계약 및 기존 명령 guard

- `fix/main-browser-parity-20261023`의 `339a7b3`에서 재개했다. K4 이후 K5와 정의목록 수락까지 저장소에 반영돼 있어 중복 작업하지 않았다.
- [지원/거부 계약](QUOTATION_COMMANDS_P22C.ko.md): URL·출처/인용 삭제, 같은 epigraph 항목 관리의 대상·마지막 항목·선택 복귀·노트/이력 보존 및 C1/C2 후속 체크리스트를 정의했다. 신규 기능 구현/수락 완료는 아니다.
- 기존 생성/추가 6개 command/payload에 range/composition/note 무변경·선택 보존 회귀 18개 추가. frozen install·workspace build·quotation 31/31 통과, 실패/skip0. 제품 코드·schema·golden 변경 없음. 브라우저/전체 회귀 및 CI 미실행.
- 시작/종료에 E132/M122와 M117–M121을 검토했다. 새 제품 오류는 확인하지 않았다. 다음은 C1.a URL/삭제 명령 구현이며 상위 P2.2.c 체크는 유지한다.

## 2026-10-31 정의목록 P2.2.b.3 및 명령 단계 P2.2.b 수락

- 정의목록 append의 그룹/section 검증 누락과 insert의 현재 block 미검증(E132)을 수정했다. 복수dt 공유dd/노트의 canonical 재열기와 native/pure HTML 의미 순서·내용 비교, 실제 UI 이동/그룹·전체 삭제 history를 보강했다.
- 최종 check501·package5·정의목록1440/375px·publication/contextual 통과. 전체36파일/공식pixel/Python은 이번에 전수 재실행하지 않았고 보류 자산·실기기 한계는 유지한다. CI 생략.
- [수락·제한](archive/VERIFICATION_DEFINITION_LIST_2026-10-31.ko.md), [소스·로그 해시](verification/definition-list-20261031.json). P2.2.b.3 및 P2.2.b를 명시한 명령 지원·거부 범위에서 체크했다. F06 전체·P2.2는 미완료이며 다음은 P2.2.c.1 인용문·출처·epigraph 수정/삭제 범위다.

## 2026-10-31 K5 및 ul/ol 지원·거부 범위 수락 완료

- 빈 첫/중간 Enter와 3항목 중간 Backspace 병합, 혼합 ul/ol 저장/재열기·발행, 깊이19 노트 목록의 DOM 재조정 이후 JSON/발행 보존을 보강했다. 제품 소스·schema·golden 변경 없음.
- build/typecheck/static 및 최종 unit483·package5·Python16/HTTP 통과. 전수 browser36개 최종35통과/보류 자산1실패, 파일timeout·skip0. 공식 전체9섹션6폭 mask 밖 pixel차이0. load 대기로 실패했던 editor 회귀는 E131/M121의 명시적 readiness로 수정 후 통과했다. CI 생략.
- [수락 행렬/보고서](archive/VERIFICATION_LIST_ACCEPTANCE_2026-10-31.ko.md), [최초·재실행/파일별 결과](verification/list-acceptance-20261031.json). K5와 P2.2.b.2를 명시한 지원·거부 경계에서 체크했다. F06/상위 P2.2.b 전체는 아직 미완료이며 다음은 P2.2.b.3 정의목록이다. 보류 자산과 실제 OS IME/P6는 유지한다.

## 2026-10-31 K4 Tab 깊이·포커스 검증 완료

- 깊이19↔20 및 거부 경계의 실제 기본 focus 이동을 ul/ol·1440/375px에서 검증했다. list-only 컨테이너 자체가 변형 없이 Tab을 소비하던 E130을 keyboard 위임/toolbar 진단으로 수정했다.
- check475개, 집중 Tab10개, 포커스/목록 browser 두 폭 및 contextual UI, package5개 소비 통과. 전체36파일/공식 pixel/Python은 이번에 전수 재실행하지 않았다. 보류 자산 실패는 유지하며 CI는 생략했다.
- [보고서](archive/VERIFICATION_TAB_FOCUS_2026-10-31.ko.md), [소스·로그 해시](verification/tab-focus-20261031.json). K4만 체크했고 다음은 K5 통합 수락이다. 상위 목록 작업 전체는 아직 미완료다.

## 2026-10-31 K3 Backspace 지원/거부 범위 검증 완료

- 첫 nonempty 목록 항목의 실제 Backspace 해제 누락(E129)을 구현했다. 방향·정렬·노트/내용을 paragraph로 옮기고 나머지 목록을 보존한다. nested payload 및 위험한 혼합 부모는 진단 거부한다.
- 최종 check465개, package5개, 목록1440/375px 문자 삭제·병합·첫 항목 해제·nested outdent history/저장/발행 및 note browser3개 통과. 전체35파일/공식 pixel/Python은 이번에 재실행하지 않았고 기존 보류 자산 실패는 유지한다. CI 생략.
- [보고서](archive/VERIFICATION_BACKSPACE_2026-10-31.ko.md), [소스·로그 해시](verification/backspace-20261031.json). K3를 명시한 지원/거부 범위에서 체크했으며 다음은 K4 깊이·포커스 행렬, 이어서 K5다.

## 2026-10-27 목록 K1·K2 완료, K3 손실 경계 차단

- 실제 RichText와 목록 키보드 소유권(K1), 일반 Enter 분할·최종 빈 항목 종료·nested 빈 항목 outdent(K2)를 구현·검증했다. 혼합 부모의 텍스트/노트 소실(E127)과 실제 중첩 JSON의 발행 거부(E128)를 수정했다. 위험한 일반 outdent/시작 Backspace는 진단·무변경 거부한다.
- 최종 check458개(build/typecheck/static 포함, 실패·skip0), package5개, 실제1440/375px 목록 UI/history/저장·재열기/발행 통과. 전체 browser34/35 및 공식6폭 mask 밖 pixel차이0; 마지막 checklist 소유권 제외 조건 이후 check/package/목록 UI 집중 재검증 범위는 보고서에 구분했다. 실패1개는 기존 보류 자산 등록이다. CI 생략.
- [지원 계약](LIST_KEYBOARD_P22B2.ko.md), [실행 보고서](archive/VERIFICATION_LIST_KEYBOARD_2026-10-27.ko.md), [소스 해시·파일별 결과](verification/list-keyboard-20261027.json). K1·K2만 체크하고 K3/K4/K5 및 상위 P2.2.b.2는 유지했다. 다음은 K3 일반 Backspace의 안전한 병합/해제·history/노트 경계 행렬이다.

## 2026-10-25 전체 회귀 재실행 점검

기준 `25d8995`: check425·package5·Python16/HTTP·제안 모델12그룹 통과. browser34/35통과(보류 자산 등록1실패, 파일timeout·skip0), 공식6폭 mask 밖 pixel차이0. E004는 공식 설치기 fallback으로 완화, M004의 설치 완료→기본 shell smoke→전체 회귀를 적용해 E005 재발 없음. E124/M113의 동일 venv 지정 적용. 두 오류 문서 전체 기록·상태를 재점검했고 미구현 자산/OS IME 등의 제한은 유지한다. [실행 보고서](archive/VERIFICATION_RETEST_2026-10-25.ko.md). 다음 기능 작업 시작·완료 및 환경 변경 시 재점검. CI 생략.


## 2026-10-24 잔여 자동 테스트 재실행 완료

- 검증 기준 `7636a98`, `fix/main-browser-parity-20261023`. 제품 코드·golden·기대값 변경 없이 frozen 설치 → check425개 → package5개 → browser35개 → Python16/HTTP 및 별도 발행 제안 모델12그룹을 회수했다. build/typecheck/static 및 모든 단위 통과, browser34통과/보류 자산 등록1실패, 파일timeout·skip0. CI 생략.
- 공식9섹션/60블록/7노트의 저장/재열기·실제 편집·DOM 및375/759/760/761/1024/1440px pixel 대조 통과. 검증 iframe mask 밖 RGBA 차이0. `note-dom-browser.mjs`도 통과했다.
- E004 CDN ZIP 오류와 E005 일반 Chromium singleton socket 오류가 재발했다. 공식 설치기 fallback 및 기본 headless shell smoke 후 전체 실행으로 환경을 완화했고 M004 실행 순서를 강화했다. 같은 venv를 pytest/HTTP에 지정해 E124 재발을 방지했다.
- [이번 실행 보고서](archive/VERIFICATION_REMAINING_TESTS_2026-10-24.ko.md), [파일별 결과·핵심 출력](verification/remaining-tests-20261024.json). 보류 자산1개 실패와 실제 OS IME/P6는 남아 있다. P2.2.b.2/A0–A8은 완료 처리하지 않는다.

## 2026-10-23 P2.2.b.1 인라인 속성 지원 범위 검증 완료

- TufteSpanNode의 span4종 HTML 복원과 정렬 class export를 구현했다. 링크/글자 서식/방향·정렬을 native/publisher 인라인 HTML 왕복에서 보존하고 malformed 속성12종은 기존 편집 상태를 유지하며 거부한다.
- 실제1440/375px UI에서 wrap/unwrap/kind Undo/Redo·저장/재열기·CDP IME 중 해제 거부/취소,375px Space 버튼 활성화까지 통과. 명령의3종 composition guard와4종 rich wrap 단위 회귀 추가.
- check425개·package5개·Python16/HTTP 통과. 전체35 browser34통과/보류 자산1실패, 파일timeout·skip0. 공식9섹션6폭 pixel(mask 밖 차이0) 유지. CI 생략.
- [지원 계약](INLINE_SPAN_P22B1.ko.md), [실행 보고서](archive/VERIFICATION_INLINE_SPAN_2026-10-23.ko.md), E126/M116 반영. P2.2.b.1만 해당 범위에서 체크, P2.2.b/F03/F05 전체는 미완료 유지. 다음 첫 미완료 항목은 P2.2.b.2 목록/키보드 경계다.

## 2026-10-23 공식9섹션 편집·발행·픽셀 대조 통과 — browser33/34

- `bb2b80e` 후속: E123 중첩 노트의 파생 insertion format 직렬화를 수정하고, E120 공식 iframe 레이아웃을 선택 필드 layout:'tufte'로 추가했다. 기존 임의 비율·CSP·저장 golden은 유지한다.
- check423개(실패·취소·skip0), package5개 소비, Python16개 및 실제 HTTP/SQLite 통과. CI 생략.
- browser34파일33통과/1실패, timeout·skip0. 유일한 실패는 보류 중인 문서 이미지 자산 등록 버튼 부재다.
- 공식9섹션/60블록/7노트의 v1/v2 저장/재열기·전체 DOM·실제 React 편집/Undo/Redo/저장/재열기 통과.6폭(375/759/760/761/1024/1440)의 geometry와 단일 iframe mask 밖 exact RGBA 차이0을 확인했다.
- [최신 보고서](archive/VERIFICATION_UPSTREAM_PARITY_2026-10-23.ko.md), [iframe 계약](EMBED_LAYOUT.ko.md). 원본 재현 게이트는 검증했고 각 노드를 GUI에서 생성/수정/삭제하는 도구 전체와 외부 iframe 재생·호스트 운영 게이트는 별도 미완료다.

## 2026-10-23 E117 등록 충돌 수정 — browser29/34

- `be2317d` 후속 수정: core paragraph/quote/heading factory와 metadata 전용 runtime class를 분리하고 canonical 저장 경계·예제 저장/복구·schema 기반 명령/메뉴 검사를 연결했다. 저장 schema/golden은 변경하지 않았다.
- 최종 `pnpm check`418개(실패·취소·skip0), package5개 실제 JS/선언/왕복 소비, Python16개 및 실제 HTTP/SQLite 통과. CI 생략.
- browser34파일 최종29통과/5실패, timeout·skip0. note-dom·note-export-parity·기본 편집/복구/발행 UI가 통과했다.
- 잔여: E120 iframe 구조 차이3파일, E123 React 전체 문서 restore 시 sidenote textFormat:2 추가1파일, 보류 중인 자산 등록1파일. 전체 원본 편집/시각 parity는 미완료.
- [보고서](archive/VERIFICATION_NODE_REGISTRY_2026-10-23.ko.md), [저장 경계 계약](LEXICAL_BLOCK_SERIALIZATION.ko.md). 다음 작업은 E123 최소 React 재현과 E120 iframe DOM 정리다.

## 2026-10-23 remediation 재검증 — 편집기 등록 충돌 미해결

- `fix/main-browser-parity-20261023`의 `383d25c`를 기준으로 frozen 설치·build/typecheck·단위·34개 browser·공식 원본 비교·package·Python/HTTP 실행. CI 생략.
- build/typecheck 통과. document57/render49/blog77/editor-ports2 통과. Lexical 파일별 runner62통과/77실패/2취소(두 파일 timeout), 전체 단위 완료 아님.
- browser 최종12통과/20실패/2시간초과. Python16개·실제 HTTP/SQLite 통과. packed JS15초 timeout, 선언 검사는 미도달.
- TS18046과 구형 accessible-name 기대를 수정·재검증했다. paragraph/quote same-type 교체 등록 충돌(E117), iframe DOM 차이(E120)는 미해결. 자산 확장 보류 유지.
- [최신 재검증 보고서](archive/VERIFICATION_BROWSER_REMEDIATION_2026-10-23.ko.md), [파일별 결과](verification/browser-remediation-20261023.json). 아래 수치는 각 과거 기준의 이력이며 현재 결과로 재사용하지 않는다.

## 2026-10-23 main 실제 검증 — browser 통합 미완료

- main `c081546` 기준 별도 worktree에서 설치/빌드/단위/브라우저/package/Python 검사를 실행했다. 수정·증거는 `test/main-verification-20261023`에 보존한다. CI 생략.
- lockfile·HostAsset export 타입·SQLite async state 사용 오류, 테스트의 오래된 API/부정 fixture/TS 원본 import/DB guard 설정, editor-ports tarball 소비 누락을 수정했다.
- 최종 `pnpm check`: unit403/403, `package:check`: 실제5개 소비, Python16개 및 HTTP/SQLite 통과. browser34개는 19통과/15실패이며 전체 통과가 아니다.
- 미해결: 관리 자산/이미지 UI 부재, 원본 fixture 필드·figure 순서·상대 URL의 schema 불일치, pre-wrap/note/newthought 발행 차이, visual helper 누락. E105–E110/M097–M101 반영.
- [최신 실행 보고서](archive/VERIFICATION_MAIN_2026-10-23.ko.md)와 [파일별 결과](verification/main-20261023.json) 참조. 기존 브랜치의 과거 통과 수와 혼합하지 않는다.

## 2026-10-19 DOMParser 대조 포함 실행 완료

- mainaa7cb0a 및 정규식 수정 tree에서 frozen/check318개(실패·skip0)/Python16개/browser16개/package4개/실제TS→Python HTTP 왕복 통과. CI 없음.
- 신규2개 assertion의 이중 escape(E102)를 수정하고 M094 기록. 제품 구현 변경은 없음.
- 실제 Chromium DOMParser 대조: 원본 section9/note7/epigraph3/fullwidth figure2, 별도 발행 fixture1/2/0/1. known newthought gap 유지. 전체 페이지 동등성 수락이 아님.
- [최신 실행 보고서](archive/VERIFICATION_DOMPARSER_2026-10-19.ko.md) 범위에서 이번 테스트 완료. 전체 P2–P8/F표·동일 콘텐츠 시각/DOM parity는 유지.

## 2026-10-18 upstream 대조 포함 실행 완료

- main02bb314와 후속 수정 tree에서 frozen/check316개(실패·skip0)/Python16개/browser15개/package4개/실제TS→Python HTTP 왕복 통과. CI 생략.
- upstream에 없는 태그를 필수로 요구한 검사·marginnote glyph 추출·목록 note fixture를 수정하고 span 부재 진단 분기를 정정했다. E098–E101/M090–M093 기록.
- 신규 대조3개는 원본 vocabulary/별도 fixture 노트 인접 구조/알려진 newthought 차이 존재 검사다. **원본 전체 문서→편집→발행 DOM/시각 parity는 아직 미완료**다.
- [최신 보고서](archive/VERIFICATION_UPSTREAM_2026-10-18.ko.md)의 실행 범위에서 이번 테스트 작업 완료. 아래 작성/대기 기록은 이력으로 보존한다.

## 2026-10-18 P2.2.b 중첩 내어쓰기·노트 보존 테스트 작성

- 중첩 목록의 노트가 붙은 항목을 내어쓸 때 `CHANGE_TUFTE_LIST_INDENT_COMMAND` 경로를 통해 note ID와 노트 본문, 외부 형제 항목이 유지되는지 확인하는 headless 회귀를 추가했다. [커밋 `348d0e9`](https://github.com/yunskim/lexical-tufte-css/commit/348d0e9d4d25f21356f38f313d5ddf2626b90756).
- 제품의 목록 내어쓰기 로직은 Lexical `ListItemNode.setIndent`에 위임한다. 이번 변경은 동작의 **수락 기준을 테스트로 명시**한 것으로, 실제 실행 결과를 아직 확인하지 않았다.
- 사용자의 일괄 테스트 지시를 유지한다. CI 생략. P2.2.b.2 완료 판정 보류, P8 Docker 패키징은 계획 마지막 단계 유지.

## 2026-10-18 P2.2.b 중첩 목록·노트 항목 추가 보존 회귀

- `packages/lexical/test/list-commands.test.mjs`에 노트가 붙은 항목 바로 뒤 삽입 시 note ID 및 후속 항목 보존, 중첩 목록 중간 삽입 시 외부 형제 목록 항목 보존 검사를 추가했다. [커밋 `3016c2d`](https://github.com/yunskim/lexical-tufte-css/commit/3016c2d39b65d03c4a831d42ed834083fdcb5515).
- 현재는 테스트 **작성만 완료**, 사용자의 일괄 검증 지시에 따라 실행하지 않았다. 중첩 구조·note 직렬화/HTML 왕복 및 실제 브라우저 동작의 검증은 남아 있다. CI 생략.
- P8 Docker 패키징은 전체 계획의 마지막 단계로 유지한다.

## 2026-10-18 P2.2.b 목록 항목 추가 위치 수정 (일괄 테스트 대기)

- 목록 항목 추가 명령이 선택 위치와 관계없이 목록 맨 뒤에 항목을 붙이던 동작을 변경했다. 현재 선택된 `ListItemNode` **바로 뒤**에 빈 항목을 삽입하며 기존 후속 항목은 그대로 유지한다. 체크리스트 및 스키마에서 허용하지 않는 목록은 변경 없이 거부한다. [제품 수정 `dd08a16`](https://github.com/yunskim/lexical-tufte-css/commit/dd08a168bcd7075e6ef6134cfe61871cc61b11ba).
- 중간 항목 선택 시 `First, Middle, Last` → `First, Middle, (empty), Last` 순서가 되는 headless 회귀를 추가했다. [테스트 `0f0c676`](https://github.com/yunskim/lexical-tufte-css/commit/0f0c6763b96749334f2507f1afbdb4e098bebe37).
- 사용자 지시에 따라 단계별 테스트 실행 없이 **최종 일괄 테스트 대기**로 유지한다. CI 생략. 테스트 미실행이므로 완료 체크하지 않는다. P8 Docker 패키징은 계획 마지막 단계로 유지한다.

## 2026-10-18 P2.2.b.2 실행 경로 확인 및 브라우저 포커스 보정

- 테스트 실행을 시도하기 위해 현재 작업 컨테이너에서 GitHub 원격 저장소 연결을 확인했으나 `Could not resolve host: github.com`으로 clone에 실패했다. GitHub 커넥터는 파일 조회/수정이 가능하지만 실행 환경을 제공하지 않는다. **따라서 신규 테스트는 실행하지 못했으며 통과 판정하지 않는다.**
- `tests/list-kind-browser.mjs`의 중첩 Backspace 시나리오에서 `snapshot()` 후 검사 UI로 포커스가 이동할 수 있는 문제를 발견해 편집 영역 재선택과 Home 이동을 추가했다. [커밋 `9da21bc`](https://github.com/yunskim/lexical-tufte-css/commit/9da21bc7d44b12195cb476bb4745e9ef8675e5ad).
- 재실행 필요: `pnpm check`, `pnpm package:check`, `pnpm test:list-kind` (및 관련 브라우저 스위트). CI는 지시대로 생략. 실제 결과 확인 전 P2.2.b.2 체크 미완료.

## 2026-10-18 P2.2.b.2-K1/K5 선택 범위·수정키 보호 회귀 추가

- `packages/lexical/test/list-commands.test.mjs`에 비접힌 범위 선택 시 Enter/Backspace를 소비하지 않는 검사, Ctrl/Meta/Alt/Shift 및 조합 중 입력의 비개입 검사, 원래 텍스트 유지 검사를 추가했다. [커밋 `daf32ba`](https://github.com/yunskim/lexical-tufte-css/commit/daf32ba94c471ab48e41c5b386b3a600b06680fa).
- **신규 회귀 미실행**. 2026-10-18 기존 누적 통과와 분리하며 K1/K5 완료 체크는 보류한다. CI 생략.
- P8 Docker 패키징은 계획 마지막에 유지한다.

## 2026-10-18 P8 Docker 최종 패키징 계획 및 중첩 목록 브라우저 보호 회귀

- 사용자의 요청에 따라 [계획](PLAN.ko.md) **마지막**에 P8 Docker 패키징·운영 배포 체크리스트를 추가했다. 멀티스테이지/비루트 이미지, Compose 영속 볼륨, secrets·TLS·SQLite 단일 쓰기, 백업·복구, 실제 컨테이너 수락 테스트를 완료 기준으로 정했다. [계획 커밋 `7f1eed8`](https://github.com/yunskim/lexical-tufte-css/commit/7f1eed83d7e5a1581e4c5ed02986fe65337a392b).
- [브라우저 회귀 `fee99d5`](https://github.com/yunskim/lexical-tufte-css/commit/fee99d57b4bbe5ada0fb422e26d5c907b93c6e7a): 중첩 빈 항목 Enter→Backspace 후 부모·자식 텍스트와 목록 블록 유지 확인. 중첩 빈 항목이 정확히 어떤 구조로 바뀌는지는 별도 구조 수락 조건 수립 필요.
- **신규 테스트 미실행**, 이전 누적 통과와 구분. CI 생략. P2.2.b.2 및 P8 모두 미완료.

## 2026-10-18 P2.2.b.2 중첩 빈 항목 키 경계·노트 보존 회귀 (실행 대기)

- `packages/lexical/test/list-commands.test.mjs`에 중첩 빈 목록 항목의 Backspace/Enter를 Tufte 키보드 가드가 소비하지 않고 Lexical 기본 처리에 위임하는 headless 회귀를 추가했다. 부모 항목과 inline note ID가 변경되지 않는지도 검증한다. [커밋 `66076e2`](https://github.com/yunskim/lexical-tufte-css/commit/66076e2172a2d8e4ee1ff5c525f26b808eafcf12).
- 이번 변경은 **제품 명령 수정이 아닌 보호 경계 테스트**다. 실제 키 입력에 따른 중첩 빈 항목 내어쓰기/병합 동작은 browser E2E 검증 및 필요 시 별도 구현이 남아 있다.
- 기존 2026-10-18 누적 통과 결과에는 이번 회귀가 포함되지 않는다. **테스트 미실행**, CI 생략, P2.2.b.2-K2/K3/K5 체크 미완료.

## 2026-10-18 P2.2.b.2 중첩 목록 키보드 회귀 확대 (신규 테스트 실행 대기)

- [누적 검증 보고서](archive/VERIFICATION_2026-10-18.ko.md)의 기존 자동화 결과(297개, package 4, browser 15, Python 16, HTTP 왕복)를 기준선으로 확인했다. 이 결과는 **이후 추가한 회귀 테스트를 포함하지 않는다**.
- `tests/list-kind-browser.mjs`에 Tab 중첩의 JSON 구조 변화, Undo로 평면 목록 복원, Redo로 중첩 목록 복원, 중첩 비어 있지 않은 항목의 Enter가 상위 목록을 없애지 않는 시나리오를 추가했다. [변경 `77ab17c`](https://github.com/yunskim/lexical-tufte-css/commit/77ab17c305b31d16f01b881c142ce369f825f75d), [직렬화 검증 보강 `8042202`](https://github.com/yunskim/lexical-tufte-css/commit/8042202fef9b56072dc06a78233453a2a309dcd0).
- 새 시나리오는 **실행하지 않았으므로** 통과로 기록하지 않는다. 중첩 빈 항목 Backspace 및 노트/IME·접근성은 추가 검증 대기. CI 생략, P2.2.b.2 체크 미완료.

## 2026-10-18 누적 테스트 실행 완료

- main0411b03와 검증 수정 tree에서 frozen/check297개(실패·skip0)/package4개/browser15개/Python16개/실제TS→Python HTTP 왕복 통과. CI 없음.
- 타입 narrowing2건, 정의 그룹 위 이동, floating margin, 목록 Enter/Backspace 우선순위를 수정했다. 테스트 helper의 JSON 깊이·중첩 대상·접힌 details·DOM wrapper·Shift+Tab 계약·목록 fixture도 보완했다.
- E088–E097/M083–M089 기록. E086/E087는 현재 자동화 범위 실행 확인, P2.2.b.0 체크. 다른 K1–K5/전체 기능 gate는 범위를 확대해 닫지 않는다.
- [실행 보고서](archive/VERIFICATION_2026-10-18.ko.md)가 아래 과거 실행 대기 기록의 현행 판정을 대체한다. 이번 누적 테스트 작업 종료.

## 2026-10-18 P2.2.b.2-K2/K3 일반 목록 항목의 기본 키 처리 수락 테스트 (미실행)

- `tests/list-kind-browser.mjs`에 일반 항목 `AlphaBeta` 중간 Enter 분할 → `Alpha`/`Beta`, 두 번째 항목 시작 Backspace 병합 → `AlphaBeta`를 검증하는 브라우저 회귀를 추가했다. DOM과 JSON을 함께 확인한다. [커밋 `20918d2`](https://github.com/yunskim/lexical-tufte-css/commit/20918d299610524737fa6f7bcff923385ede2f0e).
- [명령 계약](LIST_COMMANDS_P22B.ko.md)에 Lexical 기본 처리 위임과 통과 조건을 명시했다. 키 명령 자체는 이번에 수정하지 않았다.
- **실제 실행하지 않았으므로** 일반 항목 분할/병합이 정상이라고 주장하지 않는다. 실패 시 명령 등록/selection/DOM 차이와 원인을 점검한다. CI 생략, P2.2.b.2 체크 미완료.

## 2026-10-18 P2.2.b.2 키보드 브라우저 회귀 확대 (실행 대기)

- 기존 `tests/list-kind-browser.mjs`의 목록 유형 변환·저장·발행·undo 회귀에 **Tab/Shift+Tab 구조적 들여쓰기·내어쓰기, 마지막 빈 항목 Enter 종료, 첫 빈 항목 Backspace 삭제** 브라우저 시나리오를 추가했다. [커밋 `2c5ce25`](https://github.com/yunskim/lexical-tufte-css/commit/2c5ce2557bb5f6eb4d50a26b1f477441a47b524f).
- 실행하지 않았으므로 브라우저의 실제 선택·포커스 및 DOM 구조에 맞는지는 미확인이다. 실패 시 원인·재발방지 문서에 기록하고 수정할 것. CI는 생략하며 P2.2.b.2 및 K1–K5 완료 체크는 열어둔다.
- 다음: 일반 항목 Enter 분할과 Backspace 병합의 Lexical 기본 동작을 브라우저에서 확인하고, 필요할 때만 별도 처리 추가. 일괄 검증 전에는 결과를 성공으로 표기하지 않는다.

## 2026-10-18 P2.2.b.2-K3 Backspace 첫 빈 목록 항목 경계 (검증 대기)

- 최상위 섹션 직계 ul/ol의 **첫 빈 항목**에 한해 Backspace를 소비한다. 다음 항목이 있으면 빈 첫 항목만 삭제하고 다음 항목으로 커서를 이동하며, 유일한 빈 항목이면 목록을 빈 문단으로 교체한다. 그 외 일반 텍스트/중간 항목/중첩/노트/IME는 Lexical에 위임한다. [구현 `f1f2fd5`](https://github.com/yunskim/lexical-tufte-css/commit/f1f2fd5ad03d78f1e23dbc8211a9301b51886316).
- [회귀 코드 `abb2622`](https://github.com/yunskim/lexical-tufte-css/commit/abb2622d06b7f701ecc2eeaf96d671f021864ca6): 다음 항목과 note ID 보존, 유일한 빈 목록 전환, 비어 있지 않은/중간/IME/목록 밖 무개입. [계약](LIST_COMMANDS_P22B.ko.md) 갱신.
- **실제 테스트 미실행, CI 생략**. 일반 항목 시작 병합, 중첩 목록 경계, 키보드 browser E2E는 미완료로 유지한다.

## 2026-10-18 P2.2.b.2-K2 Enter 마지막 빈 목록 항목 종료 (검증 대기)

- `registerListKeyboardCommands`에 보수적 Enter 분기를 구현했다. 최상위 섹션 직계 ul/ol의 **마지막 빈 항목**에서만 목록을 종료하고 목록 뒤에 문단을 만든다. 유일한 항목이었다면 빈 목록을 제거한다. 텍스트 분할·중간 항목·중첩 목록·IME·노트·수정키는 Lexical 기본 처리에 위임한다. [구현 `ce17ca0`](https://github.com/yunskim/lexical-tufte-css/commit/ce17ca0de076c1c3e49b9ffa84cca2c0201b23a6).
- [단위 회귀 `1098d6b`](https://github.com/yunskim/lexical-tufte-css/commit/1098d6bcda59d9647eb1e24a2ec9224fd04cdd06) 작성. [명령 계약](LIST_COMMANDS_P22B.ko.md) 갱신.
- **테스트 미실행, CI 생략**. Enter 일반/중첩 분할과 Backspace 항목 시작 정책은 여전히 미구현·검증 대기. K2/P2.2.b.2 완료로 표시하지 않는다.

## 2026-10-18 P2.2.b.2-K4 Tab/Shift+Tab 목록 단축키 구현 (검증 대기)

- 선택적 `registerListKeyboardCommands`를 추가했다. `KEY_TAB_COMMAND`에서 접힌 선택·비조합 입력·노트 밖·유효한 ul/ol `listitem`과 구조적 indent/outdent 가능 경계를 먼저 확인한다. 허용될 때만 `preventDefault` 후 기존 `CHANGE_TUFTE_LIST_INDENT_COMMAND`를 재사용한다. 일반 문단·첫 항목 들여쓰기·최상위 내어쓰기·IME는 기본 Tab 포커스 이동을 유지한다. [구현](https://github.com/yunskim/lexical-tufte-css/commit/ad71b16a6be61174384b33ab64d8ebe0c7f736d8).
- [공개 API](https://github.com/yunskim/lexical-tufte-css/commit/aa4df340d6435cd35cb0d0643e86c488aa9c92e4)와 [예제 편집기](https://github.com/yunskim/lexical-tufte-css/commit/3bafed9bc61d5dbeac757dc9b19bdfa96de60beb) 연결. [headless 회귀 코드](https://github.com/yunskim/lexical-tufte-css/commit/1d20c78fcd47f9e1195fe964070a3bd64b6e56e7)에는 정상 Tab/Shift+Tab, 문단·첫 항목·최상위·조합 입력의 무개입을 추가했다.
- Enter/Backspace(K2/K3)는 아직 미구현. **테스트는 실행하지 않았고 CI도 생략했다.** 현재 HEAD의 성공을 주장하지 않으며 P2.2.b.2 완료 체크는 유지하지 않는다.

## 2026-10-18 P2.2.b.2 목록 키보드 정책 분해

- Enter/Backspace/Tab의 기존 Lexical 키 명령·note guard·메뉴 포커스 처리와 목록 구조 편집 간 소유권 충돌을 확인하고, [PLAN.ko.md](PLAN.ko.md)에 K1–K5의 명시적 수락 조건을 추가했다. 이번 변경은 **계획 정교화**이며 키 명령 구현 또는 테스트 통과가 아니다.
- 구현 우선순위: ① Enter 일반/빈 항목 및 중첩 경계 ② Backspace 항목 시작 경계 ③ Tab/Shift+Tab 목록 내부에서만 들여쓰기/내어쓰기 ④ undo/redo·JSON/HTML·노트/IME·포커스 회귀.
- 기존의 `CHANGE_TUFTE_LIST_INDENT_COMMAND` 및 `UNWRAP_TUFTE_LIST_COMMAND`는 툴바 명령이다. 키보드 입력에 무조건 바인딩하면 일반 문단 Tab 및 컨텍스트 메뉴 키보드 접근성을 손상할 수 있으므로, 수락 기준 확인 전에는 자동 키 이벤트를 추가하지 않는다.
- 누적 단위/브라우저 테스트는 사용자 지시에 따라 아직 실행하지 않았다. CI 생략.

## 2026-10-18 P2.2.b.3 정의목록 전체 삭제 (검증 대기)

- `REMOVE_TUFTE_DEFINITION_LIST_COMMAND`를 구현하고 공개 API와 예제 편집기에 연결했다. 최상위 섹션 직계 정의목록을 명시적으로 삭제하며, 마지막 **그룹** 삭제 거부와 별개의 작업으로 구분한다. 앞뒤 편집 가능한 블록으로 커서를 옮기고 유일한 블록이라면 빈 문단을 남긴다. 목록 외부/IME/노트 내부 선택은 거부한다. 코드 `9a945ca`, `8cb5ece`, API `dfeecab`, UI `029bf3e`/`73e7890`.
- 단위 회귀 작성 `8c0bbcf`: 인접 문단 보존, 유일한 블록 삭제 후 편집 가능 문단 유지, 목록 밖 선택 원자적 거부. 계약 문서 `08cc398`.
- **실행 검증은 수행하지 않았다**. 누적 테스트 일괄 실행 및 CI 생략 방침 유지. P2.2.b.3 전체 체크 미완료. 다음 작업은 Enter/Backspace/Tab 경계 정책과 실제 실행 검증 전 정적 계약 점검.

## 2026-10-18 P2.2.b.3 복합 정의 그룹 지원 (실행 검증 대기)

- 정의목록 편집의 구조 단위를 단일 `dt/dd` 쌍에서 `dt+`와 뒤따르는 하나의 `dd`로 이루어진 **완전한 정의 그룹**으로 확장했다. 기존 명령 이름은 호환 유지하고 이동/삭제는 그룹 전체의 순서·자식·노트 payload를 보존한다. 빈 정의목록을 만들 수 있는 마지막 그룹 삭제는 거부한다. 구현 [`6e3be92`](https://github.com/yunskim/lexical-tufte-css/commit/6e3be9249edd0492880b18636ac4f5979cd7ffd9).
- 단위 회귀 코드는 다중 용어 그룹의 아래/위 이동 역연산·그룹 삭제·잘못된 설명 순서 거부로 수정했다 ([`3e51691`](https://github.com/yunskim/lexical-tufte-css/commit/3e5169100f39da64154847053dfd8a0147873267)). [정의목록 계약](DEFINITION_PAIR_COMMANDS_P22B.ko.md)에도 새 범위를 기록했다.
- **실행한 테스트 없음**. 기존 구현·브라우저 회귀와 함께 일괄 검증 필요. CI 생략. P2.2.b.3 및 F06 체크 유지.
- 후속: 실제 그룹 이동 후 커서·history 검증, 전체 정의목록 삭제 UX, 목록 Enter/Backspace/Tab 경계 및 중첩 해제 정책.

## P2.2.b.2/b.3 목록 해제 및 정의목록 쌍 편집 구현 (일괄 검증 대기)

- **P2.2.b.2 목록 해제**: `UNWRAP_TUFTE_LIST_COMMAND`를 추가했다. 최상위 Tufte 섹션의 직계 `ul/ol`이 평평한 `listitem`으로 구성되고 모든 자식이 문단에 허용되는 경우에만 각 항목을 `paragraph`로 변환한다. 노트 ID·텍스트/링크·방향·정렬·문단 호환 서식은 기존 자식과 속성을 유지하고, 불허 중첩 구조·목록 밖 선택·IME에서는 변경 없이 진단한다. 명령 코드 `d3bb4df`, 속성 보존 보강 `d1392b5`, 공개 export `e5f02e8`, editor UI `a6e9991`.
- **P2.2.b.3 정의목록 쌍 편집**: `REMOVE_TUFTE_DEFINITION_PAIR_COMMAND`, `MOVE_TUFTE_DEFINITION_PAIR_COMMAND`(up/down)를 `packages/lexical/src/definitionCommands.ts`에 추가했다. `dt dd dt dd ...`의 엄격한 쌍 순서만 허용하고, 두 용어가 하나의 설명을 공유하는 `dt dt dd` 등 합법적이지만 의미가 다른 그룹은 무변경 거부한다. 마지막 쌍 삭제는 거부하여 빈 `dl`을 만들지 않으며, 정상 이동은 기존 자식 노드를 재배치해 텍스트와 note ID를 유지한다. 구현 `eac4df6`, export `7e57cf6`, editor UI `a6e9991`.
- **회귀 테스트 작성(미실행)**: `packages/lexical/test/list-commands.test.mjs`에 정상 목록 해제/중첩·목록 밖 선택 거부 `1d540df`, `packages/lexical/test/definition-commands.test.mjs`에 쌍 이동·삭제·최종 쌍/비정형 그룹 거부와 note ID 보존 `bb608a6` 추가. `tests/list-kind-browser.mjs`에 목록 해제→semantic HTML→undo `28315d0`, `tests/definition-pairs-browser.mjs`에 실제 UI 편집→쌍 이동/삭제→canonical renderer→저장/재열기→undo/redo `7e03463` 추가. 후자는 `package.json`의 직렬 브라우저 테스트 목록에 포함 `9d146fa`.
- 계약 문서: [목록 구조/해제](LIST_COMMANDS_P22B.ko.md), [정의목록 쌍 편집](DEFINITION_PAIR_COMMANDS_P22B.ko.md), 재발 방지 [M082](ERROR_PREVENTION.md). [이슈 #9](https://github.com/yunskim/lexical-tufte-css/issues/9) 추적 유지.
- **검증 상태**: 타입 검사·단위·브라우저·package/JSON/HTML 검증은 이번 턴 실행하지 않았다. CI 생략. 마지막 실제 성공 커밋을 현재 코드에 전이하지 않으며 `P2.2.b.2/.3`과 F06은 미완료로 유지한다.
- 후속: 목록의 혼합/중첩 해제와 키보드 Enter/Tab/Backspace 정책, 정의목록의 다중 용어 그룹·전체 삭제를 설계 계약에 따라 구현. 누적 변경의 일괄 검증에서 문제 발생 시 E088 이후 별도 오류 기록/재발 방지 대책 적용.

## 2026-10-17 P2.2.b.2 목록 유형 전환·들여쓰기 구현 (일괄 검증 대기)

- [이슈 #9](https://github.com/yunskim/lexical-tufte-css/issues/9) 및 [명령 계약](LIST_COMMANDS_P22B.ko.md)에 따라 `SET_TUFTE_LIST_KIND_COMMAND`(bullet↔number)와 `CHANGE_TUFTE_LIST_INDENT_COMMAND`(indent/outdent)을 추가했다. 각각 기존 ListNode/ListItemNode를 유지하면서 유형 또는 구조적 깊이를 바꾸며, 명령 공개 export 및 기존 editor prototype 버튼에 연결했다.
- 변경 코드: `packages/lexical/src/listCommands.ts` (`2fe151c`, `62b0511`), `packages/lexical/src/index.ts` (`5edc1c4`, `6bb47e5`), `examples/editor/src/main.tsx` (`57d6438`, `21dc819`).
- 회귀 **코드 작성**: `packages/lexical/test/list-commands.test.mjs`에 목록 종류 전환·노트 ID와 항목 보존·중첩 범위·무효 선택의 원자적 거부·한 단계 들여쓰기/내어쓰기와 첫 항목/최상위 경계 추가 (`8b9fe83`, `46dcfaa`). `tests/list-kind-browser.mjs`에서 React UI→목록 편집→undo/redo→JSON 저장·재열기→순수 발행 렌더 및 중첩 편집을 다룸 (`913ff78`, `5b57675`, `015aa77`). `package.json`의 직렬 browser 배치에 새 테스트를 추가했다 (`5eeb5be`).
- 기존 `P2.2.b.0/.1`·P3.1.c/d 변경과 함께 최종 배치 검증 필요. **현재 실행한 테스트는 없음**. CI 생략. `P2.2.b.2` 및 `F06` 완료 표시 보류.
- 다음 구현 범위: 리스트 해제·복합/중첩 리스트 항목 구조·키보드 정책 및 정의목록의 편집/삭제. 오류/예방 기록 E085–E087/M078–M081 재조회; 실제 실패 발견 시 새 에러 ID와 대응 기록.

## 2026-10-17 반복 계획 검증 최종 종료 (설계 점검만 완료)

- 결과: [PLAN 정본](PLAN.ko.md)과 [최종 독립 재점검 보고서](archive/PLAN_AUDIT_2026-10-17.ko.md)에 설계 검토를 종결했다. F01–F22 전체(22개), P0–P7 단계(8개), 89개 체크리스트 ID(중복 0개), P2→P3→P4→P5→P6 의존성, Notion-like 블록 UX의 Tufte 문서 정본 보존, P6.8 검증 게이트를 서로 독립적으로 교차 확인했다.
- 수정: P3.1.g 핸들 표시와 3차 실제 드래그 기능의 구현 시점을 구분했고, 반복 계획 검토는 종료하되 요구사항 변경·실행 실패·스키마 변경 등 **새 증거가 나타난 부분만** 다시 검토하도록 변경했다.
- 판정 범위: **계획 자체의 반복 검증만 완료**. 변경 코드의 `pnpm check`·패키지/브라우저 통합 검증, 실제 IME/터치/스크린리더 검증은 수행하지 않았다. CI 생략. P2/P3/F의 미완료 체크·이슈 #9/#10은 열린 상태로 유지한다.
- 다음 실행 대상: [P2.2.b #9](https://github.com/yunskim/lexical-tufte-css/issues/9) 구현/회귀 정리 및 누적 일괄 검증. 동일 계획을 목적 없이 반복 검증하는 루프는 중단한다.
- 증거 커밋: `0f97fbe`(PLAN), `b98d51d`(최종 검토 보고서).

## 2026-10-17 P3.1.g Notion-like 블록 편집 UX 계획 추가 (미구현)

- [계획 `P3.1.g`](PLAN.ko.md) 및 [추적 이슈 #10](https://github.com/yunskim/lexical-tufte-css/issues/10)에 블록 핸들(+/drag), 슬래시 명령 메뉴, 블록 이동·복제·삭제·유형 변경, section 경계·복합 블록·노트 ID 보존과 모바일·스크린리더 경로를 추가했다. P6.8에 별도 통합 검증 게이트를 신설했다.
- **독립 재점검 1 — 문서 구조**: `root→section→block`과 inline `NoteNode`, figure caption/여백 주석 및 list/definition 자식 관계를 다시 기준으로 삼았다. block UI가 새 문서 정본·발행 HTML wrapper가 되지 않도록 계획에 제한했다.
- **독립 재점검 2 — 사용자 입력 경로**: /-메뉴·Escape·IME 조합·노트/코드 입력 충돌 및 키보드·모바일 대체 경로를 별도 수락 조건에 넣었다. 편집 커서·history/undo 및 거부 시 무변경을 요구한다.
- **독립 재점검 3 — 작업 순서·완료 게이트**: 이미 작성된 P3.1.c/d 컨텍스트 메뉴 위에 새 UI를 쌓되 **P2 노드/명령/왕복 검증, P3.1.e 재사용 React 컴포넌트 경계가 선행**한다. 네 차수로 단계적 구현하며 P6.8의 실제 증거가 없으면 기능 완료 체크 금지.
- 변경: `22e0511`, `6c51721`, `e47a057`. **이번 턴은 계획·이슈 변경만 수행했으며 블록 편집 기능 구현·테스트 실행은 없다.** 기존 지시대로 CI 생략, 누적 검증 보류.

## 2026-10-17 계획 재점검 4회 및 P2.2.b 구현 착수 (검증 대기)

- 계획 `docs/PLAN.ko.md`: [독립 재점검 보고서](archive/PLAN_AUDIT_2026-10-17.ko.md)에 ① 사용자 글 작성/저장/발행 ② clean package 소비자 ③ 실패·보안·접근성 ④ 관점 간 모순 해소를 각각 기록했다. P2.2.b/c/d 및 P2.3–P6 세부 게이트를 확장하고 P3 UI 재구성보다 P2 데이터/렌더/명령 검증을 우선한다. 계획 커밋 `bd032ac`, 보고서 `5402737`.
- P2.2.b.0: `examples/editor`의 직접 import `@lexical-tufte/document`, `@lexical/rich-text`를 패키지 manifest와 lockfile importer에 동시 반영했다 (`c2a8e4a`, `e36382f`). 누락된 직접 선언은 E087/M081에 기록했다.
- P2.2.b.1 **부분 구현**: `WRAP_TUFTE_SPAN_COMMAND`와 `UNWRAP_TUFTE_SPAN_COMMAND`를 `@lexical-tufte/lexical`에서 공개하고 편집기 예제에 연결했다 (`ce937cf`, `565af0c`, `0e65e4e`, `f795bcb`). 하나의 일반 TextNode 선택 범위에만 새 span을 만들고, 기존 span 내부의 접힌 caret에서 자식 구조를 보존하며 해제한다. cross-node·note·이미 감싸진 범위·IME 등 미지원 선택은 진단·거부한다.
- 작성된 회귀: `packages/lexical/test/inline-commands.test.mjs`에 부분 선택/JSON roundtrip/원자적 거부/링크 URL/노트 ID 보존 (`aa6d83c`, `de566d0`). `tests/inline-span-browser.mjs`에 실제 편집→순수 JSON renderer→저장/재열기→해제→undo/redo (`1e00292`). 루트 `test:browser` 직렬 묶음에 contextual/inline-span 검사를 추가했다 (`63afdca`).
- 독립 정적 교차 점검: 예제의 직접 import vs manifest vs lockfile, 명령 정의 vs public export vs UI 호출, 선택·스키마 가드 vs unit/browser fixture, renderer의 span 처리와 P2 체크리스트를 각각 다시 대조했다. 구문·타입/빌드/실제 동작 테스트는 수행하지 않았으므로 **검증 성공으로 주장하지 않는다**.
- 남은 gate: `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm package:check`, 브라우저 묶음, JSON/HTML 의미 roundtrip, 실제 OS IME/키보드/스크린리더. P2.2.b.1의 다중 텍스트·링크 경계·전체 해제 UX 및 P2.2.b.2 목록 중첩 등은 계속 [ ]. **CI 생략, 사용자 지시에 따라 실행 테스트 일괄 보류.**
- 다음 작업: 일괄 검증 준비 중 범위 확장 전에 본 명령의 타입·동작 실패를 우선 정리하고, P2.2.b.2 목록 중첩/전환·내어쓰기 명령을 한 의미+한 회귀 단위로 진행한다.

## P3.1.c/d 이전 작업 마무리 — 선택 복원·포커스 흐름 (검증 대기)

- 구현 (`examples/editor/src/main.tsx`): 우클릭·Shift+F10/ContextMenu·토글 버튼으로 메뉴를 열 때 Lexical `RangeSelection`을 복제해 명령 대상과 허용 항목을 보존한다. 메뉴의 DOM focus 이동 중에는 편집 선택 업데이트가 대상 기록을 덮어쓰지 않도록 한다.
- 명령 실행·Escape: 기존 노드 key 존재를 확인해 저장한 선택을 `discrete` editor update 안에서 복원한 뒤 기존 구조 명령을 실행한다. 완료 후 편집기에 focus를 반환한다. `Tab`·`Shift+Tab`은 메뉴 바깥의 다음/이전 focus 가능한 요소로 직접 이동한다.
- 회귀 (`tests/contextual-ui-browser.mjs`): 이전 h2 커서와 다른 섹션의 주석 포함 문단을 우클릭해 목록 삽입 위치를 검사하고 undo로 되돌린다. Escape의 실제 문단 커서 복원, Enter 명령 후 editor focus, 양방향 Tab의 실제 도착 요소를 확인한다. 기존 제목/노트 내용 보존도 계속 확인한다.
- 검토에서 발견한 진입 경로 간 open guard 불일치는 E086/M080에 기록하고 수정했다.
- 변경 커밋: `ad29937`, `dda34db`, `20418e9`, 회귀 `4513faf`, 오류·대책 `6e77276`/`c47b12d`.
- 판정: **코드 작성 및 자체 점검 완료 / 실행 검증 미완료**. 사용자 지시대로 배치 실행 때 `pnpm check` 및 `tests/contextual-ui-browser.mjs`, 관련 브라우저 전체·undo·명령·IME를 확인한다. CI 생략. P3.1.c/d 체크박스는 실제 결과 확인 후 갱신한다. 이 작업을 선행하여 테스트 페이지 UI 재구성을 진행하지 않는다.

## P3.1.c 스키마 기반 블록 메뉴·삽입 명령 연결 (일괄 검증 대기)

- 구현: `examples/editor/src/main.tsx` — 블록 메뉴에서 글머리표·번호 목록, 정의목록, 구분선, Epigraph, 섹션 출처, 인용문을 기존 `packages/lexical` 명령으로 연결했다. 최상위 섹션의 유효한 블록에서만 삽입 명령을 표시한다.
- 유효성: 선택 블록의 부모·자식 타입을 `NODE_SCHEMA`와 대조해 문단/h2/h3 변환 가능 여부를 각각 계산한다. 노트가 포함된 문단의 제목 변환이나 인용문→제목 변환은 숨기고, 기존 내용을 보존한다. 명령 측 검증은 그대로 유지한다.
- 회귀: `tests/contextual-ui-browser.mjs` — 노트 문단의 변환 항목 숨김, 목록·인용문 삽입 후 기존 제목 보존, 인용문에서 부적합한 변환 항목 숨김을 추가했다.
- 검증: **테스트/타입 검사 미실행**(사용자의 일괄 검증 지시). CI 생략. `P3.1.c`와 F06–F09 완료 체크는 하지 않는다.
- 후속: 실제 브라우저·타입 검사 배치 실행, 명령 거부/undo·redo/포커스와 각 삽입 유형의 roundtrip 확인, 마우스·키보드·스크린리더 수동 검증.
- 코드 커밋: `47a8107`, `e1d343c`; 브라우저 회귀: `a7bfe18`.

## P3.1.c/d 블록 메뉴 세로 방향 접근성 속성 (일괄 검증 대기)

- 블록 메뉴 `role=menu`에 `aria-orientation=vertical`을 명시해 기존 ArrowUp/ArrowDown 키 탐색과 의미를 일치시켰다.
- 실제 스크린리더 발표와 Tab 포커스 이동 등은 최종 일괄 검증에 남긴다. 테스트 미실행, CI 생략.

## P3.1.c 제목 레이블 h2/h3 양방향 회귀 (일괄 검증 대기)

- 기존 h3 변환 후 레이블 검증에 더해 h2 변환 직후 `블록 유형: 제목 h2` 표시를 확인하는 브라우저 assertion을 추가했다.
- 두 제목 수준의 표시를 함께 검증하지만 실행은 사용자 요청에 따라 보류한다. CI 생략.
- 후속 작업은 블록별 지원 변환 범위 및 메뉴 접근성 개선이며 P3.1.c 완료로 표시하지 않는다.

## P3.1.c/d 키보드 컨텍스트 메뉴 대상 영역 제한 (일괄 검증 대기)

- Shift+F10/ContextMenu 키 진입 시 이벤트 대상의 표·그림·주석 편집기·비편집 DOM을 확인해 네이티브 메뉴를 가로채지 않도록 우클릭 경로와 동일한 제외 조건을 적용했다.
- 실제 키보드 이벤트 대상과 Lexical 선택이 어긋나는 경우를 후속 브라우저 회귀에서 확인해야 한다.
- E080–E085 및 M073–M078 기록을 재점검했다. 사용자 지시에 따라 테스트는 일괄 실행하고 CI는 생략한다.

## P3.1.d Tab 포커스 잔류 회귀 보강 (일괄 검증 대기)

- `tests/contextual-ui-browser.mjs`에서 Tab/Shift+Tab으로 메뉴를 닫은 뒤 비표시 메뉴 항목이 활성 요소로 남지 않는지 추가 확인한다.
- 정확한 다음 포커스 대상과 스크린리더 수동 검증은 별도로 남긴다.
- 실행 테스트는 사용자 지시에 따라 누적 후 일괄 수행한다. CI 생략. P3.1.d 완료 체크는 하지 않는다.

## P3.1.c Tab/Shift+Tab 종료 브라우저 회귀 추가 (일괄 검증 대기)

- `tests/contextual-ui-browser.mjs`에 우클릭 메뉴의 Tab/Shift+Tab 종료와 floating 상태 제거를 확인하는 시나리오를 추가했다.
- 이 시나리오는 메뉴 닫힘만 검증하며, 다음 포커스 대상의 정확한 순서는 별도 검증이 필요하다.
- 사용자 지시에 따라 실행은 최종 일괄 검증 때 수행한다. CI 생략.

## P3.1.c 컨텍스트 메뉴 Tab 종료 (일괄 검증 대기)

- 열린 블록 메뉴에서 Tab/Shift+Tab을 누르면 메뉴 상태와 floating 좌표를 닫되 기본 포커스 이동은 허용한다.
- Escape의 편집기 포커스 복원, 화살표/Home/End 탐색과 동작을 구분했다.
- 브라우저 포커스 순서와 접근성 회귀는 일괄 테스트 때 확인한다. CI 생략.

## P3.1.c visualViewport 크기 기반 메뉴 제한 (일괄 검증 대기)

- 메뉴가 열린 상태에서 visualViewport의 너비/높이에 맞춰 floating 메뉴의 inline maxWidth/maxHeight를 지정하고, 실제 bounding rect를 다시 읽어 좌표를 보정한다.
- 효과 정리(cleanup) 시 inline 최대 크기를 해제한다. 극단적으로 작은 viewport에서 메뉴 내용이 잘릴 수 있으므로 실제 모바일 키보드·줌·스크롤 검증이 필요하다.
- 사용자 요청에 따라 실행 테스트는 일괄 수행하며 CI는 생략한다.

## P3.1.c 작은 화면 블록 메뉴 높이 및 ARIA CSS 정합성 (일괄 검증 대기)

- 메뉴의 실제 `role=menu`와 CSS의 기존 `role=group` 불일치를 수정했다.
- floating 메뉴에 `max-height:calc(100dvh - 16px)`, `overflow-y:auto`, `overscroll-behavior:contain`을 적용해 짧은 화면에서 내부 스크롤을 허용한다.
- visualViewport 높이와 CSS 동적 viewport 높이는 모바일 키보드/확대 시 다를 수 있으므로 실제 단말 검증을 남긴다.
- 사용자 요청대로 테스트 실행은 누적 후 일괄 수행하고 CI는 생략한다.

## P3.1.c visualViewport 가시 영역 좌표 보정 (일괄 검증 대기)

- 열린 블록 메뉴의 경계 보정에 visualViewport offsetLeft/offsetTop/width/height를 적용했다. API 미지원 환경에서는 기존 window 크기로 대체한다.
- 좁은 visualViewport가 메뉴 자체보다 작을 때 완전한 내부 배치는 불가능하므로 메뉴 크기/스크롤 전략은 후속 검토한다.
- 실제 모바일 키보드, 확대·이동 및 브라우저 회귀는 미실행이다. 사용자 요청대로 최종 일괄 검증하고 CI는 생략한다.

## P3.1.c 모바일 visualViewport 이벤트 대응 (일괄 검증 대기)

- 메뉴가 열린 동안 visualViewport resize/scroll을 수신해 위치 재계산을 요청하며 언마운트 시 리스너를 해제한다.
- 현재 좌표 보정은 여전히 window.innerWidth/innerHeight를 기준으로 한다. visualViewport.offsetLeft/offsetTop/width/height를 반영한 실제 모바일 키보드·확대 배치는 아직 보장하지 않는다.
- 사용자 지시에 따라 테스트 실행은 최종 일괄 검증 때 수행하고 CI는 생략한다.

## P3.1.c 스크롤 시 컨텍스트 메뉴 화면 경계 보정 (일괄 검증 대기)

- 열린 블록 메뉴가 window 및 중첩 스크롤 이벤트에서 실제 크기를 기준으로 viewport 경계를 다시 확인하도록 capture scroll listener를 추가했다. 종료 시 listener를 해제한다.
- 사용자가 요청한 일괄 검증 정책에 따라 이번 변경은 실행 테스트하지 않았다. 추후 nested scroll·375px viewport·포커스 유지 회귀와 함께 검증한다. CI 생략.

## P3.1.c 제목 수준 레이블 구분 (일괄 검증 대기)

- 블록 컨텍스트 메뉴가 HeadingNode의 h2/h3 태그를 읽어 현재 제목 수준을 구분한다. `$isHeadingNode` 타입 판별을 사용한다.
- contextual 브라우저 회귀에 h3 변환 후 레이블 표시 검사를 추가했다.
- 사용자 요청에 따라 테스트 실행은 기능 구현 이후 일괄 수행한다. 이번 변경은 실행하지 않았으며 CI도 생략한다.

## P3.1.c 텍스트 블록 적격성 강화 (검증 대기)

- `canOpenBlockMenu`는 note/table/figure/image 조상을 배제하는 것에 더해 paragraph/heading/quote 조상이 있는 경우에만 메뉴를 허용한다.
- 직전 main85ac2c3 검증 통과 기록은 유지하되, 이후의 Escape 회귀 보강 및 본 구현 변경은 아직 재검증하지 않았다.
- 다음: 실제 비텍스트/표/주석 대상의 브라우저 회귀와 전체 contextual 테스트 실행. CI 생략.

## 2026-10-17 main 85ac2c3 일괄 테스트 결과 반영

- `docs/ERROR_PREVENTION.md`의 실행 기록에 따르면 main 85ac2c3에서 check 266개, Python 16개, browser 12개, package 4개, 실제 HTTP 왕복이 모두 통과했고 신규 실패는 없었다.
- 앞서 P3.1.c에 남긴 실행 대기 항목은 해당 커밋까지의 테스트 범위에서 해소된 것으로 기록한다. 다만 각 개별 시나리오의 독립 실행 로그는 본 문서에 없으므로 별도 확인이 필요한 경우 범위를 구분한다.
- 실제 IME, 다른 브라우저 및 스크린리더 접근성은 미검증으로 유지한다. CI 생략.

## P3.1.c 바깥 클릭 닫기 브라우저 회귀 추가 (실행 대기)

- 375px viewport에서 블록 메뉴를 연 뒤 외부 영역을 클릭하고 `role=menu` 소멸 및 floating class 제거를 검증하는 브라우저 테스트를 추가했다.
- 해당 테스트는 아직 실행하지 않았다. 실행 시 헤더 영역의 실제 클릭 가능성과 비동기 상태 전이를 확인한다.
- CI 생략. 기존 검증 통과 결과와 이번 변경의 실행 대기를 구분한다.

## P3.1.c 바깥 클릭 정리 및 375px 메뉴 회귀 (실행 대기)

- 외부 pointerdown으로 블록 메뉴를 닫을 때 열린 상태와 화면 좌표를 함께 초기화한다.
- `tests/contextual-ui-browser.mjs`: 375px viewport에서 우클릭 메뉴의 실제 bounding box와 Escape 닫기·편집기 포커스 복귀를 검사한다.
- 이번 변경 이후 테스트 실행은 아직 하지 않았다. 기존 테스트 통과 기록과 구분하며 CI 생략.

## P3.1.c 블록 메뉴 ARIA 의미 구조 (검증 대기)

- 블록 유형 트리거에 `aria-haspopup=menu`, 메뉴 컨테이너에 `role=menu`, 네 개 명령에 `role=menuitem`을 추가했다.
- `tests/contextual-ui-browser.mjs`의 role 기반 locator를 수정하고 네 개 menuitem 존재 검사를 추가했다.
- 이 변경 이후 실제 브라우저·스크린리더 검증은 아직 실행하지 않았다. CI 생략.

## P3.1.c 실제 메뉴 크기 기반 화면 경계 보정 (검증 대기)

- `examples/editor/src/main.tsx`: 열려 있는 블록 메뉴의 실제 DOM 크기를 측정하여 viewport 안으로 보정하고 resize 때 재계산한다.
- `tests/contextual-ui-browser.mjs`: 우클릭 메뉴 첫 버튼 포커스와 bounding box의 viewport 내 위치를 검사한다.
- 새 테스트는 아직 실행하지 않았다. 기존 통과 결과와 구분하며 CI는 생략한다.

## P3.1.c 블록 메뉴 Home/End 및 우클릭 포커스 회귀 추가 (실행 대기)

- `tests/contextual-ui-browser.mjs`: 키보드 메뉴의 End→Home→ArrowDown 이동, 우클릭 메뉴의 첫 버튼 포커스와 End→Home 이동 검사를 추가했다.
- 앞선 도구 차단 이후 작은 독립 커밋 두 건으로 재시도하여 반영했다. 테스트 실행 결과를 주장하지 않는다.
- 이전 검증 통과 결과는 해당 커밋 이전 기준이며 이번 테스트는 실행 대기. CI 생략.

## P3.1.c 블록 메뉴 공통 적격성 검사 (신규 변경 검증 대기)

- `canOpenBlockMenu`로 note/table/tablecell/tablerow/figure/image 노드 및 조상 노드 제한을 공통화했다. 선택 변경 감시·마우스 우클릭·키보드 ContextMenu/Shift+F10 진입이 동일한 Lexical 검사 경로를 사용한다.
- 기존 실제 브라우저 테스트 통과 기록은 앞선 리비전의 결과다. 이번 변경 후 테스트는 실행하지 않았다. CSS 선택자에 의존하는 미디어 영역 예외도 유지한다.
- 다음: 해당 노드 타입과 실제 사용자 상호작용을 대상으로 회귀 테스트 추가, 키보드 메뉴 포커스·ARIA 점검. CI 생략.

## 2026-10-17 테스트 결과 인계 확인 및 P3.1.c 명령 범위 제한

- `docs/ERROR_LOG.md`와 `docs/ERROR_PREVENTION.md`에 기록된 다른 작업 세션의 일괄 검증 결과를 확인했다: check 266, Python 16, package 4, 기존 browser 11 + contextual 1, HTTP 왕복 통과. 이는 해당 기록 시점의 결과이며 이번 커밋 이후 재실행 결과는 아니다.
- E082 우클릭 DOM/Lexical selection 불일치 반례와 수정 검증 기록을 확인했다.
- `examples/editor/src/main.tsx`: 그림·표·주석·비편집 콘텐츠에서 블록 변환 메뉴가 기본 컨텍스트 메뉴를 가로채지 않도록 제한했다. 이 변경은 아직 미검증이다.
- 다음 검증: 메뉴 적용 범위 제한 회귀, 실제 IME, 브라우저/스크린리더 다양성. CI 생략.

## P3.1.c 메뉴 포커스 전환 시 표시 상태 보존 (검증 대기)

- 우클릭으로 Lexical caret을 만든 뒤 접힌 선택 영역인지 검사하고, 메뉴로 포커스가 이동해도 열려 있는 메뉴를 즉시 언마운트하지 않도록 수정했다.
- 실제 명령 실행 시 선택 영역 보존, 노트/그림/복합 블록에서의 적용 범위 및 브라우저별 동작은 아직 검증하지 않았다.
- 테스트 일괄 실행 대기, CI 생략. P3.1.c 완료 처리 보류.

## P3.1.c 우클릭 직후 선택 상태 경합 완화 (검증 대기)

- 우클릭 좌표로 DOM caret을 이동한 직후 Lexical의 이전 editorState selection을 재조회하여 메뉴를 거부하던 조건을 제거했다.
- DOM caret → Lexical selection 동기화 자체는 미검증이다. 우클릭 대상 블록의 실제 명령 적용, 포커스 및 노트 내부 차단은 브라우저 검증에서 확인해야 한다.
- 테스트는 마지막에 일괄 실행, CI 생략.

## P3.1.c 블록 메뉴 키보드 진입·이동 (검증 대기)

- 본문 커서 위치에서 ContextMenu 키 또는 Shift+F10으로 블록 메뉴를 열고 첫 번째 항목으로 포커스를 이동한다.
- 열린 메뉴에서 위/아래 화살표로 항목을 순환하며 Escape로 닫는다.
- 브라우저별 키 이벤트·스크린리더·Lexical selection 동기화 검증 미실행. 테스트는 마지막에 일괄 수행하고 CI는 생략한다.

## P3.1.c 우클릭 위치 caret 연결 (검증 대기)

- 우클릭 좌표에서 `caretPositionFromPoint` 또는 `caretRangeFromPoint`를 이용해 DOM caret 위치를 얻고 접힌 DOM 선택 영역으로 이동하는 코드를 추가했다.
- Lexical 내부 selection 동기화 및 선택 영역 변경 이벤트 순서, 노트/비텍스트 블록에서의 동작은 미검증이다. 명령 대상 일치가 확인되기 전에는 완료로 표시하지 않는다.
- 브라우저·키보드·모바일 테스트 최종 일괄 실행 대기, CI 생략.

## P3.1.c 블록 우클릭 메뉴 초안 (검증 대기)

- 편집기 본문 우클릭 시 기존 블록 변환 명령을 화면 좌표 기반 메뉴로 제공한다. 현재 블록 유형 레이블, Escape 및 외부 클릭 닫기를 추가했다.
- 우클릭 위치의 실제 Lexical 선택/블록을 동기화하는 작업은 아직 남았다. 현재 명령은 편집기의 기존 커서 위치를 기준으로 실행될 수 있으므로 완료 처리하지 않는다.
- 키보드 컨텍스트 메뉴 키, 메뉴 포커스, 다중 블록 선택, 모바일 및 화면 경계 검증 미실행. CI 생략.

## P3.1.c 블록 컨텍스트 메뉴 초안 (검증 대기)

- 편집기 본문의 접힌 선택 영역에 한해 블록 유형 메뉴를 표시한다. 문단/h2/h3 변환과 인용문 삽입을 기존 명령으로 연결했다.
- 주석 내부에서는 메뉴를 숨긴다. 실제 우클릭/블록 위치 기반 메뉴, 현재 블록 타입 표시, 문맥별 가능한 명령 제한, 키보드 접근성 및 포커스 검증은 후속 작업이다.
- 테스트 미실행, CI 생략. 완료 체크하지 않는다.

## P3.1.b Floating Toolbar 키보드 진입 경로 (검증 대기)

- 선택 영역이 존재할 때 편집기에서 Alt+Shift+F를 누르면 Floating Toolbar의 첫 버튼으로 포커스를 옮기는 경로를 구현했다. 선택 없음, IME 조합 중, Escape로 닫힌 상태는 제외한다.
- 키보드 포커스 유지와 Escape 복귀는 실제 브라우저에서 검증하지 않았다. OS/브라우저 단축키 충돌, 스크린리더, 좁은 화면 및 블록 컨텍스트 메뉴는 후속 작업. 테스트 일괄 실행 대기, CI 생략.

## P3.1.b 좁은 화면 및 Escape 상태 보완 (검증 대기)

- 화면 너비에 따른 선택 영역 툴바의 수평 위치 계산을 수정했다. 400px 이하 화면에 수평 스크롤과 터치 버튼 최소 크기를 적용했다.
- Escape로 닫은 선택 영역에서 즉시 다시 표시되지 않도록 dismissal 상태를 도입했다. 선택이 해제되면 다시 표시 가능하다.
- 브라우저·IME·모바일 실기기 테스트 미실행. 컨텍스트 블록 메뉴, 키보드 접근 경로, 화면 경계 및 dismissal 상태는 최종 일괄 검증 대상. CI 생략.

## P3.1.b Floating Toolbar 경계·키보드 보완 (검증 대기)

- 화면 상단 선택 시 하단 배치, 수평 위치 제한, Escape 닫기 및 편집기 포커스 복귀를 구현했다.
- IME composition 이벤트 감지와 툴바 내부 키보드 포커스 중 선택 영역 갱신 억제를 추가했다.
- 실제 브라우저/접근성 테스트는 실행하지 않았다. 선택 보존·IME 이벤트 순서·좁은 화면·키보드 열기 경로·블록 메뉴는 여전히 검증/구현 대상이다. CI 생략.

## P3.1.b 선택 영역 Floating Toolbar 초안 (구현·검증 대기)

- `examples/editor/src/main.tsx`: 선택 영역이 비어 있지 않고 편집기 내부이며 IME 조합 중이 아닐 때 `SelectionToolbar`를 렌더링한다. 공통 `INLINE_ACTIONS`를 재사용해 여섯 가지 인라인 서식을 제공한다. selectionchange, editor update, scroll, resize에서 위치를 갱신한다.
- `examples/editor/src/style.css`: 화면 고정 위치, 다크 모드, 수평 스크롤 및 버튼 최소 크기를 추가했다.
- 아직 실제 브라우저 테스트 미실행. 키보드만으로 접근, 화면 경계, 포커스 보존, note 문맥, 모바일 터치, 블록 컨텍스트 메뉴는 후속 검증·구현 대상. CI 생략.

## P3.1.a 인라인 명령 목록 통합 (검증 대기)

- `examples/editor/src/main.tsx`: underline/strikethrough/highlight 아이콘 전환 및 6개 인라인 서식의 `INLINE_ACTIONS` 공통 목록 도입. 공통 목록은 향후 Floating Toolbar가 재사용할 기준이다.
- Floating Toolbar, 블록 메뉴, 플랫폼별 키 바인딩은 미구현. 실행 검증은 최종 일괄 수행하며 CI는 생략한다.

## P3.1.a 단축키 안내 및 타입 정리 (검증 대기)

- `examples/editor/src/main.tsx`: `MouseEvent` 타입을 직접 import하여 React namespace 참조를 제거하고, 일반 서식/이력 명령의 툴팁 단축키 안내를 추가했다.
- 단축키 안내는 명령 등록이나 플랫폼별 실제 키 매핑을 보장하지 않는다. P3.1.a 명령 레지스트리와 P3.1.b–d 컨텍스트 UI는 미완료. 테스트 미실행, CI 생략.

## P3.1 아이콘 중심 툴바 2차 전환 (일괄 검증 대기)

- `examples/editor/src/main.tsx`: 목록(글머리표/번호), 정의목록, sidenote/marginnote, 인용문 attribution 및 섹션 cite 버튼을 `IconButton`으로 전환. 기존 명령·접근성 이름을 유지했다.
- SVG 아이콘은 임시 내부 경로를 사용한다. Lucide 일괄 도입, 단축키 레지스트리, 툴바 그룹 및 테스트 실행은 후속 작업이다. CI 생략.

## P3.1 아이콘 중심 툴바 1차 전환 (일괄 검증 대기)

- `examples/editor/src/main.tsx`: 공통 SVG `ToolbarIcon`·`IconButton` 도입. 굵게·기울임·코드·구분선·실행 취소·다시 실행 및 인용문·Epigraph·섹션 출처를 아이콘 버튼으로 변경. 접근성 이름과 title 툴팁을 유지하여 기존 Playwright 버튼 이름 검색과 호환하도록 작성.
- 전체 F01–F19 아이콘, 단축키 레지스트리, 메뉴 구조는 아직 미완료. 현재 아이콘은 로컬 SVG이며 Lucide 패키지 적용은 후속 결정 사항이다. 테스트 미실행, CI 생략.

## P2.2.c F08–F09 실제 편집기 통합 회귀 (일괄 검증 대기)

- `tests/section-commands-browser.mjs`: 인용문 삽입 → 출처 추가 → quote/attribution/cite JSON 확인 → HTML blockquote/footer/cite 확인 → undo; epigraph 삽입 → epigraph/quote JSON 확인 → 발행 class 확인 → undo 회귀 추가.
- 기존 섹션 불변성도 검사한다. 사용자 지시에 따라 Playwright 테스트는 아직 실행하지 않았으며 F08–F09 검증 완료로 표시하지 않는다. CI 생략.

## P2.2.c F07 섹션 문헌 실제 편집기 회귀 추가 (일괄 검증 대기)

- `tests/section-commands-browser.mjs`: React 툴바에서 섹션 출처 → 섹션 문헌 삽입 후 Lexical JSON의 footer/cite 구조, 다른 섹션 불변성, 독립 렌더러의 HTML footer/cite 및 undo 복귀 검사 추가.
- 사용자 방침에 따라 Playwright 실행은 아직 하지 않았고, 테스트 통과·F07 완료 판정은 보류한다. CI는 생략한다.

## P2.2.c F07 섹션 문헌 저장·복원·발행 회귀 (일괄 검증 대기)

- `packages/lexical/test/quotation-commands.test.mjs`: 문헌 인용 추가 후 Lexical JSON 직렬화, 새 headless editor에서 복원, 원래 본문·footer/cite 구조 보존 확인.
- `packages/render/test/render.test.mjs`: section footer 안 cite가 `<footer>…<cite>…</cite></footer>`로 발행되고 입력 문서가 변경되지 않는지 확인.
- 두 테스트 모두 코드만 추가했다. 사용자 방침에 따라 테스트 실행 및 완료 판정은 마지막 통합 검증으로 보류하며 CI는 생략한다.

## P2.2.c F07 섹션 문헌 UI 연결 (일괄 테스트 대기)

- `examples/editor/src/main.tsx`: `APPEND_TUFTE_SECTION_CITE_COMMAND`를 import하고 `섹션 문헌 추가` 툴바 버튼 연결. 기존 `인용문 출처 추가` 버튼과 별도로 제공한다.
- 앞선 GitHub 수정 차단 후 재시도하여 커밋 `e6aff7f` 반영. 사용자 지시에 따라 테스트는 마지막에 일괄 실행하며 UI 동작 확인은 아직 수행하지 않았다. CI 생략.

## P2.2.c F07 섹션 출처 cite 명령 (일괄 검증 대기)

- `quotationCommands.ts`: `APPEND_TUFTE_SECTION_CITE_COMMAND` 추가. 최상위 섹션의 `tufte-section-footer` 내부 선택만 허용하며, 기존 `tufte-cite`가 있으면 거부하고 스키마를 확인한 뒤 인용 출처를 추가한다.
- `index.ts`: 공개 명령 export. `quotation-commands.test.mjs`: 정상 삽입·직렬화·중복 거부 원자성 회귀 추가.
- 사용자 요청에 따라 단위·브라우저 테스트 실행은 마지막 통합 검증까지 보류한다. 구현 완료와 검증 완료를 구분하고 F07/P2.2.c 체크는 아직 열어 둔다. CI 생략.

## P2.2.c F08–F09 삽입 대상 스키마 검증 강화 (일괄 테스트 대기)

- `packages/lexical/src/quotationCommands.ts`: 삽입 기준 블록의 허용 여부뿐 아니라 요청한 `quote`/`tufte-epigraph`/`tufte-section-footer`가 `tufte-section`의 허용 자식인지 확인한 후 삽입하도록 변경.
- 기존 F07 구분선과 같은 사전 검증 원칙 적용. 사용자 요청에 따라 빌드·단위·브라우저 테스트는 후속 통합 검증에서 일괄 실행하며 현재 통과를 주장하지 않는다. CI 생략.

## P2.2.c F08 중복 출처 방지 회귀 (일괄 검증 대기)

- `quotation-commands.test.mjs`: quote에 attribution/cite를 추가한 후 같은 quote에서 재삽입을 시도하면 진단을 반환하고 JSON이 바뀌지 않는지 검사.
- 사용자의 일괄 테스트 방침에 따라 이 테스트는 실행하지 않았다. P2.2.c/F08 체크는 검증 전까지 미완료, CI는 생략.

## P2.2.c F09 복수 Epigraph 보존 회귀 (일괄 테스트 대기)

- `packages/lexical/test/quotation-commands.test.mjs`: 한 섹션에 epigraph 두 개를 순차 삽입해 원래 본문과 첫 번째 인용 묶음이 보존되고 두 묶음이 각각 `tufte-epigraph > quote`로 직렬화되는지 확인하는 회귀 추가.
- 사용자 결정: **테스트는 기능 구현 후 한 번에 실행**. 개별 작업마다 DNS·pnpm 환경 점검을 반복하지 않고 구현/회귀 코드를 계속 작성한다. 테스트 코드는 작성했으나 실행하지 않았고, F07–F09 및 P2.2.c 완료 체크는 일괄 검증 전까지 유지한다. CI는 생략한다.

## F07 브라우저 데이터 보존 검증 강화

- `tests/section-commands-browser.mjs`: 실제 React 편집기에서 구분선 삽입 후 이전 섹션 JSON과 기존 본문 블록 JSON이 변경되지 않았는지 검증하는 단언 추가. 삽입·발행·undo/redo 경로는 유지.
- 현재 컨테이너 재확인: Node 22.16.0, checkout/pnpm 없음, `git ls-remote`는 GitHub DNS 조회 실패. 테스트를 실행하지 않았으며 F07 gate 미완료. CI는 생략.

## F07 다중 섹션 회귀 및 검증 순서

- 다중 섹션에서 선택된 섹션에만 구분선이 삽입되고 앞 섹션의 JSON은 불변인지 검사하는 테스트 추가.
- 실제 로컬 확인: `git ls-remote`는 `Could not resolve host: github.com`으로 실패했고 작업 컨테이너에 checkout 및 pnpm이 없다. 이 환경에서 새 코드를 실행하지 못했다.
- 실행 가능 환경에서 저장소 루트 기준 `pnpm install --frozen-lockfile` → `pnpm build` → `pnpm --filter @lexical-tufte/lexical test` → `pnpm --filter @lexical-tufte/render test` → `node tests/section-commands-browser.mjs` → `pnpm check` → `pnpm test:browser` 순서로 검증. 실패하면 ERROR_LOG/ERROR_PREVENTION에 원인과 재발 대책 기록.
- CI는 생략한다. 새 테스트의 실행 성공 및 F07 완료 판정은 아직 보류.

## F07 JSON 복원 테스트의 commit 경계 보완

- `quotation-commands.test.mjs`: `setEditorState(parseEditorState(...))` 뒤 `await flush()`를 추가해 비동기 상태 반영 이전에 JSON을 비교하지 않도록 수정했다. 이전 상태를 검증하는 가짜 성공/실패를 피하기 위한 테스트 수정이다.
- 실제 실행 환경 재점검: Node v22.16.0, pnpm 없음, GitHub DNS 해석 실패. 새 변경의 `pnpm check` 및 Playwright 테스트는 미실행이다. CI 생략. F07 완료 gate는 여전히 보류.

## F07 스키마 경계 강화 및 실행 환경 재확인

- `quotationCommands.ts`: 구분선 삽입 기준 블록이 `tufte-section`의 허용 child type인지도 검사하도록 강화. 기존 구현의 누락된 사전 조건을 수정했다.
- 2026-10-17 실행 컨테이너에서 `git ls-remote https://github.com/yunskim/lexical-tufte-css.git HEAD`를 실제 재시도했으나 `Could not resolve host: github.com` 발생. Node 22.16.0 및 npm 10.9.2는 있으나 pnpm/checkout 부재. 따라서 `pnpm check`/브라우저 검증 미실행.
- GitHub 커넥터로 코드만 반영. CI는 생략하며, 검증 성공·F07 완료 판정은 보류한다.

## F07 노트 경계·명령 생명주기 회귀 추가

- `quotation-commands.test.mjs`: 노트 내부 삽입 거부 시 원본 JSON·노트 ID 보존, unregister 후 명령이 처리되지 않는지 검증하는 테스트 추가.
- 현재 실행 환경에서 GitHub DNS 해석 실패를 다시 확인했으며 pnpm 및 checkout이 없어 테스트를 실행하지 못했다. 이전 검증 성공을 새 변경의 통과로 재사용하지 않는다. CI 생략 유지.
- 다음 실행 가능 환경에서 `pnpm check`, `pnpm test:browser` 및 신규 F07 테스트를 실행하고 실패 기록·대책을 갱신한다. F07 gate 미완료.

## F07 검증 준비 점검 — 실행 환경 제한

- `packages/render/test/render.test.mjs`: 발행 HTML의 문단 내부 래퍼를 고정하지 않고 `before-rule → <hr> → after-rule` 순서로 검사하도록 수정. 렌더러가 인라인 텍스트를 감싸는 기존 계약을 고려했다.
- 실행 환경에서 `git ls-remote https://github.com/yunskim/lexical-tufte-css.git HEAD`는 DNS 해석 실패(`Could not resolve host: github.com`). 로컬 checkout과 pnpm 설치도 없어 이번 턴 `pnpm check`/Playwright를 실행할 수 없었다. **검증 통과로 기록하지 않는다.** GitHub 커넥터로 소스 변경·커밋만 수행했다.
- 다음: 네트워크/checkout 및 Node/pnpm/Chromium이 준비된 실행 환경에서 `pnpm check`, `pnpm test:browser` 실행 후 F07 gate 판단. CI는 사용자 지시에 따라 생략.

## P2.2.c F07 실제 편집기 통합 회귀 추가

- `tests/section-commands-browser.mjs`: 실제 툴바 `구분선 삽입` → React DOM `<hr>` → JSON `horizontalrule` → 독립 발행 HTML `<hr>` → undo/redo → 기존 문서 복귀를 기존 P2.2.a 흐름에 연결.
- 구분선 이후 기존 노트·저장/불러오기 회귀를 계속 수행하도록 원상 복귀한다.
- **이번 변경의 브라우저 테스트는 실행하지 않았다.** 성공 여부·F07 완료 판정은 보류한다. 다음: `pnpm build`, `node tests/section-commands-browser.mjs`, 전체 관련 회귀 및 실패 시 ERROR_LOG/ERROR_PREVENTION 갱신.

## P2.2.c F07 JSON 복원·History 회귀 추가

- `quotation-commands.test.mjs`에 공식 History 등록 후 구분선 삽입/undo/redo 및 새 headless editor의 JSON 복원 동등성 검사 추가.
- 기존 정상 삽입·거부 회귀와 함께 F07 구조 보존 검증 범위를 확장했다.
- **테스트 코드는 작성했으나 이번 턴에 실행하지 않았다.** 타입/빌드/HTML 발행/React UI 연결 및 브라우저 검증은 미완료. F07 전체 체크 유지.

## P2.2.c F07 구분선 명령 회귀 추가

- `packages/lexical/test/quotation-commands.test.mjs`: 섹션 안 구분선 삽입 후 기존 문단 보존 및 JSON `horizontalrule` 노드 검증, 섹션 밖 선택에서 원자적 거부·진단 검증.
- 명령은 공개 API에 연결되어 있다. **이번 추가 코드의 테스트/타입 검사/브라우저 검증은 실행하지 않았으며 F07 완료 판정은 보류**한다.
- 다음: 실제 HistoryPlugin undo/redo 및 발행 HTML 통합, React 툴바 명령 연결 검증.

## 2026-10-17 P2.2.c 구분선 명령 추가 (검증 대기)

- `packages/lexical/src/quotationCommands.ts`: `INSERT_TUFTE_HORIZONTAL_RULE_COMMAND` 추가. 선택·조합·섹션 경계 검증 후 공식 Lexical HorizontalRuleNode 삽입, history 경계 표시.
- `packages/lexical/src/index.ts`: 공개 명령 export 추가.
- 이번 변경은 아직 타입 검사·빌드·단위/브라우저 테스트를 실행하지 않았다. F07 완료 판정 보류. 다음 단계: 명령 회귀·UI 연결·F07–F09 통합 검증.

# 진행 기록

## 2026-10-17 20:36 요청 — 메뉴 후속 검증 완료

- main85ac2c3 별도 worktree frozen/check266개/pytest16개/package4개/기존browser11개+contextual1개/실제TS→Python HTTP 왕복 모두 통과. CI 없음.
- 초점 이동·Home/End·ARIA role·실제 viewport 경계·외부 클릭 닫힘 회귀 확인. 코드/테스트 수정이나 새 실패 없이 검증 완료.
- [최신 보고서](archive/VERIFICATION_MENU_2026-10-17.ko.md)의 증거 범위에 한정. 전체 F표/P2–P7 및 운영/접근성 미완료는 유지.

## 2026-10-17 구분선·출처·컨텍스트 UI 검증

- 최종 기존browser11개 및 추가contextual1개 통과로 이번 검증 작업 종료. E085 focus readiness와 M078을 추가하고 미검증 race 범위를 보고서에 남김.

- main d53d7eb 추가 작업을 별도 worktree에서 검증. check266개(실패/skip0), package4개, Python16개, 실제 TS→Python HTTP→SQLite 통과.
- 신규 contextual 브라우저 검사를 추가해 선택 toolbar·키보드 메뉴·375px 배치 및 우클릭 실제 선택을 검증. 우클릭이 이전 블록을 바꾸는 제품 오류 수정.
- E080–E084/M073–M077에 wrapper 가정·중복 selector·우클릭 선택·검사 격리·인계 테스트 구문/위치 가정을 기록하고 반영.
- 최종 browser 결과 및 남은 gate는 [UI 검증 보고서](archive/VERIFICATION_CONTEXT_UI_2026-10-17.ko.md)를 따른다. CI 생략, 전체 P2–P7/F표 완료는 아님.

## 2026-10-17 Recovery HTTP 추가 검증 종료

- main5fb4d20에서 frozen/check253개/browser11개/package4개, Python 격리 설치/pytest16개 및 실제 TS→Python HTTP→SQLite 왕복 통과. CI 생략.
- E076 SQL all 타입/E077 Python 모듈 설치/E078 middleware 본문 유실을 수정하고 M069–M071 반영. 실행 버전 constraints와 재현 명령 기록.
- [후속 검증 보고서](archive/VERIFICATION_RECOVERY_HTTP_2026-10-17.ko.md)의 체크리스트로 이번 검증 작업 종료. 운영 인증 제공자·배포·원격 복구 UI 및 P2–P7 전체 gate는 계속 미완료.

## 2026-10-17 최신 저장소 검증 작업 종료

- main038e551의 새 clone에서 frozen 설치, check237개(실패/skip0), browser11개, package4개 소비 검사, diff 검사 통과. CI 없음.
- 복구본 타입 술어, 복수 status selector, 최초 폰트 paint 대기를 수정. E072–E075/M066–M068/M058 기록·반영.
- 추가 recovery browser로 조기 pagehide flush·탭 격리·손상 JSON 실제 다운로드·삭제 취소/확인 검증.
- [최신 검증 보고서](archive/VERIFICATION_2026-10-17.ko.md)의 체크리스트로 이번 검증 작업을 닫는다. P2–P7/figure UI 전체 gate·OS IME·한국어 fallback 등은 미완료로 유지한다.

## P0 — 완료 (2026-10-16)

| ID | 결과 | 증거 |
| --- | --- | --- |
| P0.5 | 완료 | Lexical/@lexical 0.52.0 exact versions, peer-compatible versions, pnpm-lock.yaml, docs/DEPENDENCIES.md |
| P0.6 | 완료 | pnpm workspace, strict TS, policy lint, build/typecheck scripts, GPL package metadata, THIRD_PARTY_NOTICES.md와 licenses/ |
| P0.7 | 완료 | 고정 upstream CSS, SHA-256 inventory, 72개 규칙·2개 media context, F항목 연결, 재생성/차이 검사 script |

검증 환경: Node 24.19.0, pnpm 11.25.0.

- `pnpm install --frozen-lockfile`: 통과.
- `pnpm check`: 정책 lint / inventory / typecheck / build 모두 통과.
- headless Lexical 수동 smoke: 한글 문단 생성→JSON 직렬화→parse→setEditorState 통과.
- CSS inventory 72개 규칙에 미분류 selector 없음. ImageQuilts·여백 그림·복수 article은 조합 기능으로 별도 추적.

아직 폰트 binary와 데모 이미지는 포함하지 않는다. 폰트 자산 release·checksum 확정과 실제 CSS 연결은 P4에서 수행한다. 실제 편집/렌더/모바일 fixture 검증은 후속 단계에서 수행하므로 F01–F22는 모두 미완료다. P0의 lint는 workspace 정책 검사이며 제품 소스 스타일 검사는 필요에 따라 확장한다.

다음: P1.1 문단 중간 note 편집 prototype, 이후 P1.2 선택/복사/이동/undo/IME 검증.

## P1.1 — 완료 (2026-10-16)

- `packages/lexical/src/NoteNode.ts`: 한 편집 상태에 저장되는 inline note prototype, 고유 ID/kind, JSON 복원, label/input/payload HTML 출력.
- `InlineImageNode.ts`: note 내부 phrasing image, 대체 텍스트, 명시적 URL 정책.
- `examples/editor`: 본문 중간 note 삽입, Alt+↓ 진입/Escape 복귀, 강조/코드/링크/그림 삽입, localStorage 저장·복원, JSON/HTML 확인.
- 원본 fixture.svg는 이 프로젝트에서 직접 작성한 단순 SVG 막대 그림이다.

검증:

- `pnpm check`: workspace 정책 검사·CSS inventory·타입 검사·빌드·headless 테스트 2개 통과.
- `node tests/note-browser.mjs`: Playwright 1.51.1 / Chromium 134 headless shell에서 통과. 브라우저 테스트가 자체 Vite 서버를 시작하고 종료한다.
- 브라우저 시나리오: 본문→노트 키보드 이동, 경계 입력, 링크·이미지·bold/italic/code, 중첩 삽입 거부, 본문 복귀, 새 노트 삽입, JSON 저장→페이지 재로드→복원 동일성, HTML label/input/span 인접 구조 및 런타임 오류 없음.
- 발견/수정: Lexical 0.52의 inline 경계 입력이 본문으로 빠지는 문제에 prototype beforeinput guard 적용. guard는 일반 insertText만 처리하며 한국어 IME는 아직 검증하지 않았다.

제한:

- P1.1은 단일 note 편집 모델의 prototype이다. nested editor와의 비교 결정은 P1.3에서 기록한다.
- 링크와 이미지 삽입 버튼은 고정 예제 값을 사용한다. URL/대체 텍스트 등 일반 속성 패널은 P3 대상이다.
- ID 재발급·복사/이동·삭제·split/merge·undo/redo·IME는 P1.2에서 별도 검증한다.
- 여러 article의 export namespace, HTML import, 전체 발행 renderer 및 모바일/접근성 검증은 후속 단계다.
- 한글 서체는 본명조/본고딕을 CSS에 지정했지만 웹폰트 binary 연결·검증은 P4 대상이다.
- F01–F22의 제품 기능 완료 체크는 유지하지 않는다. P1 gate 전체는 아직 미통과다.

다음 작업: P1.2.

오류·대책 점검: E001–E008 / M001–M007를 최초 전수 점검했다. 적용된 대책과 잔여 제한은 ERROR_PREVENTION.md에 기록했다. 다음 정기 점검은 P1.2 시작·완료 시 수행한다.

## P1.2 — prototype 완료 (2026-10-16)

작업 시작 시 E001–E008/M001–M007를 점검했다. 실패 3건(E009–E011)을 추가 기록하고 M008–M010을 실제 코드/테스트에 반영한 뒤 완료 전 점검했다.

변경:

- 노트 wrapper를 보존하는 내부 clipboard. 복사본은 새 ID, 같은 문서 내 잘라내기 이동은 기존 ID 유지. 노트 안에 노트 paste는 명시적으로 거부.
- plain 여러 줄 paste는 note 안 phrasing text/linebreak로 삽입. 블록 paste와 nested note를 조용히 평탄화하지 않는다.
- 프로그램 방식의 노트 경계 삽입 helper를 toolbar/paste에서 공유한다.
- 링크/이미지를 유지하는 note 분할·병합, 같은 속성의 분할 링크 병합 복원, sibling 단위 전체 note 이동. 구조 변경은 history push로 묶는다.
- note 내부 Enter는 linebreak. note 시작 Backspace/끝 Delete는 내용 유실 없이 본문으로 이동한다.
- 한글 composition 시작 위치를 보완하고 Lexical 기본 조합 처리를 사용한다. commit/cancel/undo/redo 후 임시 zero-width 표식이 JSON에 남지 않는지 검사한다.

검증: `pnpm check` 통과(정책/inventory/typecheck/build/단위 2개), `pnpm test:browser` 통과(P1.1 회귀 및 P1.2 15개 시나리오). 기준 환경은 Playwright 1.51.1 / Chromium 134 headless shell이다.

P1.2 브라우저 범위: rich copy/paste의 ID·링크·이미지, note 전체 delete/undo/redo, body split/merge, note 내부 Enter, 한글 시작점 commit/cancel, rich note split/merge/undo/redo, 전체 note move/undo/redo, cut/paste ID 유지, 한글 끝점 commit/표식 제거, multiline plain paste, nested paste 거부, 시작 Backspace, composition undo/redo, 끝 Delete.

제한: 한국어 입력 검증은 Chromium CDP composition 시뮬레이션이며 Windows/macOS/Linux/모바일의 실제 입력기·키 배열 검증을 대신하지 않는다. OS 실제 IME와 Firefox/WebKit은 P6 후속이다. 외부 Tufte HTML의 import 및 cross-namespace clipboard는 P2.4 대상이며 이번 완료 범위는 동일 namespace 내부 rich clipboard + plain text다. 드래그앤드롭 UX·임의 범위 편집의 전수 조합은 제품 단계에서 확장한다. P1 gate와 F01–F22는 아직 완료되지 않았다.

다음: P1.3 시작 전 E007/E009/E010/E011 및 M006/M008–M010을 다시 읽고 inline 모델의 경계 복잡성을 nested editor와 비교한다.

## P1.3 — 완료 (2026-10-16)

결정: [ADR-0001](adr/0001-note-editor-model.ko.md)에 따라 v1의 phrasing 주석은 단일 EditorState의 inline container를 유지한다. nested editor의 별도 state/selection과 명시적 shared history 지원을 고정 버전 소스·실험으로 확인했다. nested 전체 UI를 구현하지 않았다는 증거 범위를 명시했다.

- nested-comparison.test.mjs: child 수정이 부모 JSON/update/selection을 자동으로 바꾸지 않음, 명시적 shared history에서 editor 간 undo 가능함을 검증.
- 노트/여백 주석 모두 편집 DOM과 발행 DOM이 다름을 검사. export 전후 JSON 동일, label/input/span이 직계 형제로 인접하고 for/id 일치·unchecked 기본 상태를 검사.
- InlineImageNode.exportDOM이 편집용 contenteditable을 내보내던 E012를 기록하고 DOM 생성 경로를 분리. M011 회귀를 추가.
- 고정 upstream CSS를 실제 브라우저에 적용해 375px에서 sidenote/marginnote의 label 클릭→checkbox→payload 표시가 동작함을 검증. F20 전체 완료를 의미하지 않는다.

검증: `pnpm check` 통과(정책/inventory/typecheck/build/단위 4개), `pnpm test:browser` 통과(P1.1, P1.2 15개, P1.3 DOM). CI는 생략했다.

오류/대책 정기 점검: 작업 시작에 E001–E011/M001–M010 확인, 완료 전에 E001–E012/M001–M011을 점검하고 근거·잔여 위험을 갱신했다. 환경 제한과 OS 실제 IME·다른 브라우저·복수 article namespace는 후속 검증 대상으로 유지한다.

다음: P1.4 section/figure/caption/fullwidth/table 조합과 CSS direct-child 구조 검증. P1 gate와 F01–F22는 아직 미완료다.

## P1.4 — 완료 (2026-10-16)

작업 시작에 E001–E012/M001–M011을 점검했다. 상세 구조·측정 근거는 [LAYOUT_PROTOTYPE.ko.md](LAYOUT_PROTOTYPE.ko.md)에 기록한다.

- Section/Figure/Caption/TableLayout prototype 노드와 JSON 직렬화·복원 추가.
- 표의 row/cell/header/colgroup/tbody는 공식 @lexical/table 노드를 사용. body/fullwidth는 편집 래퍼를 제거해 section > table로, scroll은 div.table-wrapper > table로 발행.
- 예제에 ‘레이아웃 예제 불러오기’와 TablePlugin 연결. 실제 캡션·셀 키보드 편집 후 발행·저장·재읽기 검증.
- 별도로 작성한 기준 HTML과 생성 HTML에 고정 Tufte CSS를 적용하고 1440/761/760/759/375px 비교. 일반 본문·표의 55%→100%, 일반 그림 55%→90%, fullwidth 그림·표 90%, 캡션 float/max-width/margin 전환 확인.
- 줄바꿈 없는 긴 표는 wrapper에서만 수평 overflow. 문서 전체 가로 넘침 없음.

검증: `pnpm check` 통과(정책/inventory/typecheck/build/단위 6개), `pnpm test:browser`의 P1.1/P1.2/P1.3/P1.4 전체 통과. `pnpm install --frozen-lockfile`도 최종 lockfile 기준 통과. CI는 생략.

오류/대책 완료 점검: E013 DOM 타입, E014 실패한 빌드 뒤 후속 검사 실행, E015 잘못된 overflow fixture를 기록하고 M012/M013을 코드·테스트·실행 규약에 반영했다. M003의 실행 순서 규약을 실제 ad-hoc shell에도 적용하도록 강화했다. Vite 편집기 chunk 경고 W001은 511.80kB(gzip 160.49kB) 기준으로 기록하고 P3/P6 후속 M014로 유지한다.

제한: 완성된 서버 렌더러가 아닌 브라우저 DOM export prototype과 독립 HTML의 비교다. 노드 삽입/속성 전환 일반 UI, 모든 구조 validation·HTML import·최종 폰트·다른 브라우저·접근성은 후속 작업이다. P1 gate와 F01–F22는 아직 미완료다.

다음: P1.5 시작 전 에러·대책 기록 점검 후 서버 렌더링/스키마 결정.

## P1.5 — 완료, P1 gate 통과 (2026-10-16)

- ADR-0002와 DOCUMENT_SCHEMA_V1.ko.md: canonical JSON envelope, 명시적 JSON import, 발행 API/진단, phrasing-only note 및 namespace 계약 확정.
- packages/render: DOM·Lexical·React runtime dependency 없는 validator/JSON parser/HTML renderer prototype. unknown node/version/property, 잘못된 자식/중첩/중복 note ID, URL/CSS, 예산 초과를 진단하고 전체 발행 차단. metadata/전체 노드 schema는 P2.1에 남긴다.
- fixtures/tufte/server-document.json과 생성 script: 두 note 종류, 서식/링크/그림, caption, body/fullwidth/scroll 조합을 같은 저장 문서로 검증.
- headless JSON roundtrip은 성공. DOM 없는 HTML export는 공식 오류로 거부. withDOM의 전역 복원은 확인했지만 고정 Happy DOM 자기 자신 replaceWith가 table을 제거하므로 현재 DOM adapter 발행은 미지원(E018). 이를 성공으로 보고하지 않고 독립 재현 테스트로 유지.
- tests/server-browser.mjs: 실제 Lexical 브라우저 export와 서버 출력의 구조·텍스트·노트·caption/table·CSS 폭 비율을 1440/761/760/759/375px에서 비교. JS 비활성 모바일 페이지에서 label 토글과 여러 article ID 격리 통과.

검증: frozen install, pnpm check(정책/CSS72규칙/타입/빌드/단위15개), pnpm test:browser(기존 P1.1–P1.4 회귀 + 서버 비교) 모두 통과. CI 없음. HTML byte 동일성·성능·전체 HTML conformance를 검증했다고 주장하지 않는다.

오류 점검: E016–E021과 M015–M020를 새 경로 테스트/실행 절차에 반영. E018은 순수 renderer로 완화했고 adapter 재검토는 P2.4. 이전 E004/E005의 브라우저 환경 제한, OS IME/P6, W001 편집기 511.76kB(gzip160.48kB)/P3·P6는 유지. 단계 전환 전 전체 기록을 점검했으며 fixture 함수 결과·JSON 값/메모리 상태의 비교 경계를 명시했다.

다음 작업: P2.1. 문서/노드 공유 schema·블로그 metadata·자산 참조 계약과 validator를 P1 prototype에서 확장한다. F01–F22의 전체 제품 완료 체크는 유지하지 않는다.

## P2.1 — 완료 (2026-10-16)

- packages/document: runtime dependency 없는 공유 계약. TufteDocument/AssetRef/PostMetadata/PostRecord 및 33개 노드 타입·동결 registry, validateDocument/parseDocument/validateMetadata/validatePostRecord 구현.
- 데이터 구조: h2/h3, Tufte inline class, 목록/정의목록, 인용/epigraph/cite/footer, 주석/그림/ImageQuilt/fullwidth/표/코드/embed 계약. 중첩·버전·알 수 없는 필드·허용 자식·중복 ID·직사각 표·노드/깊이/text/자산 한도 검사. 이 항목은 노드별 편집·HTML 변환 완료를 뜻하지 않는다.
- 자산: 선택적 assetId의 존재와 src/크기 일치, 양의 크기/byteLength, SHA-256 메타데이터 검사. 실제 파일 신뢰성·고아 자산 삭제 보호는 P5 후속.
- 메타데이터: NFC 한글 slug, tags/authors, 상태/revision, 달력 유효성·timezone·발행일 순서 검사. 저장 충돌·상태 전이·발행 snapshot은 P5 후속.
- render: 중복 정본 validator를 제거하고 공유 패키지에 의존. 구조 검증 이후 별도 profile.ts에서 구현 없는 노드/속성을 UNSUPPORTED_RENDER_*로 차단한다. 신규 계약 통과가 부분 HTML 발행으로 이어지지 않는 회귀 추가.
- packages/lexical/test/document-contract.test.mjs: 실제 공식 Heading/Quote/List/ListItem이 생성한 JSON과 validator 일치. 공식 ListItem의 paragraph 평탄화 방식에 맞춰 direct phrasing 계약으로 확정했다.

검증:

- pnpm check 통과: 정책 검사, CSS72규칙, 타입·빌드, 단위26개(document9+lexical9+render8).
- pnpm test:browser 전체 통과: P1.1–P1.4 편집 회귀, 서버/브라우저 출력의 5개 폭 비교, JS 비활성 모바일 토글/article ID 분리.
- document/dist를 임시 보존 위치로 옮긴 뒤 pnpm typecheck 통과. 공유 declaration을 선행 빌드하도록 루트 명령을 보강해 fresh 설치에서도 소비자 타입을 해석한다(M003).
- pnpm install --frozen-lockfile 및 git diff --check 통과. CI 없음.

오류·대책 점검: E022 자동 승인 거부 후 기존 작업을 보존하고 새 worktree에서 재개(M021). E023 재귀 alias 타입 실패를 interface 경계로 해결하고 소비자 검사까지 확인(M022). E001–E023/M001–M022 전수 점검, E018 고정 adapter 제한/P2.4, 환경·OS IME/P6, W001 번들 경고/P3·P6는 유지한다. 체크리스트 작업 시작·완료 및 단계 전환 점검 주기는 계속 적용한다.

다음: P2.2. F01–F09의 실제 노드·속성·command와 JSON 보존 및 renderer 지원을 구현한다. F01–F22의 전체 기능 완료 체크는 아직 하지 않는다.

## 2026-10-16 — P2.2 R01/R02 후속 점검

- 변경: InlineImageNode와 NoteNode가 document 패키지의 URL/식별자 검사를 재사용하고, 이미지의 assetId/width/height를 JSON에서 보존하도록 수정했다.
- 변경: lexical 패키지에 document workspace 의존성을 선언하고 lockfile을 갱신했다.
- 테스트 추가: note.test.mjs에 노트·이미지·링크의 JSON 왕복 사례와 잘못된 이미지/노트 입력 거부 사례를 추가했다.
- 검증: 미실행. 이 세션에서는 GitHub 직접 clone이 DNS 해석에 실패했고 pnpm 명령이 설치되어 있지 않다. pnpm check 및 브라우저 테스트 통과를 주장하지 않는다.
- R01/R02는 완료 처리하지 않는다. 다음: 검증 환경에서 install --frozen-lockfile, check, test:browser를 실행하고 결과를 기록한다.

## 2026-10-16 — R04 브라우저 회귀 보강

- tests/note-editing-browser.mjs: 노트 시작 경계에서 단일 키 입력이 정확히 한 번만 삽입되고 노트 JSON 내부에 남는 회귀 시나리오 추가.
- 기존 브라우저 시나리오: 복사/붙여넣기 시 noteId 충돌, cut/paste ID 유지, 한글 조합 시작/끝 및 취소 검사가 이미 존재함을 재확인.
- E024/M023의 실제 브라우저 검증은 미실행. 로컬 pnpm check/test:browser 및 OS별 IME 실행 증거가 없어 R04 체크리스트는 열어 둔다.
- 다음: 클립보드 내부 참조 형식 확정, ID 재발급 시 참조 갱신 정책 구현, 실제 브라우저 테스트 실행.


## 2026-10-16 — R04 노트 내부 참조 정책
- document v1 스키마 확인: tufte-note의 참조 가능한 필드는 noteId이며, noteId를 가리키는 별도 node reference 필드는 아직 없다. 일반 link.url은 noteId 참조가 아니라 독립 URL로 취급한다.
- clipboardNotes.ts는 원본 noteId→새 ID 배열을 반환하며, 동일 ID가 여러 번 붙여넣어지면 1:N 매핑이 된다. 이를 임의의 단일 참조 대상으로 해석하지 않는다.
- note.test.mjs에 잘라낸 중복 noteId 중 한 개만 기존 ID를 유지하는 검사와 외부 링크 URL이 노트 ID 재발급에 의해 변경되지 않는 검사를 추가했다.
- 향후 명시적 note reference 필드 도입 시에는 1:N 매핑의 대상이 모호한 경우 실패 진단 또는 사용자 선택을 요구하고, 참조와 정의를 같은 트랜잭션에서 변경한다.
- 테스트 실행 증거 없음. R04 완료 체크 보류.

## 2026-10-16 — R06 note HTML ID 충돌 방지 (구현, 실행 검증 대기)

- packages/render/src/index.ts: 기존 `prefix-note-noteId` 연결은 prefix/noteId 경계가 모호하므로 `tufte-{prefix.length}-{prefix}-{noteId}`로 변경. label.for와 input.id는 같은 값을 사용.
- packages/render/test/render.test.mjs: 기존 ID 기대값 갱신, `prefix=a-b,noteId=c`와 `prefix=a,noteId=b-c` 충돌 회귀 fixture 추가.
- 브라우저·단위 테스트 실행 불가(E025). R06은 완료 체크하지 않는다. HTML ID 형식은 프로토타입 공개 계약이 아니며 변경 영향은 P4 발행 호환성 검증 시 재확인.

## 2026-10-16 — R07 CSP-friendly 발행 스타일 (코드 반영, 검증 대기)

- packages/render/src/index.ts: 텍스트 pre-wrap, 문단 정렬, article counter-reset 인라인 style 속성을 scoped CSS class로 전환.
- packages/render/styles.css: .tufte-article 범위의 스타일 규칙 추가. packages/render/package.json의 ./styles.css export와 배포 files 목록에 등록.
- packages/render/test/render.test.mjs: 발행 HTML style 속성 부재, CSS 규칙 존재를 검사하는 테스트 추가.
- 별도 CSS를 실제 호스트에서 로드해야 동일한 시각 효과가 유지된다. CSP style-src 'self' 정책에서의 브라우저 실행과 Tufte 원본 CSS 우선순위 검증은 미실행(E025). R07 체크 보류.

## 2026-10-16 — R08 typed render tree 착수

- packages/render/src/tree.ts: 제한된 HTML tag/attribute를 표현하는 RenderElement, element(), serializeHTML() 도입. 텍스트·속성 escape를 직렬화 단계로 통합.
- packages/render/src/index.ts: 기존 escapeHTML을 serializer에서 재사용하고 article envelope를 typed tree로 구성. 하위 노드 렌더러는 아직 문자열 adapter이므로 R08 미완료.
- packages/render/test/tree.test.mjs: text/attribute escaping, 허용되지 않은 태그·속성, void element 자식 거부 검증 코드 추가.
- 테스트 실행 증거 없음(E025). 다음 단계에서 모든 render switch case를 tree로 전환하고 문자열 replace 기반 table fullwidth를 제거한다.

## 2026-10-16 — R08 typed render tree 전체 노드 전환

- packages/render/src/index.ts: 지원 중인 root/section/paragraph/text/linebreak/link/image/note/figure/caption/table-layout/table/row/cell 모두 RenderChild[] 생성 방식으로 이전. article envelope와 본문을 하나의 typed tree로 구성해 serializeHTML 한 번으로 출력.
- table-layout fullwidth는 문자열 replace가 아닌 table element의 class 속성 갱신으로 처리. HTML 문자열 어댑터 제거.
- 기존 render.test.mjs와 tree.test.mjs의 실제 실행은 E025 환경 차단으로 미검증. 구조적 전환은 반영되었지만 R08 완료 체크는 테스트 통과 후 진행.

## 2026-10-16 — R09 표 header 구조 개선

- packages/render/src/index.ts: table의 선행 연속 열 머리글 행(모든 cell.headerState=1)을 thead로 묶고 나머지 행을 tbody에 배치. th scope=col/row는 유지.
- packages/render/src/tree.ts: thead를 typed tree 허용 태그에 추가.
- packages/render/test/render.test.mjs: thead/tbody 경계 및 혼합 머리글 행이 tbody에 남는 회귀 검사 추가. fixture의 첫 행은 headerState=[1,1], 두 번째 행은 [0,0] 확인.
- 실제 실행 검증 미완료(E025), R09 체크 보류. headerState 조합의 세부 정책 및 접근성 검증은 추후 보강.

## 2026-10-16 — R10 text format 의미론 및 회귀 준비

- docs/TEXT_FORMAT_R10.ko.md: underline(8), strikethrough(4), mark(128)의 허용 위치·HTML 의미·조합·링크와의 독립성·스타일/CSP 경계 정의. Tufte 고유 기능이 아닌 HTML 편집 확장으로 구분.
- packages/render/test/render.test.mjs: 각 비트 및 복합 비트의 HTML 태그 중첩 회귀 검사 추가.
- 실제 pnpm 테스트와 Lexical 편집기 선택/IME/undo 검증 미실행(E025). R10 체크 보류.

## 2026-10-16 — R11/R12 진행 기록

- R11: docs/PUBLICATION_LIFECYCLE_R11.ko.md에서 초안·불변 공개 스냅샷 분리, 최초 발행 시각, publishedRevision, 원자적 공개 포인터 전환을 정의했다. 실제 저장 구현과 테스트는 미완료.
- R12: packages/document/src/storageKeys.ts에 ID 기반 상대 저장 경로, Windows 예약 장치명 차단, slug 대소문자 충돌 키를 구현했다. test/storage-keys.test.mjs와 docs/STORAGE_PATH_R12.ko.md 추가.
- R12의 실제 adapter-fs 경로 해석·심볼릭 링크·원자 저장·다중 OS 검증 및 테스트 실행은 미완료(E025). 완료 체크 보류.

## 2026-10-16 — R13 라이선스 및 한글 폰트 배포 정책

- docs/LICENSE_AND_FONTS_R13.ko.md: GPL-3.0-only 현행 상태, 외부 재사용 시나리오, 권리자 결정 필요 항목, 본명조/본고딕 WOFF2 subset 및 unicode-range 검증 체크리스트 작성.
- 라이선스 변경을 임의로 결정하지 않음. 폰트 실측과 브라우저 검증 미실행. R13 완료 체크 보류.

## 2026-10-16 — R14 CI 없는 로컬 검증 경로

- docs/LOCAL_VERIFICATION_R14.ko.md에 Node/pnpm 버전, frozen install → check → test:browser 순서, 실패 기록 양식, 선택적 pre-push 정책을 작성.
- 실제 환경 확인 기록: Node v22.16.0, pnpm 없음, github.com DNS 실패(E025). install/check/browser 모두 BLOCKED이며 PASS로 간주하지 않음.
- CI는 추가하지 않았다. 실행 증거 확보 전 R14 완료 체크 보류.

## 2026-10-16 — P2.2 R01–R14 재점검 및 R06 회귀 보강

- R01–R14 체크는 실제 검증 증거가 없어 그대로 미완료 유지. P2.2 선행 안정화 이후 본 구현 단계로 진행한다.
- R06: 이전 prefix-note-noteId 조합에서 실제 충돌하는 prefix/noteId 쌍으로 회귀 테스트 교체. legacy 충돌 동등성 assertion 추가. 변경: packages/render/test/render.test.mjs.
- 오류·대책: E026/M025 추가. Corepack pnpm 실행은 registry.npmjs.org DNS EAI_AGAIN(E027)으로 차단. E025/M024 계속 적용.
- 실행: node --version PASS(v22.16.0), corepack pnpm --version FAIL(DNS). pnpm check 및 pnpm test:browser 미실행. CI 없음.

## 2026-10-16 — P2.2 F01–F09 semantic render 확장

- packages/render/src/tree.ts: h2/h3, hr, ol/ul/li, dl/dt/dd, blockquote, footer, cite 등 허용.
- packages/render/src/index.ts: heading/list/definition/quote/epigraph/attribution/cite/section-footer/tufte-span의 typed tree 발행 구현.
- packages/render/src/profile.ts: 새 지원 노드를 render profile에 추가. packages/render/test/render.test.mjs에 대표 조합 회귀 작성.
- 한계: list start/value 등 일부 Lexical 고급 목록 의미와 Tufte 시각 동등성, 편집기 import/export 왕복, CSS 및 브라우저 검증 미완료. 테스트 실행은 E025/E027 환경 차단. P2.2/F01–F09 완료 체크 보류.

## 2026-10-16 — P2.2 목록 numbering 보존

- packages/render/src/tree.ts: start/value HTML 속성 허용.
- packages/render/src/index.ts: ol.start 및 ordered li.value를 발행 HTML에 보존. ul은 번호 속성을 출력하지 않음.
- packages/render/test/render.test.mjs: 시작 번호·불연속 항목 번호·ul 속성 배제 회귀 추가.
- 편집기 import/export 왕복과 브라우저/단위 테스트는 실행 미완료(E025/E027). P2.2 체크 보류.

## 2026-10-16 — P2.2 F05 Lexical TufteSpanNode 시작

- packages/lexical/src/TufteSpanNode.ts: sans/newthought/numeral/danger 인라인 ElementNode 추가. kind 검증, JSON import/export, clone, DOM 업데이트 구현.
- packages/lexical/src/index.ts: 생성자와 타입 공개. 기존 문서 v1 tufte-span 타입에 대응.
- 아직 editor nodes registry 통합, document/editor 왕복, 단위 및 브라우저 실행 검증이 없다(E025/E027). P2.2 완료 체크 보류.

## 2026-10-16 — 외부 코드 검토 피드백 반영

- 검토 대상 커밋 02b2e39의 외부 실행 결과: pnpm install/lint/inventory PASS, 타입 검사 FAIL(render/src/index.ts:67 readonly children), document 12/12, lexical 16/16, render 14/16. 외부 검토자의 보고이며 이 작업 환경에서 독립 재실행한 결과가 아님.
- packages/render/src/tree.ts: element(children)를 readonly RenderChild[]로 수정해 table.children 타입 충돌 해결.
- packages/render/test/render.test.mjs: 지원 노드로 바뀐 heading 대신 미지원 tufte-code를 사용; mixed-header 검사 범위를 첫 table HTML로 제한.
- 외부 검토에서 브라우저 Chromium 다운로드 차단으로 test:browser 미실행. E025/E027의 환경 차단은 기존 실행 환경 기록으로 보존하되, 모든 환경에서 설치 불가능하다는 일반화는 하지 않음.
- R02/R03/R04/R05는 각각 document-editor-document 왕복, Lexical 버전 호환 정규화, 명령 등록 이동, 무효 편집 상태 복구가 남아 있음. R01 및 R06–R09도 이 환경의 check/browser 재실행 증거가 없어 완료 체크 보류.
- 다음 검증: pnpm install --frozen-lockfile; pnpm check; pnpm test:browser. 실패 시 오류/대책 기록.

## 2026-10-16 — F05 Lexical JSON 왕복 회귀 보강

- packages/lexical/test/note.test.mjs의 headless editor 노드 등록에 TufteSpanNode 추가.
- sans/newthought/numeral/danger 네 종류에 대해 Lexical JSON 저장→parse→복원→동등성 검사 추가. 잘못된 kind 생성·import 거부 테스트 추가.
- 실행 환경 재확인: node --version v22.16.0 PASS; pnpm --version command not found; corepack pnpm --version registry.npmjs.org EAI_AGAIN. pnpm check/test:browser 실행 불가.
- 이 테스트는 Lexical JSON 자체 왕복만 검증하도록 작성되었고, R02가 요구하는 document→editor→document 왕복 검증은 여전히 미완료. R05 무효 상태 복구도 미구현.

## 2026-10-16 — R02/R03 JSON 변환 경계 시작

- packages/document/src/editorBoundary.ts 및 index.ts: documentToEditorJSON / editorJSONToDocument 도입. 스키마 검증 전후에 상태를 복사하고, 미지원 Lexical 필드/노드는 진단으로 차단하며 묵시적으로 삭제하지 않음.
- packages/document/test/editor-boundary.test.mjs: 유효 문서의 JSON 왕복, unknown field, unknown node 검사 작성.
- 범위 제한: 실제 Lexical runtime parse/export, 전체 33개 노드와 버전별 fixture/migration은 미구현. R02/R03 체크 보류.
- 실행 증거: pnpm 및 Corepack DNS 환경 차단(E025/E027)으로 신규 테스트 미실행. CI 없음.

## 2026-10-16 — R02/R03 Lexical runtime bridge

- packages/lexical/src/documentBridge.ts: loadDocumentIntoEditor(parseEditorState/setEditorState), exportEditorToDocument(toJSON + document schema validation) 도입. 실패는 diagnostics로 반환하며 미지원 필드 자동 삭제 없음.
- packages/lexical/src/index.ts: bridge API 공개.
- packages/lexical/test/document-bridge.test.mjs: 미등록 노드·문서 버전·무효 내보내기 거부 회귀 작성.
- 제한: 성공적인 full document→Lexical→document 왕복과 33개 노드 등록, Lexical 버전별 골든 fixture는 아직 없음. 실행 검증도 미완료(E025/E027). R02/R03 완료 체크 보류.

## 2026-10-16 — R02 성공 경로 통합 테스트 추가

- packages/lexical/test/document-bridge.test.mjs: headless Lexical에서 section/paragraph/text/tufte-span/tufte-note를 생성하고 문서 envelope에 넣은 뒤, 실제 parseEditorState → setEditorState → toJSON → validateDocument 경유 동등성을 검사하는 성공 경로 테스트 작성.
- 테스트는 작성되었지만 의존성 설치/실행은 현재 환경의 E025/E027로 검증하지 못함. 성공을 주장하거나 R02를 완료 처리하지 않음.
- 서버 fixture 전체(그림·표 등) 및 Lexical 0.52.0 골든 파일 확장은 후속 작업.

## 2026-10-16 — R02 그림·캡션 왕복 테스트 확장

- packages/lexical/test/document-bridge.test.mjs: FigureNode/CaptionNode를 테스트 편집기에 등록하고, fullwidth figure → inline image(assetId/width/height) → caption의 document → 실제 Lexical → document 왕복 테스트 추가.
- 여전히 테스트 미실행(E025/E027). 그림 테스트 성공을 확정하지 않으며 R02 미완료 유지. 표·목록과 Lexical 0.52.0 골든 fixture는 후속 작업.

## 2026-10-16 — R03 Lexical import 무손실성 검증

- packages/lexical/src/documentBridge.ts: parseEditorState 결과를 즉시 toJSON으로 재직렬화하여 원본 상태와 키 정렬 기준으로 비교. 차이가 있으면 LEXICAL_IMPORT_LOSSY 진단을 반환하고 setEditorState를 호출하지 않음.
- packages/lexical/test/document-bridge.test.mjs: 필드 삭제를 흉내 낸 편집기에서 실패·무변경을 검증하고 JSON 키 순서 차이는 허용하는 테스트 추가.
- 테스트 실행 및 실제 Lexical 0.52.0 호환성은 아직 확인하지 못함(E025/E027). R03 완료 체크 보류. 목록·표 확장과 골든 fixture 작업은 남음.

## 2026-10-16 — R02 목록 왕복 및 오류 재현성 보강

- packages/lexical/test/document-bridge.test.mjs: @lexical/list ListNode/ListItemNode 등록, 시작 번호 7인 ordered list를 실제 headless Lexical에서 생성하여 문서 왕복/시작 번호 보존 검증 코드 추가.
- 미등록 노드 실패 테스트는 서버 fixture 의존을 제거하고, TufteSpanNode를 명시적으로 누락한 편집기로 변경해 재현 조건을 고정.
- 오류 대책 M025 재점검: 테스트가 검출해야 할 조건을 fixture에 명시한다. pnpm 실행 차단(E025/E027)으로 새 테스트 통과 미확인. R02/R03 완료 체크 보류.
- 표 왕복과 Lexical 0.52.0 골든 fixture는 다음 단계로 유지.

## 2026-10-16 — R02 스크롤 표 왕복 테스트 추가

- packages/lexical/test/document-bridge.test.mjs: TableLayoutNode 및 @lexical/table TableNode/TableRowNode/TableCellNode를 headless registry에 등록. 2x2 표, 헤더 셀, scroll 레이아웃을 생성하고 document→Lexical→document JSON 동등성 검사 작성.
- 신규 테스트 실행은 여전히 미확인(E025/E027). Lexical 0.52.0의 실제 table 직렬화 필드가 document schema와 일치하는지는 실행 후 확인해야 함. R02 체크 보류.
- 다음: frozen install/check에서 실패가 드러나면 ERROR_LOG/ERROR_PREVENTION 갱신, 이어서 0.52.0 골든 fixture 구축.

## 2026-10-16 — R03 스키마 지원 범위·미래 표 속성 검사

- packages/lexical/test/document-bridge.test.mjs: headless 테스트 등록 노드와 NODE_SCHEMA 사이의 지원/미지원 유형을 명시적으로 비교하는 회귀 추가. 아직 구현하지 않은 tufte-code/embed/epigraph를 지원 완료로 오인하지 않음.
- TableCellNode 직렬화 결과에 futureTableField를 삽입해 validateDocument가 UNKNOWN_FIELD를 반환하는지 검사 추가.
- Node v22.16.0 확인, pnpm 실행 파일 부재. 의존성 설치와 전체 테스트 실행 증거가 없어 R02/R03 완료 보류. 실제 Lexical 0.52.0 출력 기반 골든 fixture는 아직 생성하지 않음(추측 fixture 금지).

## 2026-10-16 — R02 골든 fixture 생성 준비 및 E028 수정

- 실제 Lexical 0.52.0 직렬화 기반 스냅샷을 생성/비교하는 테스트를 추가했다. UPDATE_LEXICAL_GOLDEN=1로 생성하며 아직 fixture가 없어 해당 테스트는 skip으로 보고되도록 했다. 골든 fixture를 실제로 생성했다고 주장하지 않는다.
- 그림 왕복 테스트의 assetId=chart-1에 대한 문서 자산 메타데이터 누락을 발견하여 수정했다. ERROR_LOG E028, ERROR_PREVENTION M026에 기록.
- 환경에 pnpm이 없어 테스트 미실행. R02/R03 및 골든 fixture 완료 체크 보류. 다음에는 의존성 확보 후 생성 결과 검토·커밋, pnpm check 실행.

## 2026-10-16 — R02 골든 fixture 필수 검증 게이트·자산 오류 회귀

- packages/lexical/test/document-bridge.test.mjs: REQUIRE_LEXICAL_GOLDEN=1일 때 fixture가 없으면 명시적으로 실패하게 수정. UPDATE_LEXICAL_GOLDEN=1은 설치된 Lexical 0.52.0의 실제 결과를 생성하므로 검토 후에만 커밋한다.
- M026에 따라 assetId가 assets에 존재하지 않는 그림을 이용해 MISSING_ASSET 오류와 편집기 파싱·변경 호출 0회를 검사하는 회귀 추가.
- 현재 컨테이너 Node v22.16.0 확인, pnpm 실행 파일 없음. 테스트는 미실행이며 골든 fixture는 미생성. R02/R03 미완료 유지.

검증 명령(의존성 설치 가능한 환경): `pnpm install --frozen-lockfile && pnpm check`; 골든 생성은 `UPDATE_LEXICAL_GOLDEN=1 pnpm --filter @lexical-tufte/lexical test` 후 생성된 JSON을 검토·커밋. 이후 `REQUIRE_LEXICAL_GOLDEN=1 pnpm --filter @lexical-tufte/lexical test`로 필수 검증.

## 2026-10-16 — R02 골든 생성 안전장치

- UPDATE_LEXICAL_GOLDEN=1 경로에서 설치된 lexical/package.json 버전이 0.52.0인지 확인하고 기존 골든 파일을 기본적으로 덮어쓰지 않도록 보호했다. 기존 파일 변경은 OVERWRITE_LEXICAL_GOLDEN=1을 추가로 지정해야 한다.
- 현재 실행 환경 확인: Node v22.16.0, pnpm 명령 없음, 로컬 의존성 없음. 골든 생성/테스트 실행을 성공으로 기록하지 않는다. require('lexical/package.json')의 package exports 호환성도 실제 의존성 설치 후 확인할 것.
- R02/R03 미완료, CI 추가 없음.

## 2026-10-16 — R02 골든 버전 검사 수정 및 환경 재점검

- `require('lexical/package.json')`의 비공개 exports 의존을 제거하고 `require.resolve('lexical')` 공개 엔트리 기준 manifest 탐색으로 변경(E029/M027).
- 컨테이너에서 `node -v`는 v22.16.0, `pnpm` 없음, `/mnt/data`에 checkout 없음, `git ls-remote`는 github.com DNS 조회 실패를 재확인했다. 의존성 설치·실제 골든 fixture 생성·테스트는 실행하지 못함.
- R02/R03 체크 보류. CI 추가 없음. 다음은 연결 가능한 환경에서 pnpm install --frozen-lockfile 및 pnpm check, 골든 생성과 리뷰.

## 2026-10-16 — R11 가져오기 스냅샷 분리

- loadDocumentIntoEditor 성공 반환이 입력 문서 원본을 그대로 참조하던 문제(E030)를 수정하여 structuredClone된 독립 envelope를 반환한다.
- 호출자가 가져오기 이후 title/lexicalState를 변경해도 반환된 값이 바뀌지 않는 R11 회귀 테스트 추가. M028 기록.
- 현재 환경에서 pnpm과 로컬 프로젝트 의존성 미확보. 실제 테스트 미실행, R11/R02/R03 완료 체크 보류. CI 생략 유지.

## 2026-10-16 — R11 내보내기 스냅샷 분리

- `editorJSONToDocument` 성공 결과의 lexicalState가 입력 editor state를 참조하던 문제(E031)를 수정했다. 성공 시 문서 전체 structuredClone 반환.
- R11 회귀: 내보내기 후 editor state와 base title/assets를 변경해도 반환된 문서가 바뀌지 않는지 검사.
- E031/M028 점검 반영. pnpm 실행 불가로 테스트 미검증; R11/R02/R03 완료 체크 보류. CI 추가 없음.

## 2026-10-16 — R11 document 패키지 단위 회귀

- `packages/document/test/editor-boundary.test.mjs`에 editorJSONToDocument 성공 결과가 원본 editor state 및 base metadata/assets와 참조를 공유하지 않는지 검사하는 테스트 추가.
- 기존 Lexical bridge 회귀와 별도로 문서 패키지 경계에서 스냅샷 독립성을 검증하도록 범위를 분리했다.
- 테스트 코드는 커밋했지만 실행은 미확인. R11 완료 체크 보류, CI 추가 없음.

## 2026-10-16 — R11/R03 경계 입력 불변성 회귀

- `packages/document/test/editor-boundary.test.mjs`에 가져오기 JSON과 원본 lexicalState의 참조 분리 및 양방향 변경 독립성 테스트 추가.
- 알 수 없는 필드로 내보내기가 거부되어도 원본 base와 전달된 editor JSON이 변경되지 않는 회귀 테스트 추가.
- 코드 반영 완료, 의존성 미확보로 실행 검증 대기. R11/R03 체크 보류, CI 생략 유지.

## 2026-10-16 — R03 편집기 실패 경로 회귀

- `packages/lexical/test/document-bridge.test.mjs`에 `setEditorState` 예외 시 `LEXICAL_IMPORT_FAILED` 및 `toJSON` 예외 시 `LEXICAL_EXPORT_FAILED`를 반환하는 회귀 테스트 추가.
- 성공 반환을 잘못 보고하지 않는 실패 경로 검사이며 실제 Lexical 0.52.0 통합 검증과 별개.
- 의존성 미확보로 테스트 실행은 미확인. R03/R02/R11 완료 체크 보류, CI 추가 없음.

## 2026-10-16 — R03 canonical serialization 회귀

- `packages/document/test/editor-boundary.test.mjs`에 canonicalizeDocument의 객체 키 순서 불변성, 배열 순서 보존, parseCanonicalDocument 왕복, unknown field 거부 및 입력 비변경 회귀 추가.
- 배열 순서 변경 검사는 root에 섹션이 둘 이상 있을 때만 수행하도록 조건화했으므로 단일 섹션 fixture에서는 해당 단언이 실행되지 않는다. 다중 섹션 fixture로 강화할 여지가 있다.
- 테스트 실행 미확인. R03 체크 보류, CI 생략 유지.

## 2026-10-16 — R03 배열 순서 검증 공백 보완

- 이전 canonical serialization 테스트의 `children.length > 1` 조건 때문에 단일 섹션 fixture에서는 배열 순서 보존 단언이 생략되던 문제를 수정했다.
- 테스트가 서로 다른 두 개의 유효한 section을 명시적으로 구성하고 순서 반전 전후 직렬화 차이를 무조건 검사한다.
- 실행 검증은 여전히 대기. R03 완료 체크 보류, CI 생략 유지.

## 2026-10-16 — R03 테스트 fixture 오류 수정

- 빈 `tufte-section`을 만드는 잘못된 synthetic fixture(E032)를 발견하여 유효한 자식을 가진 섹션으로 수정했다.
- 테스트 fixture 유효성 선행 단언을 M029로 기록하고 오류·예방 문서를 갱신했다.
- 테스트 실행 검증 대기, R03 미완료, CI 없음.

## 2026-10-16 — R03 테스트 fixture 전역 ID 충돌 예방

- synthetic section 복제 시 noteId가 중복될 수 있는 문제(E033)를 발견하고, 두 번째 section의 자식을 독립 text paragraph로 대체.
- M030 예방 규약 반영. 실행 검증 미확인, R03 체크 보류, CI 없음.

## 2026-10-16 — R03 최소 fixture 구성

- canonical 배열 순서 테스트의 두 번째 section을 기존 section 복제 대신 `{type:'tufte-section',version:1,children:[...]}`로 직접 구성.
- E032/E033/M029/M030에서 발견한 빈 노드 및 전역 note ID 중복 위험을 fixture 구조 차원에서 차단.
- 실제 테스트 실행은 미확인. R03 완료 체크 보류, CI 없음.

## 2026-10-16 — R01 이미지 import 거부 경로 회귀

- `packages/lexical/test/document-bridge.test.mjs`에 `InlineImageNode.importJSON`의 위험 URL(`javascript:`, protocol-relative), 잘못된 assetId, 0/음수/소수 크기, 미래 노드 버전 거부 테스트 추가.
- 정상 이미지의 assetId/width/height 왕복 테스트와 함께 R01 경계를 추적한다.
- 기존 E032/E033 및 M029/M030을 재점검해 synthetic section은 독립 최소 노드로 유지했다.
- 실행 검증 미확인으로 R01/R03 체크 보류. CI 추가 없음.

## 2026-10-16 — R01 이미지 입력 정책 통합

- `InlineImageNode`의 JSON import와 `$createInlineImageNode`에서 중복된 URL/alt/assetId/width/height 검증을 `assertImageProperties`로 통합했다.
- 잘못된 alt, data URL, ID, 크기 등 동일 거부 정책을 확인하는 회귀 테스트를 추가했다.
- E032/E033의 fixture 제약과 M029/M030 재발 방지 내용을 점검했다. 새로운 실행 오류는 확인되지 않았으나 테스트 자체는 미실행.
- R01 완료 체크 보류, CI 없음.

## 2026-10-16 — R01 이미지 생성→Lexical 직렬화 검증 보강

- 실제 headless Lexical에서 `$createInlineImageNode`로 이미지를 생성하고 `EditorState.toJSON()` 결과의 src/alt/assetId/width/height 보존을 검사하는 회귀 추가.
- 해당 JSON을 asset metadata와 함께 문서 envelope에 넣어 `validateDocument` 성공을 검증하도록 구성.
- 기존 E032/E033, M029/M030 관련 fixture 제약 재점검. 테스트 실행은 미확인으로 R01 체크 보류. CI 추가 없음.

## 2026-10-16 — R01 자산 참조 무결성 회귀

- 실제 Lexical image JSON과 envelope의 asset 목록이 불일치할 때 `loadDocumentIntoEditor`가 MISSING_ASSET/ASSET_MISMATCH로 거부하는 테스트 추가.
- 자산 누락, URL 변경, width 변경, height 변경 네 가지 사례에서 거부 전후 editor state 불변성 검사.
- E032/E033/M029/M030 재검토: fixture의 note ID 복제 없이 독립 image state를 구성하고 asset metadata는 사례별로 변경.
- 로컬 실행 검증 미확인, R01 미완료, CI 추가 없음.

## 2026-10-16 — P2 주석 종류 편집 API

- `packages/lexical/src/NoteNode.ts`에 `setKind('sidenote'|'marginnote')` 추가, 잘못된 종류 거부.
- 실제 Lexical editor update에서 종류를 전환해 noteId·텍스트 보존과 JSON 직렬화 결과를 검사하는 회귀 테스트 추가.
- E032/E033 및 M029/M030의 synthetic fixture 제약을 재점검. 테스트 실행은 미확인, P2.3 및 F기능 완료 체크 보류. CI 없음.

## 2026-10-16 — 외부 검증 피드백 E034 대응

- 사용자 제공 독립 검증: 설치/lint/inventory/type 검사 통과, document 20/20 통과, render 정규식 임시 수정 시 17/17 통과, lexical 40건 중 2건 실패. 브라우저 Chromium 다운로드 제한으로 미실행. 해당 검증은 수정 전 `cd0f5ef` 기준.
- 저장소에서 render 정규식, note 이미지 오류 메시지 기대값, R11 alias 자산 fixture를 각각 수정.
- E034/M031에 원인과 재발 방지 조치를 기록. **수정 후** `pnpm check` 및 단위 테스트 실행 결과는 아직 확보하지 못했으며 통과로 표기하지 않음.
- R02 전체 노드 왕복, R03 버전별 migration, R05 무효 상태 복구 및 undo history 정리 문제는 여전히 미완. CI 추가 없음.

## 2026-10-16 — 실행 검증 보류, R03 호환성 설계 우선

- 현 환경에서는 `pnpm check`와 브라우저 테스트를 실제 실행할 수 없어 추가 테스트 기반 완료 판정을 보류했다.
- R03을 R03.a–d로 세분화: 별도 Lexical format version, 명시적 migration, 버전별 golden fixture, 문서 교체 시 undo/redo 정책.
- 현행 `loadDocumentIntoEditor`의 엄격한 JSON 동등성은 손실 방지에 유용하지만 구버전 저장 문서의 호환성을 보장하지 않는다. 버전별 변환이 구현되기 전에는 로드 호환성이 해결된 것으로 간주하지 않는다.
- CI 추가 없음. 다음은 format version 저장 위치 및 migration 입력·출력 계약 설계.

## 2026-10-16 — R03 migration 경계 계약 설계

- docs/LEXICAL_MIGRATION_CONTRACT.ko.md 작성. schemaVersion 1과 Lexical node version의 구분, schemaVersion 2의 editorFormat 후보, legacy v1 명시적 분기, 실패 시 editor 불변, HistoryPlugin undo/redo 정책, 필수 fixture 및 판정 기준을 정리.
- 현재 validator가 unknown top-level field를 거부하므로 기존 v1에 editorFormat을 임의 추가하지 않기로 설계. 설계안은 미확정이며 migration 함수는 아직 구현되지 않음.
- 실행 환경 제한으로 테스트 미실행. R03/P2.5 체크 보류, CI 없음.

## 2026-10-16 — R03.b v1→v2 변환 규칙 명세

- docs/LEXICAL_MIGRATION_CONTRACT.ko.md에 필드별 복제/거부 규칙, legacy JSON의 실제 호환성 검증 전 자동 승격 금지, inspect/migrate/load API 분리, 저장 시 revision·백업·원자적 교체·롤백 정책 추가.
- 현재 v1 validator의 unknown-field strict 정책은 유지한다. TufteDocumentV2, validator, migration 및 editor integration은 아직 구현하지 않았다.
- 실행 테스트 불가 상태이므로 R03.b와 P2.5 완료 체크 보류. CI 없음.

## 2026-10-16 — R03.a 버전 식별 API 부분 구현

- `inspectStoredDocument` 및 공개 export 구현: strict v1 검증 후 legacy-v1 식별, v2 editorFormat descriptor 식별, 미지원 버전 진단.
- document 단위 테스트에 원본 불변·v1/v2 구분·알 수 없는 버전/필드 거부 사례 추가.
- v2는 descriptor 식별만 하며 전체 문서 검증/실제 migration을 수행하지 않는다. 실행 검증 미확인, R03.a 체크 보류. CI 없음.

## 2026-10-16 — R03 v2 validator 및 inspect 통합

- `validateDocumentV2` 구현·공개 export: v2 envelope, editorFormat strict 검사 및 v1 본문 계약 재사용. `inspectStoredDocument`가 v2 전체 유효성 검사 후 형식을 반환하도록 수정.
- document 테스트에 v2 복제 독립성, unknown field, 미지원 formatVersion 및 노드 거부 사례 추가.
- v1→v2 migration 및 editor 설치는 아직 구현하지 않았다. 타입 검사·단위 테스트는 환경 제약으로 미실행; 체크리스트 완료 처리하지 않음. CI 없음.

## 2026-10-16 — R03.b envelope migration 구현

- `migrateStoredDocument` 구현 및 공개 export: v1→v2 외피 승격, v2 복제, unsupported format 거부.
- 단위 테스트에 입력 불변, 본문·자산 보존, 복제 분리, 반복 변환 결정성, 미지원 버전 진단 추가.
- **Lexical runtime 호환성 확인/로드 통합 미완**이며 실제 테스트 미실행. migration API 성공만으로 R03/P2.5 완료 체크하지 않음. CI 없음.

## 2026-10-16 — R03 Lexical migration 로드 경로 연결

- `loadMigratedDocumentIntoEditor` 구현 및 export: v1/v2 migration 결과를 기존 strict Lexical bridge의 parse/serialize 무손실 검사 후 editor에 설치하는 opt-in 경로.
- Lexical 단위 테스트에 v1→v2 로드/스냅샷 및 미지원 버전 시 기존 상태 불변 사례 추가.
- 실행 테스트 미확인. undo/redo history reset, 저장 경로 및 브라우저 검증 미완. R03/P2.5 완료 체크 보류, CI 없음.

## 2026-10-16 — R03 문서 교체 history reset 명령

- 성공한 migrated load에 한해 `CLEAR_HISTORY_COMMAND` dispatch 구현. 실패한 migration에서는 history를 건드리지 않음.
- Lexical 단위 테스트에 성공 1회·실패 0회 dispatch 검증 추가.
- 실제 HistoryPlugin undo/redo 통합과 브라우저 테스트 미실행; 환경 제약으로 타입 검사/테스트 미실행. R03/P2.5 체크 보류. CI 없음.

## 2026-10-16 — R03 history 실패 경로 회귀 보강

- migrated load에서 unknown node 거부 시 editor state 불변 및 CLEAR_HISTORY_COMMAND 미전달을 검사하는 테스트 추가.
- HistoryPlugin 실물 undo/redo 시나리오와 호스트 등록 요건을 migration 계약 문서에 명시.
- 명령 전달 단위 테스트 외 실제 HistoryPlugin 통합은 미검증. 환경 제약으로 테스트 미실행; R03 완료 체크 보류. CI 없음.

## 2026-10-16 — R03 HistoryPlugin 실물 통합 테스트 작성

- @lexical/history의 실제 history state와 registerHistory를 이용한 테스트 추가. 거부된 문서에서는 undo/redo 유지, 성공한 교체에서는 양쪽 스택 비움을 단언.
- 환경 제약으로 테스트/타입 검사 미실행. 실행 결과가 없으므로 R03 완료 체크 보류, CI 없음.

## 2026-10-16 — R03 v2 export API

- `exportEditorToDocumentV2` 구현·공개 export. v2 base 검증 → v1 editor state 검증 → v2 재검증으로 편집기 저장 경계에서 editorFormat 손실 방지.
- migrated v1→v2 load 이후 v2 export roundtrip 및 unsupported editor format 거부 테스트 추가.
- 타입 검사/테스트 미실행. R03.c 골든·브라우저·HistoryPlugin 검증 및 P5 저장 트랜잭션 미완. CI 없음.

## 2026-10-16 — R03 migration adapter 타입 안전성 개선

- v2→v1 Lexical load projection에서 이중 강제 타입 변환을 제거하고 v1 필드를 명시적으로 구성.
- v2 envelope에 getter/unknown field가 포함된 경우 거부하는 document 테스트 추가.
- E035/M032 기록 및 예방 대책 반영. 테스트·타입 검사 미실행, 체크리스트 완료 처리하지 않음. CI 없음.

## 2026-10-16 — R03.c v1/v2 envelope golden fixture

- `fixtures/tufte/server-document-v2.json` 추가. 기존 v1 서버 fixture와 비교하는 migration golden 회귀 테스트 추가.
- Lexical runtime 버전별 golden과 실제 테스트 실행은 미완. R03.c 체크 보류. CI 없음.

## 2026-10-16 — R03.c v2 golden headless Lexical 왕복 테스트 작성

- 저장된 `server-document-v2.json`을 실제 Lexical 로드·export 경계에 통과시켜 완전 동등성·입력 불변성을 검사하는 테스트 추가.
- 지원하지 않는 editor format 거부 시 editor state 불변 테스트 추가.
- 로컬 의존성/테스트 실행 불가(E025/E027). R03.c 체크 미완료, CI 없음.

## 2026-10-16 — R03 버전 판별 접근자 방어·진단 계약

- inspectStoredDocument에서 schemaVersion 읽기 전에 접근자 및 symbol own property를 거부하도록 변경.
- untrusted getter 미실행 및 unsupported version/editor format/unknown field 진단 경로 테스트 추가.
- E036/M033 기록. 테스트 미실행(E025/E027), R03 완료 체크 보류. CI 없음.

## 2026-10-16 — v2 PostRecord validation 경계

- `validatePostRecordV2` 구현·export 및 v2 골든 문서/메타데이터 결합 테스트 추가.
- 오류 진단 경로를 document/metadata 하위로 분리. 실제 revision 충돌 처리·저장 트랜잭션은 별도 후속 작업.
- 타입 검사 및 테스트 실행 미확인. R03/P2.5 완료 처리 보류, CI 없음.

## 2026-10-16 — v2 revision 충돌 preflight

- `preparePostRevisionV2` 구현·공개 export. stale expected revision, revision gap, slug 변경 거부 테스트 추가.
- 사전 검사만 구현됨. CAS/원자적 저장 및 실제 테스트 실행은 미완. CI 없음.

## 2026-10-16 — v2 저장소 CAS 계약 및 in-memory 참조 adapter

- `PostRevisionStoreV2` 인터페이스와 `InMemoryPostRevisionStoreV2` 구현·export.
- 동일 revision의 경쟁 저장 시 단일 성공, snapshot 격리, 후속 revision 테스트 추가.
- 영속 저장소 트랜잭션/백업·복구는 미구현. 테스트 실행 미확인, R03/P2.5 체크 보류, CI 없음.

## 2026-10-16 — SQLite/D1 단일 SQL revision CAS

- `SqlitePostRevisionStoreV2` 추가: ID/slug/revision 조건부 단일 UPDATE, 1행 갱신만 성공 처리.
- SQL 바인딩·0행 충돌·revision 오류 mock 테스트 추가. 실제 DB 연동/DDL 적용/백업은 미구현, 실행 검증 미확인.
- CI 생략, R03/P5 완료 체크 보류.

## 2026-10-16 — SQLite/D1 스키마 및 최초 insert

- `packages/document/sql/001_posts_v2.sql` 추가, payload/행 키 일관성 CHECK와 id/slug unique 정의.
- `SqlitePostRevisionStoreV2.insert` 추가: revision 1만 허용, 중복 덮어쓰기 금지. mock 단위 테스트 추가.
- 실제 DB 통합 테스트 및 백업·복원 미완. CI 없음, P5.1 체크 보류.

## 2026-10-16 — 실제 SQLite 통합 테스트 코드

- Node `node:sqlite` 기반 스키마/insert/CAS/constraint 통합 테스트 추가.
- 환경 SQLite 3.46.1에서 동일 DDL과 revision 조건 UPDATE 1행 성공·재시도 0행 smoke 확인.
- 저장소의 TS 빌드 및 node 통합 테스트는 미실행. D1 실제 연결/백업·복원 미완. CI 없음.

## 2026-10-16 — v2 backup envelope 및 revision 보호 복원

- `createPostBackupV2`, `inspectPostBackupV2`, `restorePostBackupV2` 구현·export.
- 복원은 동일 id/slug에 새 revision을 CAS로 기록, stale restore 거부. 단위 테스트 작성.
- 파일/DB 백업의 내구성 및 실제 실행 검증 미완. R03/P5.1 완료 보류, CI 없음.

## 2026-10-16 — SQLite adapter 오염 복구 및 백업 복원 통합 테스트

- 원격 파일 점검으로 `sqliteRevisionStore.ts` 중복 코드 오염 발견(E038), 완전 재작성. M035 예방 규약 추가.
- 실제 Node SQLite 엔진에서 백업→수정→CAS 복원→stale replay 거부를 검사하는 통합 테스트 추가.
- 저장소 테스트/타입 검사 실제 실행 미확인. 파일 백업 내구성·D1 검증 미완, CI 없음.

## 2026-10-16 — Node 파일 백업 쓰기/읽기

- `packages/document/scripts/backup-file.mjs` 추가: 임시 파일+fsync+rename 및 크기 제한 읽기.
- 파일 백업 roundtrip, 손상 JSON, 용량 초과 테스트 추가.
- Node 테스트 미실행, 파일시스템 장애 복구·권한 정책·DB snapshot 정합성 미검증. P5.1 완료 보류, CI 없음.

## 2026-10-16 — 백업 snapshot revision guard

- `backup-snapshot.mjs` 추가: 기대 revision과 조회 결과가 다르면 기존 파일을 변경하지 않음.
- 회귀 테스트 추가, 실행 미확인. DB 조회 일관성은 호출자 책임. CI 없음.

## 2026-10-16 — SQLite/D1 단일 조회 스냅샷

- `readSqlitePostSnapshotV2` 추가: 단일 SELECT로 id/slug/revision/payload 조회 및 행-문서 일치 검증.
- 실제 SQLite 엔진용 조회/CAS 후 최신 스냅샷 회귀 테스트 작성. 실행 미확인.
- D1 실행 검증과 장애 복구는 미완료. CI 없음.

## 2026-10-16 — SQLite snapshot→파일 백업 연결

- `scripts/sqlite-backup.mjs`에서 단일 SQLite 조회, expectedRevision 검사, 파일 백업을 연결.
- 조회 실패 및 revision 충돌 시 기존 백업 파일을 보존하는 실제 SQLite 통합 테스트 작성.
- 코드 리뷰 중 Result 봉투를 record로 전달하는 초안 오류를 발견하여 같은 작업에서 수정. 실행 검증 미완, CI 없음.

## 2026-10-16 — 파일→SQLite CAS 복원

- `scripts/sqlite-restore.mjs` 추가: 파일 백업 검증, 단일 SELECT 현재 게시물 조회, CAS revision 증가 복원.
- SQLite 통합 테스트 작성: 정상 복원, stale revision 거부, 손상 JSON 시 기존 데이터 보존.
- 실제 테스트 실행 미확인. 복원 파일 읽기 시 최대 크기 제한은 기본 16 MiB. D1 실환경/장애 주입 미검증, CI 없음.

## 2026-10-16 — 복원 충돌 및 쓰기 실패 주입 테스트

- SQLite 통합 테스트에 읽기 이후 CAS 이전의 경쟁 갱신을 주입하여 승자 데이터 보존을 단언.
- 저장소 UPDATE 실패를 주입하여 기존 revision과 payload 불변을 단언.
- 실제 Node 테스트 실행 미확인. 프로세스 강제 종료, 디스크 부족, D1 네트워크 실패 주입은 미완. CI 없음.

## 2026-10-16 — 백업 파일 rename 실패 주입

- `writePostBackupFile`에 파일시스템 의존성 주입 경계 추가.
- rename 실패 시 기존 백업 유지 및 임시 파일 삭제 회귀 테스트 작성.
- 프로세스 강제 종료는 아직 시뮬레이션하지 않음. 실행 테스트 미확인, CI 없음.

## 2026-10-16 — 임시 백업 파일 정리 안전장치

- 임시 파일 정리 기본 최소 연령 1시간, 삭제 직전 inode/mtime 재확인 추가.
- 최근 생성된 파일을 보존하는 회귀 테스트 추가. 실행 미확인.
- TOCTOU 위험을 완전히 제거하지 못하므로 writer 중지/배타적 유지보수 상태에서만 삭제 실행. CI 없음.

## 2026-10-16 — 백업 부분 쓰기 실패 주입

- `backup-file.test.mjs`: 임시 파일에 부분 기록 후 디스크 쓰기 예외를 발생시키는 테스트 추가.
- 기존 백업 불변 및 실패한 임시 파일 삭제를 단언. 실제 테스트 실행 미확인.
- 프로세스 강제 종료 및 OS 수준 디스크 장애 실험은 별도. CI 없음.

## 2026-10-16 — 파일 fsync 실패 주입

- `backup-file.test.mjs`: 임시 파일 기록 후 파일 동기화 예외를 주입하는 회귀 테스트 추가.
- 기존 백업 불변과 임시 파일 정리를 단언. 실제 실행 결과 미확인.
- P2.2 및 R01–R08 선행 안정화는 계획 순서대로 남아 있음. CI 없음.

## 2026-10-16 — P2.2 R01 이미지 노드 검증 보강

- 기존 `InlineImageNode`가 공통 `isSafeURL`/`isIdentifier`를 사용함을 재확인.
- Lexical bridge 테스트에 unsafe URL, 부적절한 assetId, 0/음수 크기 및 미래 버전 import 거부 검증 추가.
- 정상 이미지의 src/assetId/width/height 직렬화 보존 테스트 추가.
- 실행 미확인으로 R01 체크 보류. CI 없음.

## 2026-10-16 — R02 지원 노드 왕복 검증 확대

- `packages/lexical/test/document-bridge.test.mjs`에 Tufte span 4종과 note 2종의 조합 왕복 테스트 추가.
- 본문 폭 figure/caption과 fullwidth table-layout 왕복 테스트 추가.
- 지원되지 않은 노드의 무손실 왕복은 여전히 미구현이며 R02 전체 완료 아님. 실제 테스트 실행 미확인, CI 없음.

## 2026-10-16 — P2.2 노드 커버리지 조사

- `docs/P2_NODE_COVERAGE.ko.md` 작성: 공개 커스텀 노드 7종, 공식 Lexical 노드 재사용 후보, 미구현 노드 우선순위 및 수락 조건 정리.
- 다음 작업: heading/quote/horizontalrule 공식 노드의 JSON 호환성 및 최소 왕복 fixture 검증.
- 조사만 완료한 상태이며 P2.2 및 R02 체크 보류. CI 없음.

## 2026-10-16 — P2.2 공식 제목/인용문 노드

- `packages/lexical/test/document-bridge.test.mjs`에서 공식 `HeadingNode`와 `QuoteNode` 등록, h2/h3/quote 문서 왕복 테스트 추가.
- `horizontalrule`은 아직 미연결. 공식 노드의 실제 직렬화 결과와 문서 validator 호환성은 실행 전 미확인.
- P2.2 체크 보류, CI 없음.

## 2026-10-16 — P2.2 horizontalrule 연결

- `packages/lexical/test/document-bridge.test.mjs`에 공식 HorizontalRuleNode 등록 및 paragraph → horizontalrule → paragraph 엄격 왕복 테스트 추가.
- 테스트 실행 및 실제 Lexical 0.52.0 JSON 호환성 확인은 미완료. 실패 시 노드 serialization 차이를 진단하고 문서 계약과 함께 수정할 것.
- 다음 구현 순서: definition-list/term/definition. P2.2 완료 체크 보류, CI 없음.

## 2026-10-16 — P2.2 F06 정의 목록 노드

- `packages/lexical/src/DefinitionListNodes.ts`: definition-list/term/description 3종 ElementNode와 JSON import/export, dl/dt/dd 편집 DOM 구현.
- 공개 API에 노드/팩토리 추가. 복수 dd 왕복 및 orphan dd의 문서 validator 거부 테스트 작성.
- 테스트·typecheck 실행은 미확인. P2.2/F06/R02 완료 체크 보류. CI 없음.
- 다음 순서: F08/F09 attribution/cite/epigraph 노드 및 구조 왕복 검증.

## 2026-10-16 — P2.2 F08/F09 인용 노드

- `packages/lexical/src/QuotationNodes.ts`에 EpigraphNode/AttributionNode/CiteNode 추가, index API 노출.
- quote 내부 attribution/cite 포함 왕복 및 내용 없는 quote 구조 거부 테스트 작성.
- Lexical 정규화와 schema의 실제 호환성은 테스트 미실행으로 미확인. P2.2/F08/F09 완료 체크 보류, CI 없음.
- 다음 순서: tufte-section-footer 노드 및 직계 섹션 왕복 검증.

## 2026-10-16 — P2.2 F07 section footer

- `packages/lexical/src/SectionFooterNode.ts`에 section footer ElementNode, JSON import/export 및 footer DOM 추가.
- index 공개 API 및 footer + cite 문서 왕복, paragraph 내부 footer 구조 거부 테스트 추가.
- 테스트·typecheck 실행 미확인. F07/P2.2 완료 체크 보류, CI 없음.
- 다음 작업: F15 tufte-fullwidth 블록 노드와 문서 직계 구조 검증.

## 2026-10-16 — F15 fullwidth container

- `packages/lexical/src/FullwidthNode.ts`: 전체 폭 블록의 ElementNode와 JSON import/export, 편집 DOM 구현.
- index 공개 API 등록, paragraph/quote를 포함한 fullwidth 구조의 strict document roundtrip 테스트 추가.
- 실제 빌드·테스트 실행 및 Tufte CSS 반응형 시각 검증은 미완료. F15 및 P2.2/P2.3 완료 체크 보류. CI 없음.
- 다음 순서: F17 코드 블록 노드 및 공백·탭·언어 정보 보존.

## 2026-10-16 — F17 code block node

- `packages/lexical/src/CodeBlockNode.ts`: `tufte-code`의 width(body/fullwidth), language, JSON import/export와 편집용 pre DOM 추가.
- 공개 API 및 선행 공백·탭·개행을 포함한 왕복 테스트 추가.
- `@lexical/code`의 실제 TabNode/LineBreakNode와 구문 강조 노드 호환성 및 pre>code 발행 구조는 별도 검증 필요. 빌드·테스트 실행 미확인, F17 완료 체크 보류. CI 없음.
- 다음: F19 ImageQuilt 노드와 자산·크기 계약.

## 2026-10-16 — F19 ImageQuilt node

- `packages/lexical/src/ImageQuiltNode.ts`: ImageQuilt 이미지 자산의 URL/alt/assetId/width/height 검증과 JSON import/export 추가.
- 공개 API 연결, fullwidth figure 내부 이미지 자산 왕복 및 잘못된 URL/크기 거부 테스트 작성.
- 실제 빌드·테스트 미실행, asset fixture의 metadata 계약 일치 및 CSS 레이아웃 확인 필요. F19/P2.3 완료 체크 보류. CI 없음.
- 다음 순서: F18 embed node의 provider URL allowlist, wrapper/비율/제목 보존.

## 2026-10-16 — F18 embed 및 Lexical/Tufte 선행 사례 조사

- `packages/lexical/src/EmbedNode.ts`: YouTube/Vimeo 제한 URL, provider/title/wrapper/width/aspectRatio 직렬화 및 편집 DOM, 공개 API 추가.
- 왕복·URL allowlist 거부 테스트 작성. 실제 빌드·테스트 미실행; 발행 렌더러 및 iframe 비율·CSP 검증 전 F18 체크 보류.
- `docs/LEXICAL_TUFTE_REFERENCES.ko.md`: Lexical + Tufte CSS 직접 통합 공개 사례 미발견(검색 범위 한정), Tufte CSS 원본·Pandoc·txt2tufte·classless 변형·Lexical UI 참고 사례와 적용 원칙 기록.
- CI 없음. 다음: 새 노드들의 로컬 실행 검증 환경 복구 및 문서 계약 차이 수정이 우선.

## 2026-10-16 — 신규 노드/validator 계약 감사

- F18 EmbedNode aspectRatio 문자열→number(validator의 0.1..10) 수정 및 테스트 기대값 수정.
- F17 code language 정규식에서 validator가 허용하지 않는 점(.) 제거.
- F19 ImageQuilt 원본 width/height 필수 검사 및 부정 테스트 강화.
- 에러 E026 및 예방 대책 M026 추가. 실제 빌드·테스트 실행 환경 미확보로 완료 체크 보류. CI 생략 유지.
- 다음: 실행 환경 확보 후 pnpm check / node test를 순서대로 실행하고 발견된 실패 수정.

## 2026-10-16 — 실행 환경 재확인 및 F07 부정 테스트 보강

- 현재 실행 컨테이너 Node.js v22.16.0, pnpm 미설치. `git ls-remote https://github.com/yunskim/lexical-tufte.git HEAD` 실행 결과 `Could not resolve host: github.com`으로 실패. 이 환경에서는 저장소 clone 및 pnpm check 실행 불가.
- GitHub 연결 도구를 통해 F07 부정 테스트를 개선: Lexical 편집 중 잘못된 노드 삽입 대신 유효한 직렬화 상태를 변형해 validator와 bridge가 `INVALID_CHILD`를 거부하는지 검사.
- 테스트 실행 통과를 주장하지 않으며 P2/F07 완료 체크 보류. CI 추가 없음.
- 후속: 실행 환경 확보 전까지 validator/serialization 정적 대조 및 부정 테스트 보강. 실행 환경 확보 시 `pnpm install --frozen-lockfile && pnpm check && pnpm test:browser` 순서로 재검증.

## 2026-10-16 — F17/F18/F19 직렬화 계약 회귀 보강

- F18 제목 제한을 validator와 동일하게 1000자로 정렬.
- F19 SerializedImageQuilt의 width/height 필수화. 누락 입력은 런타임 validator에서 거부.
- F17/F18/F19의 serialized JSON에 대한 validator 정상·오류 매트릭스 추가.
- E027 기록. 실행 환경에서 GitHub DNS 접근 불가 및 pnpm 미설치 상태를 재확인; 빌드·테스트 미실행, 완료 체크 보류. CI 없음.
- 후속: Node 생성/편집/발행 HTML 계약까지 확대하고, 실행 가능 환경에서 pnpm check 및 browser regression 검증.

## 2026-10-16 — F15 fullwidth 순수 HTML 발행

- `packages/render/src/index.ts`: tufte-fullwidth를 div.fullwidth로 렌더링. 자식 블록 구조 유지, HTML escape는 공통 serializer 사용.
- `packages/render/src/profile.ts`: F15 발행 지원 목록 추가.
- `packages/render/test/render.test.mjs`: 중첩 paragraph/quote, escape, 입력 불변성, 금지된 중첩 fullwidth 진단 회귀 테스트 추가.
- 실제 빌드·테스트 실행 미확인. CSS/반응형 시각 회귀까지 확인 전 F15 완료 체크 보류. CI 없음.
- 다음: F17 code block의 pre/code 구조와 tab/linebreak 보존 렌더링, 이후 F18 embed의 iframe 안전 정책.

## 2026-10-16 — F17 code 발행 기본 경로

- 순수 렌더러에서 tufte-code를 pre/code로 출력, text/tab/linebreak의 정확한 공백·개행을 보존하고 HTML 특수문자를 escape.
- tree.ts에 pre 태그 허용. render profile에서 code/tab/code-highlight를 등록하되 language 및 highlightType 정보의 실제 발행은 아직 미구현이므로 fail-closed 진단.
- 공백/이스케이프/미지원 메타데이터 테스트 추가. 기존 미지원 노드 회귀 테스트는 F18 embed로 교체하여 F17 지원과 충돌하지 않도록 조정.
- 빌드 및 테스트 실행 미완료; CSS/시각 회귀와 language/highlight 발행을 검증하기 전 F17 완료 체크 보류. CI 없음.
- 다음: F18 iframe 안전 속성, 화면 비율과 CSP를 검토하고 순수 HTML 렌더러를 확장.

## 2026-10-16 — F18 iframe HTML 발행

- `packages/render`: YouTube/Vimeo 허용 URL은 document validator에서 검증하고, 순수 renderer는 iframe(title, lazy loading, strict-origin-when-cross-origin, sandbox, allowfullscreen)을 figure/div wrapper에 생성.
- aspectRatio 숫자를 iframe width=960 및 계산된 height로 출력, 반응형 CSS로 너비 100%와 intrinsic ratio를 사용하도록 구성. inline style은 사용하지 않음.
- F18 정상 출력·HTML escape·sandbox·URL 거부 테스트 추가. 이전 미지원 노드 테스트는 F19 ImageQuilt로 변경.
- 실제 빌드·브라우저 테스트 및 provider별 iframe 재생 호환성·CSP 검증 미완료. F18 완료 체크 보류. CI 없음.
- 다음: 렌더링 보안 정책과 iframe CSS 실제 동작 검증, F19 ImageQuilt 발행 및 asset 일치 검증.

## 2026-10-16 — F19 ImageQuilt HTML 발행

- `packages/render/src/index.ts`: tufte-imagequilt를 class=imagequilt, 원본 width/height, escaped alt/src를 갖는 img로 출력.
- `packages/render/src/profile.ts`: F19 노드를 지원 목록에 추가. `packages/render/styles.css`: figure 내부 imagequilt 반응형 최대 너비 및 자동 높이 지정.
- renderer tests: 기존 미지원 F19 회귀 테스트를 지원 기대값으로 갱신; 자산 메타데이터 일치 정상 발행, URL/크기/누락 asset ID 거부, 입력 불변성 테스트 추가.
- 실제 pnpm check, unit/browser 테스트 미실행. F19 완료 체크 보류, CI 생략 유지.
- 다음: 누적 렌더러 계약 감사, 실제 테스트 실행 환경 복구 및 문서/에디터/렌더러 end-to-end 회귀.

## 2026-10-16 — F18/F19 편집기·발행 HTML 정적 계약 대조

- F19 ImageQuilt exportJSON이 필수 width/height를 항상 포함하도록 변경 (타입 선언과 실제 JSON 일치).
- F18 EmbedNode.exportDOM이 발행 renderer와 동일한 iframe sandbox/referrer 정책, width/height, wrapper class를 사용하도록 조정.
- E028 기록. 현재 Node.js v22.16.0이지만 pnpm 없음; GitHub git 원격은 DNS 해석 실패. 실제 TypeScript 빌드, node/browser 테스트는 미실행. CI 없음.
- 후속: 로컬 검증 환경 복구 및 전체 테스트 통과 전 체크리스트 완료 표시 금지.

## 2026-10-16 — 다른 대화 반영분 전체 로컬 검증 완료

- 기준 main d78f4559826e13bfcccbdfec4a238613ce096011. 기존 로컬 P2.2 작업을 별도 보존하고 최신 main worktree에서 감사했다.
- 최초 check는 inspectStoredDocument 구문 손상으로 실패했고, 수정 후 진단 기대값·JSON 저장 값 비교·golden 누락을 발견/수정했다(E042–E044).
- 단위 140/140 PASS(document47/lexical67/render26), skip/fail/todo0. 실제 SQLite CAS·backup/restore 오류 주입 및 headless History reset 포함. 고정 Lexical golden을 실제 생성·검토해 필수화했다.
- 브라우저 6개 파일 전체 PASS. 기존 5개 회귀와 신규 publication 검사: 실제 정의목록/cite 편집, pre>code 공백/방향/정렬, 정상 자체 SVG, 5 embed 비율×5폭, CSP script-src none/style-src self. namespace 옛 selector, Vite 재탐색, iframe 비율/폭 및 코드 DOM 구조를 수정(E045–E049)했다.
- frozen install/typecheck/build/inventory72/diff check PASS. CI 실행/추가 없음. editor 번들516.28kB(gzip161.82kB) W001 유지.
- 상세 [검증 보고서](archive/VERIFICATION_2026-10-16.ko.md), [R14](LOCAL_VERIFICATION_R14.ko.md), [노드 범위](P2_NODE_COVERAGE.ko.md). 과거 ‘미실행’ 기록은 이력을 보존하고 현재 보고서로 갱신한다.
- R01/R04/R06–R09/R12/R14 및 R03.a/b/c는 현행 지원 계약의 검증 범위에서 체크했다. R02/R03.d/R05/R10/R11/R13, P2.2–P7 및 전체 F표는 미완료. 웹폰트/OS IME/타 브라우저/접근성/provider 재생/블로그 운영을 검증했다고 주장하지 않는다.

## 2026-10-16 — R02 전체 노드 왕복 완료

- 기준 main457ed661f7e0ddc19c611e466c1a7b3f3b4e0f6d. TUFTE_NODES/CLASSES/TYPES/TESTED_LEXICAL_VERSION을 공개하고 예제 React 및 unit/browser 하네스를 같은33종 registry로 통일했다.
- 실제0.52.0에서 전체 document golden을 생성했다. node type 전수·대표 enum/nullable/asset/table variant·두 차례 실물 왕복·v2 migration 및 타입별 unknown field/future version 원자적 거부를 검사한다. normal 테스트는 golden을 쓰지 않는다.
- 추가 경계 점검에서 code-highlight null 소실(E050)을 발견해 전용 클래스/factory로 보존했다. facade 타입 미노출(E051)과 같은 type replacement 충돌(E052)도 수정·검증했다. M043–M045 적용.
- pnpm check178/178(document47/lexical104/render27), skip/fail/todo0. browser7개 전체 PASS; 실제 예제에서33종 문서 열기→term 입력→저장→재열기 및 null token/note ID/구조 보존. frozen install/diff check PASS. CI 없음.
- R02 체크 완료. 코드 syntax metadata 발행·공식 highlighter plugin 연동, 신규 삽입 명령/속성 UI, 복구 UX, 폰트/접근성은 별개 후속이다. editor JS557.00kB(gzip171.59kB) W001 유지.
- 증거: [R02 보고서](ROUNDTRIP_R02.ko.md), src/nodes.ts, CodeHighlightNode.ts, all-nodes.test.mjs, 전체 golden, tests/all-nodes-browser.mjs. 다음 R03.d 실제 문서 교체 history integration.


## 2026-10-16 R03.d — 문서 교체 history 통합 완료

- 일반/이관 loader와 실제 예제 복원에 공통 replaceEditorDocumentState 적용. 성공 시 이전 undo/redo 삭제, 새 문서를 첫 수정의 undo 기준으로 등록. 실패한 입력은 문서/이력 보존. 반복 로드도 같은 정책.
- [통합 계약](HISTORY_R03.ko.md): HistoryPlugin 등록, update 밖 호출, 기준 재설치의 listener 중복 가능성, 공유 history 및 Yjs 범위 명시. 레이아웃 예제 삽입은 기존 편집 이력 유지.
- 실제 registerHistory 두 loader 흐름 및 React UI 복원/첫 수정/실패 후 redo/재열기 검사. check180/180(document47·lexical106·render27, fail/skip0), browser7, diff check 통과. CI 생략.
- E053(clear 후 첫 수정 기준 소실)/E054(test double 통합 누락)와 M046/M047 기록·반영·검증. R03.d 및 현행 R03 완료 체크. 다음 R05. 전체 P2–P7 기능 완료를 뜻하지 않는다.


## 2026-10-16 R05 — 무효 레이아웃 복구 완료

- structureRecovery.ts의 비파괴 검사/문제 위치 이동, 실제 예제 복구 패널·undo 가능한 checkpoint 복구·항상 노출된 복구 사본 열기 구현. 자동 삭제나 임의 이미지/표 생성 없음.
- 무효 raw 상태는 별도 recovery localStorage에만 저장. 일반 저장 보호, prototype HTML 생성 차단 및 정본 renderArticle 전체 발행 차단. [정책](STRUCTURE_RECOVERY_R05.ko.md)에 전체 validator와 구조 검사 차이/메모리 checkpoint 제한 명시.
- check187/187(document47·lexical112·render28, fail/skip0), browser7, diff check 통과. E055/E056 및 M048/M049 기록·반영. CI 생략. R05 체크, 다음 R10.


## 2026-10-16 R10 — 텍스트 포맷 편집·발행 완료

- React 툴바에 밑줄/취소선/마크, 결합 decoration 및 light/dark 마크 CSS 연결. 본문·굵은 주석·링크에서 각 비트/조합/해제/undo·redo/내부 수정/저장 재열기를 검증했다.
- 실제 clipboard의 전체 주석 payload 교체에서 컨테이너 유실(E058)과 첫 수정의 빈 중간 상태(E059)를 수정. 기존 noteId/kind 및 포맷·주변 본문 보존, forward/backward 회귀 통과. E057의 전체 링크 교체는 기본 입력 의미로 별도 문서화.
- 정본 renderer의 u/s/mark 의미·URL·주석/strong 관계 및 실제 결합 CSS 확인. [계약](TEXT_FORMAT_R10.ko.md). check189/189(document47·lexical114·render28, fail/skip0), browser8 및 대상 clipboard 실행 통과. diff check 통과. CI 생략. R10 체크, 다음 R11.


## 2026-10-16 R11 — 실제 SQLite 공개 snapshot 생명주기 완료

- packages/blog 신설: 동기 SQLite 전용 SqlitePublicationStore, 별도 snapshotVersion1 SQL 저장 모델, SHA-256 snapshot ID/읽기 검증, immutable/retained triggers. 기존 draft document/metadata schema는 확장하지 않았다.
- 전체 draft revision+발행 generation 재검사 후 INSERT/공개 pointer를 한 transaction으로 전환. firstPublishedAt 보존, 비공개·재발행·과거 snapshot 조회, asset manifest 보존, slug 변경 거부, caller alias 차단. draft CAS 생성 시각 불변/updatedAt 역행 거부도 구현.
- blog12개: 실제 SQLite 전체 생명주기·두 연결 경쟁·preflight 중 draft 변경·asset/render 및 insert/pointer 실패·close/reopen·checksum 손상·옵션 mutation·시간 불변식 통과. [계약](PUBLICATION_LIFECYCLE_R11.ko.md), packages/blog/README.md.
- check201/201(document47·lexical114·render28·blog12, fail/skip0), browser8, frozen offline install, diff check 통과. E060/M053 기록·반영. CI 생략. R11 체크, 다음 R13. P5 filesystem/redirect/SSG/feed/실제 자산GC·인증·배포는 미완료.


## 2026-10-16 R13 — 라이선스 및 폰트 전략 검증 완료

- 소유자의 기존 GPL-3.0-only 유지·콘텐츠/코드 구분·외부 기여(DCO 권장/CLA 없음) 방침을 CONTRIBUTING과 [R13 계약](LICENSE_AND_FONTS_R13.ko.md)에 공개. prepack 고지 복사 및 실제4개 tarball의 JS/타입/문서 왕복/SQL export 검사 통과. private 유지, 배포/발행하지 않았다.
- 공식 Adobe Serif KR2.003/Sans KR2.005 고정 commit/해시. OFL reserved name에 따라 수정본 이름 변경, 대표4그룹×2family WOFF2 45,172bytes 생성. 전체 생산 글리프/굵기와 제품 연결은 P4.
- 8개 문자샘플+6개 노트/캡션/표 위치 원본 OTF 대조, cmap/hmtx/name 및 WOFF2/CSS/manifest 재생성 byte 일치. Latin-only 요청0, 혼합8, self CSP·150ms fallback→custom swap 확인. 기본 환경에 한국어 시스템 fallback이 없음을 유지하고 별도 fontconfig에서는 실제 SourceHanSansKR fallback glyph 사용 확인.
- check201/201(document47·lexical114·render28·blog12, fail/skip0), browser9, package4 tarball 소비/타입, frozen offline install, diff check 통과. 원본/지연/차단/별도 한국어 fallback 대상 검사도 추가 통과. E061–E066/M054–M059 기록·반영. CI 생략. R13 체크, R01–R14 선행 안정화 완료. 다음 P2.2.


## 2026-10-16 P2.2.a — 섹션·본문 블록 명령 완료

- registerSectionCommands 및 root 묶기/section 추가·블록 앞 분할·속성 일치 병합/paragraph·h2·h3 변환 명령과 실제 툴바 연결. 원본 rich payload·note ID·선택 offset·직렬화 속성 보존, 무효 selection/주석/표 셀/다중 블록/속성 불일치 거부. [계약](SECTION_COMMANDS_P22A.ko.md).
- 신규13개 단위/통합 및 실제 React 명령·undo/redo·저장/재열기·정본 renderer 검사. 패키지 fresh declaration 소비에도 새 명령 API 추가. check214/214(document47·lexical127·render28·blog12, fail/skip0), browser10, package4, frozen/diff 통과.
- E067 fixture 구문/E068 상태 관찰 순서 및 M060/M061 반영. CI 생략. P2.2.a만 체크. P2.2.b/c/d와 전체 F표는 계속 미완료.

## 2026-10-16 P2.2.b — 대화 통합 및 인라인 명령 착수

- 다른 대화의 최신 main과 체크리스트를 재조회: R01–R14 완료, P2.2.a 완료(check214/browser10/package4), 다음은 P2.2.b. 이전 대화의 검증 수치를 이번 환경의 재실행으로 혼동하지 않는다.
- packages/lexical/src/inlineCommands.ts 신규: SET_TUFTE_SPAN_KIND_COMMAND, registerInlineCommands. 기존 span에서 같은 요소 내 selection만 허용하고 IME 중·무효 kind·다른 span 선택은 진단 후 원자적 거부. 기존 자식과 note ID 보존.
- packages/lexical/src/index.ts export 및 lexical/test/inline-commands.test.mjs의 변경·거부 회귀 테스트 추가.
- 이번 변경의 로컬 pnpm check/browser는 미실행. P2.2.b 완료 체크 보류. CI 추가 없음.
- 다음: 테스트 실행, selection/history 및 실제 React 연결; 목록/정의목록 명령, F03/F05/F06 통합 회귀.

## 2026-10-16 P2.2.b 정의목록 명령 추가

- definitionCommands.ts 신규: 섹션 블록 뒤 정의목록 삽입, 현재 정의목록에 term/description 쌍 추가, 잘못된 선택·IME 조합은 진단 후 거부. index.ts 공개 API 반영.
- 선택 안정성을 위해 새 항목은 편집 가능한 용어/설명 초기 텍스트를 포함.
- 테스트 파일 추가 시 연결 도구 요청이 안전 검사에 의해 차단되어 미반영. 실행 검증 미완료이며 P2.2.b 체크 보류.
- 다음: 테스트 추가/실행 및 React 연결, F03/F05/F06 검증, P2.2.c로 이동. CI 없음.

## 2026-10-16 P2.2.b — 정의목록 테스트·실제 편집기 연결

- `packages/lexical/test/definition-commands.test.mjs`: 기존 문단 보존·정의목록 삽입·term/description 쌍 추가 및 선택 부재 원자적 거부 테스트 작성. 이전 도구 차단 상태 해소.
- `examples/editor/src/main.tsx`: registerInlineCommands/registerDefinitionCommands 등록 및 툴바에서 span kind 전환·정의목록 삽입·항목 추가 호출. 기존 mouseDown selection 보존 규약 적용.
- 로컬 환경에서 pnpm/저장소 checkout 미확보로 이번 커밋의 빌드·브라우저 테스트 실행은 아직 미검증. CI 없음. P2.2.b 체크 보류.
- 다음: 테스트 실제 실행, 명령 동작·undo/redo 및 F06 구조 검증, ol/ul 목록 명령 추가.

## 2026-10-16 P2.2.b — 목록 명령 회귀 및 스키마 경계

- 최신 main에서 listCommands.ts 및 React 툴바 연결이 이미 존재함을 확인해 중복 구현을 피함.
- packages/lexical/test/list-commands.test.mjs 추가: bullet 목록 삽입, 기존 문단 보존, 항목 추가, 잘못된 kind/selection 원자적 거부.
- listCommands.ts의 삽입 허용 위치 검사를 document NODE_SCHEMA['tufte-section']에서 직접 도출하도록 변경. 중복 허용 목록 제거.
- 사용자가 테스트는 Work에서 일괄 처리한다고 지시함. 이번 변경의 실행 테스트는 보류하며 P2.2.b 체크하지 않음. CI 없음.
- 다음: P2.2.c 인용문/출처/epigraph/section footer 편집 명령과 회귀 테스트 구현.

## 2026-10-16 P2.2.c — 인용 구조 편집 명령 착수

- quotationCommands.ts 신규: INSERT_TUFTE_QUOTATION_COMMAND (quote/epigraph/section-footer), APPEND_TUFTE_ATTRIBUTION_COMMAND (quote 내부 출처 및 cite). 잘못된 selection/IME/중복 출처는 진단 후 거부; 섹션 삽입 위치는 NODE_SCHEMA 기준 검증.
- 라이브러리 공개 API 및 React 툴바 연결, quotation-commands.test.mjs 회귀 코드 추가.
- 사용자 지시에 따라 테스트 실행은 Work 일괄 검증으로 이관. 실제 검증 전 P2.2.c 완료 체크하지 않음. CI 생략.
- 다음: 인용 구조의 직렬화·DOM·발행 renderer 교차 검토, P2.2.d 통합 검증 자료 준비.

## 2026-10-16 P2.2.d — 정적 계약 점검 및 Work 검증 인계

- quotationCommands.ts: 출처 삽입 대상 quote의 부모가 NODE_SCHEMA에 허용된 구조인지 추가 검사. 잘못된 구조에 대한 변형 거부.
- docs/P22_WORK_VERIFICATION.ko.md: P2.2.a–c 명령별 성공·거부 계약, JSON/renderer 왕복, undo/redo, selection/IME 및 명령 비동기 관찰 검증 체크리스트 작성.
- 사용자가 테스트는 Work에서 일괄 처리하기로 결정함. 이 대화에서는 테스트 미실행, P2.2.d/F01–F09 완료 표시 보류. CI 없음.
- 다음: P2.3 F10–F19의 미구현 편집 조작과 데이터/발행 경계 정적 검토를 진행하되 Work 결과와 충돌하지 않도록 검증 기록 분리.

## 2026-10-16 P2.3 — F13/F14 그림 편집 명령 착수

- packages/lexical/src/figureCommands.ts: INSERT_TUFTE_FIGURE_COMMAND (src/alt/optional caption/width) 및 SET_TUFTE_FIGURE_WIDTH_COMMAND (body/fullwidth) 신규. 섹션·노트·IME·입력값 검증, history push, 공개 API 등록.
- packages/lexical/test/figure-commands.test.mjs: 이미지/캡션 구조와 기존 문단 보존, 잘못된 URL·선택 거부 테스트 코드 추가.
- 사용자 지시에 따라 실행 테스트는 Work에서 일괄 진행. 구현의 빌드·테스트 통과를 주장하지 않으며 P2.3/F13/F14 체크는 보류. CI 없음.
- 다음: 그림 명령 React UI 연결, width 변경 선택 접근성 및 figure 내부 marginnote/asset 경계 보완.

## 2026-10-16 P2.3 — 그림 명령 UI 연결

- registerFigureCommands의 CaptionNode 등록 전제 검사 보강.
- examples/editor/src/main.tsx에 그림 삽입 URL/alt/caption 입력, 본문 폭·전체 폭 명령 버튼 추가. 기존 toolbar selection 유지 방식 사용.
- 현재 width 명령은 figure 내부의 collapsed selection이 있어야 하며, 삽입 직후 이미지 노드 선택/캡션 없는 figure에서의 접근성은 Work 통합 검증 및 후속 UX 보완 대상.
- 테스트 실행은 사용자 지시에 따라 Work에서 일괄 처리. F13/F14 및 P2.3 체크 보류, CI 없음.

## 2026-10-16 P2.3 — 그림 선택 UX 보완

- SET_TUFTE_FIGURE_WIDTH_COMMAND: 기존 collapsed range selection에 더해 단일 figure/image node selection, 섹션의 element offset이 가리키는 figure도 대상으로 허용. IME 조합 및 노트 내부 selection은 거부.
- 섹션 offset 해석은 anchor.type==='element'일 때만 수행해 텍스트 offset과 혼동하지 않음.
- 실행 테스트는 Work 일괄 처리 대기. 신규 선택 분기·undo/redo·caption 없는 figure 검증이 필요. CI 없음, 완료 체크 보류.

## 2026-10-16 저장소 이름 변경

- GitHub 저장소 이름을 yunskim/lexical-tufte-css로 변경한 것을 API로 확인. README 제목·저장소 URL 갱신.
- npm 워크스페이스/패키지 식별자(@lexical-tufte/*)는 공개 API 호환성을 위해 그대로 유지. 저장소 rename과 패키지 rename을 혼동하지 않음.
- 후속 GitHub 작업은 yunskim/lexical-tufte-css를 정본 주소로 사용. CI 생략, Work 일괄 테스트 정책 유지.

## 2026-10-16 P2.3 — 그림 자산 메타데이터 보존

- INSERT_TUFTE_FIGURE_COMMAND에 assetId/imageWidth/imageHeight 옵션 추가. isIdentifier 및 양의 안전한 정수 검증 후 InlineImageNode에 전달해 직렬화 필드를 유지.
- figure-commands.test.mjs에 assetId/width/height 직렬화 필드 확인, 잘못된 식별자·음수 크기의 원자적 거부 회귀 코드 추가.
- 외부 자산 스토어 업로드/조회 연동은 아직 구현하지 않음. 기존 자산 참조를 편집 문서에 전달하는 범위만 지원.
- 테스트 실행은 Work 일괄 처리 대기. P2.3 완료 표시 보류, CI 없음.

## 2026-10-16 P2.3 — F13 그림 내부 marginnote 삽입

- INSERT_TUFTE_FIGURE_MARGINNOTE_COMMAND 추가: 선택된 figure 내부에 marginnote 삽입, noteId 형식·문서 전역 중복 검사, IME/선택 조건 검사, history push, caption 앞 배치.
- 공개 API 및 examples/editor의 그림 여백 주석 입력 버튼 연결.
- noteId 자동 생성, 이미지 업로드, 그림-주석 이동/복사 시 ID 재발급, 렌더러·접근성·undo/redo 검증은 후속 작업.
- 테스트 실행은 Work 일괄 처리 대기. P2.3/F13 체크 보류, CI 없음.

## 2026-10-16 P2.3 — 그림 주석 ID/클립보드 회귀 보강

- figureCommands의 문서 전체 주석 ID 검색을 기존 $collectNoteIds()로 공통화하여 검사 경로 중복 제거.
- figure-commands.test.mjs에 figure 내 marginnote 삽입 순서, kind/ID/내용, 중복 ID 거부 및 중첩 figure 복사 노드의 $reidentifyPastedNotes ID 재발급 검증 코드를 추가.
- 실제 DOM clipboard 이벤트 연결·브라우저 복사/붙여넣기·undo/redo 검증은 Work에서 별도 확인 필요. 테스트 실행하지 않음, CI 생략, 체크리스트 완료 보류.

## 2026-10-16 P2.3 — 그림 포함 cut/paste 주석 ID 처리

- React 편집기 CUT_COMMAND의 cutIds 수집을 RangeSelection/NodeSelection 양쪽으로 확대하고, 선택된 figure 하위 NoteNode를 재귀적으로 수집하도록 수정.
- $reidentifyPastedNotes에서 cutIds가 중복 등장하는 입력에 대해 첫 원본 ID만 보존하고 후속 동일 ID는 새로 발급하도록 방어.
- 실제 브라우저 clipboard 이벤트, CUT_COMMAND와 SELECTION_INSERT_CLIPBOARD_NODES_COMMAND 간 이벤트 순서, 편집·삭제·undo/redo는 Work 검증 대기. 실행 테스트 없음, CI 생략, 체크리스트 완료 보류.

## 2026-10-16 P2.3 — clipboard ID 재검토

- $reidentifyPastedNotes의 기존 existing 집합이 붙여넣기 payload 내 중복을 이미 차단하므로 중복 processed 집합을 제거.
- 문서에 이미 연결된 그림의 동일 noteId가 cutIds에 포함되어도 기존 문서 ID와 충돌하면 재발급되는 회귀 케이스 추가.
- 실제 cut 후 노드가 분리된 경우 원본 ID 보존, DOM paste 이벤트, undo/redo, figure note 삭제는 Work 검증 대기. 테스트 실행하지 않음, CI 생략.

## 2026-10-16 P2.3 — 그림 내부 marginnote 삭제

- REMOVE_TUFTE_FIGURE_MARGINNOTE_COMMAND(noteId) 추가. 선택된 FigureNode의 직접 자식 marginnote만 대상으로 하며, ID 형식·선택·존재 검증과 history push 처리.
- packages/lexical 공개 API 및 examples/editor의 그림 여백 주석 삭제 버튼 연결.
- docs/PLAN.ko.md의 저장소 정본 URL을 lexical-tufte-css로 정정.
- 삭제/삽입/undo/redo와 브라우저 동작 테스트 실행은 Work 일괄 처리 대기. CI 생략, F13 완료 체크 보류.

## 2026-10-16 P2.3 — 그림 여백 주석 수정과 삭제 회귀

- UPDATE_TUFTE_FIGURE_MARGINNOTE_COMMAND({noteId,text}) 구현 및 공개 API/React 예제 버튼 연결. 선택된 figure의 직접 자식 marginnote에 한정, ID/본문 검사, 동일 본문 no-op, history push.
- figure-commands.test.mjs에 주석 텍스트 변경과 삭제 후 figcaption/이미지 형제 유지 검증 추가.
- 명령 기반 수정은 기존 rich phrasing을 일반 텍스트로 대체하므로 링크·강조 유지 편집과 구별. 실제 Undo/Redo 및 브라우저 편집 테스트는 Work 일괄 실행 대기. CI 생략, F13 완료 체크 보류.

## 2026-10-16 P2.3 — Work 검증 인계 확대

- figure-commands.test.mjs에 잘못된 수정 내용·존재하지 않는 ID에 대한 원자적 거부 테스트 추가, 연결된 cut payload 테스트 이름을 실제 의미에 맞게 수정.
- docs/P23_WORK_VERIFICATION.ko.md 신규 작성: figure/주석 삽입·수정·삭제, Undo/Redo, Node/Range clipboard, 자산 참조, 발행 HTML·반응형·접근성 및 비동기 commit 경계 확인.
- 테스트 실행은 Work로 이관; 아직 통과 증거 없음. CI 생략, 완료 체크 보류.

## 2026-10-16 P2.3 — 오류 대책 재점검

- figure-commands.test.mjs의 중복 ID fixture가 고정 ID 생성기를 사용하여 두 번째 재발급에서 최대 100회 충돌 후 throw할 수 있던 오류를 수정. 서로 다른 ID 2개를 기대하도록 변경. 실행 검증 대기.
- E059/M052(빈 NoteNode 중간 상태 방지) 재점검 결과 UPDATE_TUFTE_FIGURE_MARGINNOTE_COMMAND의 note.clear() 후 append 경로가 같은 위험을 재도입했음을 확인. 새 자식 append→기존 자식 remove 순서로 수정.
- P2.3 Work 검증에서 주석 수정 후 selection·Undo/Redo 및 자식 구조 확인 필요. 테스트 실행하지 않음, CI 생략, 완료 체크 보류.

## 2026-10-16 P2.3 — figure note 교체 선택 보존

- E059/M052 재발 방지에 따라 figure note 텍스트 교체를 새 자식 추가→새 텍스트 선택→기존 자식 제거 순서로 변경.
- figure-commands.test.mjs에 교체 직후 RangeSelection이 새 텍스트 끝에 유지되는지 검사하는 회귀 추가.
- 실행 테스트 및 브라우저 Undo/Redo 검증은 Work 대기, CI 생략, F13 완료 보류.

## 2026-10-16 P2.3 — 클립보드 cut ID 무효화

- React 예제 COPY_COMMAND에서 이전 CUT_COMMAND로 수집된 cutIds를 초기화하도록 변경하고 cleanup을 등록. 잘라내기 후 복사 전환의 stale ID 위험 완화.
- P23_WORK_VERIFICATION.ko.md에 cut→copy→paste 및 clipboard 이벤트 순서 검증을 추가. 외부 앱 clipboard 변경·취소된 copy/cut의 provenance는 미해결 제한.
- 테스트 실행하지 않음, CI 생략. Work 검증 후 완료 여부 판정.

## 2026-10-16 P2.3 — 오류/대책 문서 정기 점검

- E069–E071에 최근 figure note 테스트 ID factory, 빈 NoteNode 교체, cut→copy provenance 문제를 실제 원인·수정·미검증 상태로 등록.
- M062–M064에 고유 ID 생성 계약, 새 자식 선택 후 이전 자식 제거, clipboard 상태 전환 규칙을 추가. E059/M052 및 E067/M060 재점검.
- Work 일괄 실행과 브라우저 검증 전까지 수정 사항을 verified로 승격하지 않음. CI 생략.

## 2026-10-16 P2.3 — 코드 블록 삽입 API 착수

- `packages/lexical/src/codeCommands.ts`: INSERT_TUFTE_CODE_COMMAND 및 registerCodeCommands 추가. payload text/width/language 검사, 최상위 section의 선택 위치 및 IME/노트 중첩 거부, history tag 처리.
- `packages/lexical/src/index.ts`에 공개 API export 추가.
- 아직 React 예제 등록·회귀 테스트·빌드/실행 검증 전. Work 일괄 검증 대기, CI 생략, P2.3 체크 미완료.

## 2026-10-16 clean checkout 검증 피드백 대응

- 외부 Work 검증 보고: Node 22.22 clean checkout에서 루트 pnpm check의 blog typecheck가 render 선행 빌드 누락으로 실패. 루트 typecheck를 pnpm build → pnpm -r typecheck로 변경.
- Lexical 명령 테스트 9건의 비동기 커밋 읽기 실패 보고에 따라 definition/figure/inline/list/quotation 5개 테스트 파일의 dispatchCommand 뒤에 discrete update flush를 추가. 실제 회귀 성공 여부는 재실행 전 미확정.
- 설계 검토에서 저장소 책임 혼재, 파일/SQLite 정본 불일치, snapshot purge, v2→v1 렌더 변환, invalid draft 복구 슬롯을 후속 높은 우선순위로 식별.
- 이 변경 이후 pnpm check·browser·package 검증을 아직 실행하지 않음. CI 생략. 과거 README 검증 개수를 현재 통과 결과로 인용하지 말 것.

## 2026-10-16 발행 purge·무효 편집 복구 설계

- `docs/PUBLICATION_PURGE_AND_RECOVERY.ko.md` 신규: 현재 snapshot 불변 트리거/FK, 긴급 비공개와 영구 purge 분리, 감사·권한·generation 재검사, 백업/CDN 삭제 범위, 정식 posts_v2와 격리된 무효 Lexical 복구 슬롯의 저장·충돌·보안 계약 정의.
- SQL migration·purge API·recovery adapter는 미구현. Work 검증 전 설계 완료를 기능 완료로 표시하지 않음. CI 생략.

## 2026-10-16 editor recovery v1 초기 구현

- blog/sql/002_editor_recovery_v1.sql에 정식 posts_v2와 분리된 세션별 복구 슬롯 추가.
- blog/src/recovery.ts에 원본 JSON 복구 저장/읽기, 2MB 크기 제한, sequence CAS, BEGIN IMMEDIATE, SHA-256 checksum 검증 추가. blog 공개 API에 export.
- blog/test/recovery.test.mjs에 구조적으로 무효한 JSON의 복구, stale CAS, 변조, 잘못된 JSON/크기 회귀 fixture 추가.
- 아직 실행 검증 전. 편집기 자동 저장 UI, 복구 선택, 권한/보존 정책, purge 구현은 미완료. CI 생략.

## 2026-10-16 복구 슬롯 CAS 삭제 및 세션 격리

- SqliteEditorRecoveryStore.remove(postId,sessionId,expectedSequence): BEGIN IMMEDIATE에서 현재 순번 비교 후 해당 슬롯만 삭제; stale/missing 요청은 RECOVERY_CONFLICT.
- recovery.test.mjs에 두 번째 저장 이후 stale 삭제 거부, 정상 삭제, 다른 session 보존 회귀 추가.
- 테스트·빌드 실행은 Work 일괄 검증 대기. CI 생략. 자동 저장/복구 UI·호스트 권한·보존 정책·purge 구현은 아직 미완료.

## 2026-10-16 브라우저 자동 복구 저장 초기 연결

- examples/editor/src/main.tsx: Lexical update listener에서 내용 변경 시 800ms debounce로 현재 JSON을 localStorage 복구 슬롯에 저장, 성공/실패 상태와 복구본 존재 여부 표시, 복구 버튼 연결.
- 이 예제는 SQLite recovery store와 연결되지 않으며 세션 CAS·서버 권한·보존 정책을 제공하지 않는다. 기존 수동 저장/정상 문서 슬롯과 구분한다.
- 아직 browser/typecheck/회귀 실행 전. 타이머 종료 시 pending write가 취소되는 한계와 탭 충돌/스토리지 quota 문제는 후속 Work 검증 및 개선 대상. CI 생략.

## 2026-10-16 자동 복구 종료 flush

- editor 자동 복구의 마지막 미저장 EditorState를 보존하고 visibilitychange(hidden), pagehide, React cleanup에서 동기 localStorage flush를 시도하도록 변경.
- 오류 예방 M065 추가. 강제 종료, 브라우저 제한, 여러 탭 충돌은 여전히 미해결. 브라우저/타입/회귀 실행은 Work 대기; CI 생략.

## 2026-10-16 탭별 복구본 격리

- editor 예제의 localStorage 복구 키를 세션 UUID별로 분리하고 저장 시각 메타데이터 추가. storage 이벤트로 복구본 존재 여부 갱신.
- 복구 UI는 저장 시각 목록을 prompt로 선택하고 confirm 후 편집기 상태를 교체. 기존 v1 단일 키는 자동 이관하지 않음.
- 저장본 누적 정리, 세션 복원 식별자 지속성, 접근 제어, SQLite 연동, Work 브라우저 검증은 미완료. CI 생략.

## 2026-10-16 복구본 이관 및 보존 한도

- editor 예제에서 legacy v1 단일 복구본을 v2:legacy 슬롯으로 복사하고 복사본 확인 후 원본 삭제.
- 정상 메타데이터가 있는 일반 세션 복구본을 최신순 최대 12개로 제한. 읽을 수 없는 항목과 legacy 항목은 자동 삭제하지 않음.
- 복구 선택 prompt 취소(null)를 명시적으로 처리해 첫 항목이 잘못 선택되는 문제 방지.
- Work 브라우저/타입 테스트 미실행. 저장 공간이 이미 꽉 찬 경우 최초 새 복구본 기록은 여전히 실패할 수 있고, 복구본 정리 UI/SQLite 연결/권한 처리는 미완료. CI 생략.

## 2026-10-17 복구본 정리 정책 보완

- editor 예제에 세션별 복구본 목록·명시적 삭제·확인 UI 추가. 저장 실패 시 복구본 확인 안내.
- 기존 자동 최대 12개 정리 로직은 복구 가능성이 있는 유일한 사본을 예고 없이 삭제할 수 있어 제거함. 이전 진행 기록의 자동 정리 정책은 현재 코드에 적용되지 않음.
- 복구본 용량·보존 기간 정책과 SQLite 연동은 미완료. 실제 빌드/브라우저 테스트는 Work 검증 대기. CI 생략.

## 2026-10-17 복구본 JSON 내보내기

- editor 예제에 복구본 선택 후 원본 localStorage JSON을 파일로 내보내는 버튼 추가. 복구본 정리 전에 외부 보관 가능하며 손상된 문서를 임의로 파싱·수정하지 않음.
- 브라우저 다운로드 성공 보장 및 실제 검증은 아직 하지 않음. SQLite 연결, 복구 UI 개선, 자동 보존기간/용량 정책은 후속. CI 및 테스트 실행 생략(Work 대기).

## 2026-10-17 SQLite 복구 세션 목록 API

- `packages/blog/src/recovery.ts`: `SqliteEditorRecoveryStore.list(postId)` 추가. 해당 글의 복구 세션 메타데이터를 저장 시각 내림차순으로 반환하며 원본 payload는 반환하지 않는다.
- 입력 ID 검증 및 DB 조회 실패 진단을 유지한다. 원본 조회·무결성 검사는 기존 `read`를 사용한다.
- 테스트·타입 검사·브라우저 검증은 사용자 요청에 따라 일괄 실행 시점까지 보류. CI 생략. 완료 판정 보류.
- 다음: 복구 목록 조회의 회귀 테스트 코드 작성, 호스트 저장소 어댑터 계약과 편집기 연결 경계 정의. 브라우저 localStorage를 SQLite 정본과 혼동하지 않는다.

## 2026-10-17 복구 HTTP 경계 회귀 코드 및 입력 강화

- `packages/blog/test/recovery-http.test.mjs`: GET 목록/원문 읽기, PUT CAS, DELETE CAS, 권한 거부, 경로·본문 불일치, 지원하지 않는 메서드 회귀 코드 추가.
- `packages/blog/src/recoveryHttp.ts`: 요청 본문의 `checksum` 필드 제공을 명시적으로 거부하고 서버 저장소가 계산하도록 강제. 위조 checksum 입력 회귀 추가.
- 실행 테스트·타입 검사·브라우저 검증은 사용자 요청에 따라 보류. CI 생략. 완료 체크 보류.
- 다음: 실제 인증·CSRF를 포함하는 호스트 연결 및 브라우저 어댑터. 프레임워크 중립 dispatcher만으로 인증된 HTTP 서버가 만들어진 것은 아니다.

## 2026-10-17 브라우저 복구 클라이언트 회귀 코드

- `packages/blog/test/recovery-client.test.mjs` 추가: 경로·쿠키·CSRF 헤더·캐시 정책·CAS 요청 및 오류 응답 검사 코드.
- `packages/blog/src/recoveryClient.ts`: JSON 파싱 실패를 네트워크 오류와 구분하고 HTTP 성공 여부와 Result.ok의 불일치를 프로토콜 오류로 처리.
- 테스트·타입 검사·CI 실행은 사용자 지시로 보류. 브라우저 편집기 UI 연결과 실제 호스트 보안 구현 미완료.

## 2026-10-17 Python Recovery HTTP v1 계약 검증 준비

- FastAPI의 HTTPException/RequestValidationError를 공통 Result 오류 envelope로 매핑하는 코드를 추가하고 savedAt 시간대 유효성 검사를 추가했다.
- `apps/recovery-server/tests/test_contract.py`에 CAS·checksum·목록 metadata·삭제·권한 거부·입력 오류 계약 테스트 코드를 작성했다.
- 미완료: 실제 호스트 인증·CSRF, request body 상한, 오류 코드 전 범위 일치, Python↔TypeScript 공통 fixture, 테스트 실행. CI 생략.

## 2026-10-17 Python 서버 계약 정합성 점검

- 요청 본문 제한/Content-Type 조기 거부 응답에도 `Cache-Control: no-store`를 부여하도록 수정했다.
- Python 계약 테스트의 DELETE+JSON 호출을 `TestClient.request('DELETE', ..., json=...)`로 변경해 HTTPX 호출 규약과 일치시켰다.
- 테스트·CI는 실행하지 않았다. 인증/CSRF 운영 연결, Python–TypeScript 실행 상호운용 검증, 응답 코드 전 범위 점검은 미완료다.

## 2026-10-17 인증 우선 처리

- 복구 API 경로에서 본문 파싱 및 크기 검사 이전에 호스트 인증·게시글 접근권·변경 요청 CSRF 정책을 호출한다.
- 인증 거부 시 403 오류 envelope 및 no-store를 즉시 반환한다. 승인 결과는 요청 상태에 보존해 엔드포인트에서 중복 호출하지 않는다.
- 미인증 요청의 잘못된 Content-Type 우선순위 및 인증 콜백 1회 실행 회귀 테스트를 작성했다.
- 테스트/CI 미실행. 실제 호스트 제공자 연결과 실행 검증은 여전히 필요하다.

## 0.1.0-rc.1

P5 · E272 · M253. Portable Node.js server, three starter articles, media publication, published-post search and incoming links. Verified a clean install, isolated restore and the public playground with desktop and phone viewport sizes in Chromium. Physical phones, Windows and cross-browser playback remain unverified. Vector search and recommendations are optional provider contracts.

## Changes after v0.1.0-rc.1

P3 / P5 / P6 · E273, E274 · M254, M255. Authenticated readers can open a post in the editor and return to its public version. The playground opens the upstream example. Grouped menus share toolbar typography and the selection toolbar offers named Tufte styles. Original code now uses MIT. Existing release archives are unchanged. Physical device, screen reader and production acceptance remain tracked in #7 and #8.

## Inline references and library navigation

P3 / P5 · E275 · M256. The editor accepts multiword page, asset, task and thread triggers through a host provider. The blog exposes publications and uploaded media. The playground uses local examples. Asset library sits next to New page on the post list. Local checks passed for all eight packages, the host harness, the library and the portable blog at 375 and 1280 pixels in Brave and WebKit. Physical keyboards with a Korean IME, screen readers, physical touch devices and a live workspace provider remain unverified.

## 0.1.0-rc.2

Posts searches and opens articles. Assets manages files. Insert → Reference and inline completion share the host search provider. Tested the packaged browser flows in Chromium and WebKit at phone and desktop widths. Physical devices and native IME input remain unverified.

## 0.1.0-rc.3

The standalone React package ships the full same-origin editor frame and exposes JSON change, reference provider and asset insertion APIs. See distribution/editor and tests/standalone. New Commons credits use margin notes in both blog editors. Legacy captions remain intact. Browser checks cover 375 and 1280px, with simulated touch. Native mobile hardware and IME behavior remain unverified.
