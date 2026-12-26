# P6 수락 증거

이 표는 로컬 코드·빌드, 문서와 렌더러 계약, 브라우저 동작, 실제 사용자 환경을 구분한다. P6 시작 시 E/M 전체 색인을 검토하고 이전 Firefox 실행 실패, 합성 IME 종료, 패키지 의존성과 CSS 격리의 회귀를 먼저 확인했다.

이번 브라우저 수락 범위는 사용자 지시에 따라 macOS Brave 159.1.101.63으로 한정한다. 아래 WebKit 결과는 앞서 수집한 증거다. Firefox는 브라우저 범위를 넓힐 때 재검증한다.

| 기능 및 수락 조건 | 로컬 증거 | 실제 환경 |
| --- | --- | --- |
| F01–F09 · 구조, 제목, 타이포그래피, 인용 | 고정 공식 예제의 P4 비교, P6 HTML 제약 검사 및 JSON·HTML 재발행 일치 | Brave Chromium 159 및 Playwright WebKit 26.5. Firefox 종단 간 실행 대기 |
| F10–F13 · 편집 노트, 발표 이름, 발행 토글 | 키보드 Tab·Space, note 진입/복귀, 터치 에뮬레이션, 같은 페이지의 다중 노트와 CSS/JS 없는 본문 읽기 | 실제 스크린리더는 이번 수락에서 제외. 모바일 실기기 대기 |
| F14–F19 · 그림, 코드, 표, 동영상, ImageQuilt | 표 헤더 및 구조, 보존·거부와 그림 파일 확인, 코드 편집의 줄바꿈, 발행 HTML 제약 및 삽입 CSS | 영상 플레이스홀더·허용 URL·sandbox 속성 검사. 외부 영상 재생은 운영 환경 대기 |
| F20–F22 · 좁은 폭, 어두운 테마, 합본 | Brave·WebKit에서 375·759·760·761·1440px, 두 테마, 폰트 요청 차단, 글별 ID·노트 격리 및 가로 넘침 | 모바일 터치는 에뮬레이션. 다른 OS의 대체 글꼴은 환경별 수락 대기 |
| P6.2 · 접근성 | Brave의 375px 밝은·어두운 편집기와 영문 메뉴 3개, 펼친 발행 노트를 axe WCAG 2/2.1 A·AA 범위로 검사해 위반 0건을 확인했다. axe의 대비 확인 대상 총 422건은 실제 글자색과 불투명 배경색을 대조해 최저 10.95:1이었다. 본문 Tab 탈출, 메뉴 진입·방향 이동·Escape 복귀, 발행 노트 Space 열기·닫기와 Tab/Shift+Tab 왕복을 확인했다. | 현재 Brave 수락 범위 완료. VoiceOver는 사용자 지시에 따라 생략. 모바일 실기기와 실제 IME는 별도 대기. |
| P6.3 · 저장·복원·실패 | 선택한 HTML 요소·속성 제약, 공식 샘플과 저장 fixture, 조합 시 ID, 손상 JSON·UTF-8 거부, 자산 누락, 파일 교체와 복구 및 무변경 | 전원 장애 시 내구성·Windows 실제 저장은 운영 환경 수락 대기 |
| P6.4 · 성능 | 한글·라틴 본문 50,000자 및 노트 200개. 브라우저 입력 15회와 JSON 다운로드·파싱 5회, 워밍업 후 Node 렌더링 20회 | 로컬 데스크톱, 1440px, 디버그 트리 비활성 |
| P6.5 · 소비자가 설치한 패키지 | tarball 8개를 임시 소비자 환경에서 import·타입 검사·SSR 했다. Vite 청크의 모듈 목록을 검사해 서버 모듈이 들어오면 빌드 실패 | 로컬 Node 26과 workspace baseline. 블로그 로그인 청크 221.44 kB와 편집 청크 452.26 kB를 별도로 로드 |
| P6.6 · 한국어 IME | macOS Brave의 실제 두벌식 본문 입력과 조합 중 취소선 단축키, 저장·재열기·발행 통과 | [실행 조건](#macos-한국어-ime-확인) · 블록 조작은 P6.8 참조. 모바일 실기기 대기 |
| P6.7 · 호스트 | 로컬 HTTP 및 TW 오라클 테스트 서버의 공개·관리 응답, 세션, 권한, 백업·복원 검증 | [테스트 호스트 결과](#tw-오라클-테스트-호스트) 참조. 운영 배치의 권한과 백업 보존 정책은 별도 수락 대상이다. |
| P6.8 · 블록 조작 | Brave·WebKit에서 키보드·포인터·375px 터치, 드롭 거부·취소·합성 조합, 표 복제·Undo, JSON 저장·재열기 뒤 동일 HTML 및 편집기 마크업 부재 | Brave에서 macOS 두벌식 조합 중 이동·드래그 차단 및 확정 후 조작 통과(E244/M225). 터치 장치와 화면 낭독은 별도 |

## 성능 기준

시간 단위는 ms이다. 입력은 브라우저의 글자가 바뀐 시점까지, 저장은 다운로드 후 JSON을 읽을 때까지 측정했다. 렌더는 Node에 이미 읽힌 정본을 순수 HTML로 변환하는 시간이다. 첫 열기는 파일 가져오기와 편집기 설치를 포함한다.

| 관측 환경 | 첫 열기 | 입력 p95 | 저장 p95 | 렌더 p95 |
| --- | ---: | ---: | ---: | ---: |
| Mac arm64 Brave Chromium | 126 | 12 | 39 | 6 |
| Mac arm64 Playwright WebKit | 66 | 15 | 42 | 2 |
| 로컬 회귀 상한 | 1000 | 150 | 500 | 75 |

Playground를 기존 5173 포트에서 실행한 상태로 `pnpm test:p6-performance`를 사용한다. `TUFTE_PLAYGROUND_BROWSER` 및 `TUFTE_BROWSER_EXECUTABLE`을 지정해 같은 표본을 다른 브라우저에서 실행한다.

## 시각·접근성·호스트 회귀

- `TUFTE_VISUAL_EVIDENCE`를 지정하고 `node playground/test-responsive-publication.mjs`를 실행하면 화면 폭별 편집기/발행, 밝은/어두운 테마 PNG를 남긴다. 같은 표본으로 두 엔진에서 40장을 생성했다. 스크립트는 뷰포트 내부의 CSS 동작, 한글 제목, 이미지, 노트, 표와 DOM 계약을 함께 확인한다.
- `pnpm test:p6-accessibility`로 펼친 메뉴와 노트를 포함한 axe 및 키보드 회귀를 실행한다. axe가 수동 확인으로 분류한 텍스트는 실제 색 조합별 대상 수와 최저 대비를 JSON으로 남긴다. `TUFTE_A11Y_EVIDENCE`를 지정하면 메뉴 포커스와 열린 노트 상태를 8장으로 캡처한다. [Deque axe API](https://www.deque.com/axe/core-documentation/api-documentation/)
- `pnpm test:p6-host`로 실제 로컬 HTTP 요청과 예제 편집·공개 경로를 검사한다. JavaScript 없는 공개 응답은 Trusted Types를 제한하고, 관리 모드는 미리보기와 편집 DOM 호환성을 위해 현재 CSP를 유지한다. [MDN Trusted Types CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/require-trusted-types-for)

## P6.8 두벌식 블록 검사

아래 macOS 입력 환경에서 `TUFTE_PLAYGROUND_URL=http://127.0.0.1:5218/ pnpm test:macos-korean-ime --blocks`를 실행한다. 별도 Brave 창이 닫힐 때까지 키보드와 포인터를 사용하지 않는다. Swift가 두벌식으로 ‘한글’을 입력하고 공백 전에 대기한다. 조합 중 메뉴를 열면 포커스가 바뀌므로 등록된 이동 명령을 직접 호출하고, 핸들 드래그는 Playwright 포인터로 실시한다. 이동 명령과 드래그 모두 본문·순서를 유지하고 조합이 계속돼야 한다.

공백 확정 후 동일 핸들로 이동하고 우클릭으로 복제·삭제한다. Undo와 Redo 각 3회로 단계별 순서를 확인하고 위로 이동한 뒤 JSON을 저장한다. 다시 열었을 때 본문 전체와 발행 HTML 바이트가 같아야 한다. 2026-12-26 Brave에서 통과했다. 영문 키만 전달되거나 조합이 일찍 끝나면 해당 실행은 수락하지 않는다.

## macOS 한국어 IME 확인

macOS에 두벌식 입력 소스를 활성화하고, 화면을 잠금 해제한 상태에서 Playground를 5173 포트에 기동한다. 키보드 입력을 잠시 멈추고 별도 터미널에서 `pnpm test:macos-korean-ime`를 실행한다. 테스트는 Playwright의 독립 Brave 창과 macOS 입력기를 사용한다. 실행 전 화면 잠금과 이벤트 전송 권한을 확인하며 키 입력은 대상 브라우저 PID로 한정한다. 원래 입력 소스는 종료 시 복원한다.

합격 조건은 실제 조합 시작·갱신·종료 이벤트, 본문에 ‘한글’과 공백을 정확히 한 번 입력, JSON 저장과 다시 열기, 발행 HTML 바이트 일치다. 2026-12-26 macOS 27.3.1, Brave 159.1.101.66(Chromium 159.0.8154.107), 1440×900에서 통과했다. 별도 포트는 `TUFTE_PLAYGROUND_URL=http://127.0.0.1:5218/ pnpm test:macos-korean-ime`로 지정한다.

macOS 접근성 권한으로 독립 창의 AXTextArea(Tufte document) 포커스를 확인하고 Swift가 두벌식 입력기에 가상 키를 보낸다. 공백 확정과 ‘글’ 조합 중 ⌘⇧X 후 공백 입력을 각각 검사한다. 두 경우 모두 조합 시작·갱신과 키 이벤트의 isTrusted, 음절별 종료 순서와 값, 확정 키를 누르고 뗄 때 isComposing의 true→false 전환, 취소선 부재와 재열기 결과를 확인했다. 물리 키보드 수동 입력과 모바일 터치는 별도다. E169/M150.

기본 검사를 3회 연속 실행하고 `--blocks`를 별도로 실행한다. 자모 6개의 keyup은 모두 조합 중이어야 한다. DOM 포커스와 macOS 전경 상태를 따로 확인한다.

소스 전환 거부를 검사하려면 격리된 창에서 Swift의 KeyM 전송 직후 대기만 임시로 3초로 늘리고 그 사이 포커스를 유지하며 ABC로 전환한다. KeyF(가상 키 3) 전 코드 3으로 중단되고 마지막 수신 키가 KeyM이면 통과다. 전경 이탈은 별도 조건으로 코드 6을 확인한다. 대기 변경을 되돌리고 원래 입력 소스를 확인한다.

## 실제 호스트의 공개 응답 확인

배포된 글의 HTTPS 주소와 같은 출처의 공개 이미지 또는 스타일시트 주소를 사용한다. 명령은 요청 결과와 응답 헤더를 기록하고 인증서 신뢰, HTML과 공개 자산 MIME, CSP·`nosniff`, 편집기 표시의 공개 HTML 유출 여부를 확인한다. 리디렉션이 나오면 의도한 최종 공개 주소에서 다시 실행한다.

```sh
pnpm verify:public-host https://blog.example/posts/test-post/ https://blog.example/theme/full-page.css
```

출력에 남는 `frame-ancestors`와 Trusted Types 정책을 호스트의 공개·관리 배치와 대조한다. 테스트 권한이 있는 글에서 세션, 권한, 발행·비공개·복원과 백업 보존을 이어서 검증한다. 공개 응답 검사는 로컬 HTTPS의 성공·거부 경로에서 확인했다. [CSP 응답 헤더](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy)

### P6.7에서 P7.4로 이어지는 검증 순서

| 순서 | 실행과 통과 기준 |
| --- | --- |
| 공개 응답 | 대상 URL, 실행 시각과 배포 버전을 기록한다. 위 명령으로 공개 글과 같은 출처의 공개 자산을 읽는다. 공개 HTML에 관리자 UI가 노출되지 않고, HTTPS·헤더·자산 유형이 배치 계획과 일치해야 한다. |
| 관리 경계 | Brave의 별도 세션에서 익명 접근과 테스트 계정의 권한을 확인한다. 관리자 세션 쿠키의 플래그, 요청 출처, 세션 만료 뒤 거부와 로그인 제한을 기록한다. |
| 후보 발행 | 테스트용 새 글에 그림을 첨부해 초안 저장 → 발행 → 수정 → 재발행 → 비공개 → 이전 발행본 복원을 확인한다. 각 단계의 공개 URL, 초안 리비전과 발행본을 대조한다. |
| 별도 복원 | 권한이 부여된 테스트 데이터의 백업을 별도 저장소에 복원한다. 복원본의 공개 글·그림·관리 초안을 비교하고 원본과 독립적으로 접근되는지 확인한다. Compose 호스트는 [볼륨 복원 절차](DOCKER.ko.md#백업복원과-업데이트)를 사용한다. |

테스트 글과 복원본 정리는 승인된 범위에서 수행한다. 실행 결과에는 성공·실패·미검증 범위를 남기고 세션 값이나 토큰 원문은 기록에서 제외한다.

Firefox는 설치된 버전과 공식 Firefox 135 아카이브를 각각 시도했다. macOS의 프로세스 sandbox extension 실패와 그래픽 로그가 브라우저 시작에서 발생했다. 제품 페이지는 로드되지 않았다. 이 엔진의 P6.1 상태는 미검증이다.

### TW 오라클 테스트 호스트

2026-12-27 08:30–08:34 KST. main `23fd07a`의 examples/blog/server.mjs와 서버 파일 SHA-256 일치. Tailscale 내부 TW 오라클 HTTPS 9443의 `/posts/hello-mac-mini/`, `/theme/full-page.css`, `/admin/`과 10443의 편집기 PNG를 확인했다. 개인 네트워크 주소와 로그인 정보는 기록하지 않는다.

- `node scripts/check-public-host.mjs "$BLOG/posts/hello-mac-mini/" "$BLOG/theme/full-page.css"` 두 응답 모두 200, issues 빈 배열. 공개 페이지에서 script-src 및 frame-ancestors none, Trusted Types 강제, iframe은 YouTube nocookie·Vimeo 허용 목록을 확인했다. 관리자 CSP는 자체 스크립트를 허용한다. HSTS 헤더는 없었다. 외부 영상 재생은 검사하지 않았다.
- Brave 별도 컨텍스트에서 익명 관리 목록·백업·초안 복원·발행 복원·삭제·업로드·복구 요청은 401이었다. 로그인 후 잘못된 Origin과 Origin 누락은 403이었다. 올바른 출처에서 목록·열기·백업은 200과 no-store, 쿠키는 Secure·HttpOnly·SameSite Strict였다. 편집기 PNG의 MIME·nosniff·내용 해시를 확인했다. 두 프록시의 일반 루프백 직접 요청은 403이었다.
- 서비스 사용자 tufteblog, ProtectSystem=strict, NoNewPrivileges=yes. 서비스 계정에서 앱 코드 쓰기와 원본 인증 파일·백업 아카이브 읽기가 거부됐다. 실제 관리자 인증은 systemd 자격 증명을 사용한다.
- 서버의 root 전용 /var/backups/lexical-tufte 하위에서 0700 디렉터리·0600 아카이브로 blog와 uploads를 함께 보관했다. 파일별 SHA-256과 tar.gz 해시를 검사하고 새 디렉터리에 풀어 원본과 diff -qr로 대조했다. 이번 단일 글 리허설은 변경 전후 해시가 같았다. 동시 쓰기가 있으면 일관된 파일시스템 스냅샷 또는 쓰기 중지 후 다시 백업한다.
- 서버에서 배포된 모듈을 사용해 tests/p6-host-http.mjs와 [복원 회귀](../tests/p67-restored-blog.mjs)를 각각 systemd-run으로 실행했다. User=tufteblog, PrivateNetwork=yes, PrivateTmp=yes, ProtectSystem=strict, InaccessiblePaths=/var/lib/lexical-tufte를 설정했다. /opt/lexical-tufte에서 import 경로만 ./runtime/examples/blog/server.mjs로 치환하고 runtime/node --input-type=module - 로 표준 입력을 실행했다. 복원 검사에 추출한 blog 경로와 원래 HTTPS origin을 차례로 전달했다. 로컬 빌드 환경에서는 `node tests/p67-restored-blog.mjs "$RESTORED/blog" "$BLOG"`를 사용한다. 공개 글이 하나 이상인 백업이 필요하다.
- 격리 서버에서 1초 세션 만료, 로그인 제한 429, 재시작 후 이전 세션 거부를 확인했다. 공개 HTML과 관리자 open 응답(초안 리비전 2·발행 이력 1건)의 SHA-256이 원본과 일치했다. 공개 중 삭제 422, 오래된 복원 409, 잘못된 백업 422 및 무변경, 유효한 초안·발행본 복원 통과. 별도 테스트 글의 PNG는 발행 전 404, 발행·재시작 후 200, 비공개 후 404였고 비공개 글 삭제가 성공했다. 실제 편집기 PNG는 블로그 첨부와 별도로 검증했다.
- 원본과 추출본의 최종 비교 후 임시 복원본만 삭제했다. 서비스는 재시작하지 않았다. 운영 계정·다른 Tailscale 사용자, 운영용 자동 백업·보존 주기·서버 외부 복사 및 재해 복구는 검증하지 않았다.

### P7.4 TW 오라클 관리자 화면 운영 리허설

2026-12-27 08:35–08:38 KST, main `9be7fb2`, TW 오라클 Tailscale HTTPS 9443. [실행 스크립트](../tests/p74-hosted-blog-browser.mjs)는 실제 테스트 글을 잠시 공개하므로 테스트 환경에서만 실행한다. TUFTE_BLOG_REHEARSAL_ORIGIN에 경로 없는 HTTPS 출처, TUFTE_BLOG_TOKEN_FILE에 관리자 토큰 파일 경로, CHROMIUM_PATH에 Brave 실행 파일 경로를 설정하고 `node tests/p74-hosted-blog-browser.mjs`를 실행한다. 로그인·쓰기·복원·정리는 관리자 화면, 리비전 확인은 list/open 조회를 사용한다. 독립된 비로그인 Brave 창에서 JavaScript를 끄고 390px 폭으로 본문과 이미지 및 가로 넘침을 확인한다.

| 단계 | 초안 리비전 / 공개 세대 | 확인 결과 |
| --- | --- | --- |
| 작성·저장 | 1 → 2 / 0 | 한글 제목·본문·요약, PNG와 대체 텍스트, 미리보기 확인. 글·그림은 공개 요청에서 404 |
| 최초 발행 | 2 / 1 | 글·그림 200, 목록에 표시. HTML SHA-256 앞 12자리 `ba0ba1d8a462` |
| 제목·본문 수정 및 저장 | 3 / 1 | 공개 HTML과 발행본 ID 유지 |
| 재발행 | 3 / 2 | 발행 이력 2개, 변경된 본문과 제목 확인. HTML `223fdd85f96b` |
| 비공개 | 3 / 3 | 목록에서 제외, 글·그림 404 |
| 최초 발행본 복원 | 3 / 4 | 첫 발행본 ID, HTML 전체 해시 및 PNG 바이트 일치. 최신 초안 전체와 화면의 수정한 제목 유지 |
| 임시 글 정리 | 3 / 5 → 삭제 | 다시 비공개 후 해당 글만 삭제. 글·그림 404, 기존 초안 목록 일치 |

E258/M239 수정 후 새 글로 전 구간 연속 통과. 관리 화면의 글 삭제는 업로드 파일을 직접 삭제하지 않는다. 두 실행에서 생성한 PNG에 한해 사전 404, 경로·내용 해시, 원본 상태 파일 일치와 참조 부재를 확인해 호스트에서 개별 정리했다. P6.7 백업 목록과 대조한 기존 state.json과 편집기 업로드 해시가 모두 일치했다. 서비스는 active 상태를 유지했다. 운영 서버·실기기 수락은 포함하지 않는다.
