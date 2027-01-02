# Playground F01–F22 수락 검증

## 다른 브라우저

Mac mini, macOS 27.2.1 arm64에서 Brave 159.1.101.63과 Playwright WebKit을 실행했다. 두 엔진에서 문서 편집·JSON 저장/재열기·HTML 발행 및 375·759·760·761·1440px 반응형 회귀를 실행했다. 375px과 터치 입력은 같은 Mac의 Playwright 에뮬레이션이다. 공식 예제는 별도 로컬 발행 페이지와 편집기의 **Preview Articles**에서 열었다. 영상 네트워크 응답은 자동화에서 대체했다.

| ID | 이번에 확인한 근거 | 남은 수락 |
| --- | --- | --- |
| F01 | 기본 페이지에서 공식 예제로 시작하고 첫 저장·재열기·발행이 된다. 미리보기에서 발행 CSS를 로드해도 편집기 바깥 본문의 배경색·글꼴·여백이 유지된다. | 실제 Safari 전체 화면 수락 |
| F02 | 제목·부제목 인라인 코드, h1/h2/h3 구조, 제목 앵커의 편집 및 발행을 확인했다. | VoiceOver의 제목 탐색·낭독 |
| F03 | 굵게·기울임·위첨자와 로컬 링크 이동을 확인했다. 방문 전후 모두 공식 CSS의 밑줄이 유지된다. | 실제 보조기술의 링크 탐색 |
| F04 | 12월 11일 ET Book 실제 글리프와 macOS 한글 대체를 식별했다. [12월 12일 추가 검증](../PROGRESS.md)에서 본명조·본고딕 웹폰트 로딩 및 실패를 편집기·미리보기·발행에서 확인했다. | 물리 모바일 및 다른 운영체제의 대체 글꼴 |
| F05 | 한 문단에 sans·newthought·numeral·danger·코드를 조합해 재열기 및 스타일을 확인했다. | 물리 화면에서 서체·가독성 |
| F06 | 중첩 번호/글머리표 목록과 정의 목록을 재열어 구조·순서를 확인했다. | 실제 한국어 IME. 12월 12일 목록 경계와 조합 이벤트 회귀 통과 |
| F07 | 구분선 접근성 역할과 섹션 출처의 footer/cite 구조를 확인했다. | VoiceOver의 구분선·출처 낭독 |
| F08 | 인용문 안 사이드노트·마진노트의 저장 및 인용→출처 읽기 순서가 접근성 트리에 나타난다. | 실제 낭독과 인용문 안 주석 전환 |
| F09 | 제사 인용문의 추가·재배열·출처 보존과 접근성 트리 순서를 확인했다. | 실제 낭독 |
| F10 | 사이드노트 공유 문서 왕복, 긴 연속 노트의 배치, 글별 ID·카운터·토글 격리를 확인했다. 종류를 전환한 노트는 Undo/Redo·JSON 재열기·HTML 발행에서 같은 ID와 본문을 보존했다. | 화면 낭독과 물리 모바일 탐색 |
| F11 | 375·759·760px에서 키보드·터치 에뮬레이션, 761px 여백 표시 및 주석 내용 서식을 확인했다. 전환한 마진노트는 375·760px에서 Space로 토글하고 761·1440px에서 여백에 표시했다. | 실기기 터치와 외장 키보드 |
| F12 | 노트 이미지 대체 텍스트·크기 편집, 합성 클립보드의 복사·붙여넣기·이동과 발행을 확인했다. | 운영체제 공용 클립보드. 12월 12일 Brave 키보드 복사·붙여넣기 통과 |
| F13 | 기존 그림의 URL·대체 텍스트 편집 및 캡션·마진노트 왕복을 확인했다. 호스트 연결 편집기에서 일반 그림을 선택해 테스트 어댑터의 리비전으로 교체하고 JSON 재열기와 발행 HTML을 확인했다. | 운영 호스트의 실제 자산 공급자로 교체 |
| F14 | 본문 폭↔전체 폭 전환, 캡션·마진노트 보존과 폭별 페이지 넘침 방지를 확인했다. | 물리 화면 표시 |
| F15 | 앞 노트 float를 clear하는 전체 폭 블록, 전체 폭 표 및 스크롤을 확인했다. | 물리 화면 표시 |
| F16 | 표 헤더·셀 규격, 테이블 내부 스크롤, 포커스와 휠을 확인했다. Brave에서 포커스된 표의 ArrowRight도 동작했다. 표 캡션의 JSON 재열기·발행 후 native caption 및 스크롤 영역 이름을 Brave/WebKit에서 확인했다. | 12월 12일 Brave/WebKit의 Tab 및 호스트 방향키 보조 경로 통과 |
| F17 | 인라인·블록 코드, 공백·탭·언어·기존 강조 토큰과 긴 줄 스크롤을 확인했다. 코드 블록 안의 인라인 서식을 발행 시 버리는 대신 해당 경로의 진단을 반환한다. | 물리 화면과 코드 읽기 |
| F18 | YouTube/Vimeo URL 제한, 접근 가능한 title, figure/div와 16:9/4:3을 확인했다. | YouTube 재생 및 물리 기기. 12월 12일 같은 샌드박스 구성의 Vimeo 재생 확인. 실제 YouTube 요청에 루프백 origin Referer가 포함됐으나 재생 시각은 0에 머물렀고 오류 코드는 확인되지 않았다 |
| F19 | ImageQuilt 수정, 관리 자산 제약, 캡션 및 크기와 폭 전환을 확인했다. 로컬 자산 교체와 치수 누락·자산 삭제 거부, Undo/Redo 후 발행 보존을 Brave/WebKit에서 확인했다. | 물리 화면과 그림 정보 낭독 |
| F20 | 760px 분기, 긴 목록·표·그림·노트와 문서 가로 넘침 여부를 확인했다. | 물리 모바일 |
| F21 | 시스템 밝은/어두운 테마, 웹 폰트 차단 및 두 테마의 반응형을 확인했다. | 실기기 시스템 전환 및 한글 글리프 |
| F22 | 두 article의 합본과 앵커 이동, ID·노트 상태·카운터 및 긴 노트 영역을 확인했다. | 실제 스크린리더에서 article 간 이동 |

## 실기기

Mac mini는 실행 호스트였다. USB 장치 목록에는 iPhone·iPad·Android가 없었고, 사용자가 이번에는 Mac만 제공 가능하다고 확인했다. 모바일은 에뮬레이션 결과로 기록했다. macOS 입력 이벤트 전송 권한 사전 검사는 false였고, 운영체제 한글 IME 및 공용 클립보드 교차 앱 시나리오는 수락 대기다. Safari 27.2에서 로컬 수락 페이지를 열었고 탭 제목을 읽었다. WebDriver 세션과 페이지 DOM 조회는 Safari의 **Allow Remote Automation**, **Allow JavaScript from Apple Events**가 각각 꺼져 있어 차단됐다. Playwright Firefox 153은 설치했으나 macOS의 sandbox extension 오류와 그래픽 초기화 오류 뒤 자동화 세션이 시작되지 않았다.

## 실제 스크린리더

12월 12일 사용자 지시로 VoiceOver 검증을 생략한다. 아래는 이전 시도 기록이다.

Mac VoiceOver 실행과 별개로 AppleScript의 커서 이동·최근 낭독 조회는 시간 초과 또는 결과 없음으로 종료했다. 현재 프로세스의 macOS 접근성 신뢰 확인도 false였다. Accessibility 트리 검사는 읽기 대상의 구조·이름·순서에 대한 근거로 사용했다. 실제 VoiceOver 낭독과 표 탐색은 수락 대기다.

수락 페이지는 서버가 실행 중이면 `/tufte-sample/acceptance-voiceover.html`에서 열 수 있다. 이 페이지에는 제목·링크·목록·인용문·두 노트 종류·헤더 표와 공식 예제가 포함된다. `TUFTE_ACCEPTANCE_HTML`에 Playwright 캐시의 `packages/lexical-playground/public/tufte-sample/acceptance-voiceover.html` 경로를 주고 `node playground/test-sample-acceptance.mjs`를 실행해 다시 생성할 수 있다.

## 재실행

`playground/test-{block-operations,document-roundtrip,layout-roundtrip,published-notes,responsive-publication,sample-acceptance}.mjs`를 각각 `node`로 실행한다. 기본 엔진은 WebKit이다. 설치된 Brave를 쓰려면 다음 환경 변수로 실행한다.

```sh
TUFTE_PLAYGROUND_BROWSER=chromium \
TUFTE_BROWSER_EXECUTABLE='/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' \
node playground/test-sample-acceptance.mjs
```

Playground 진입점 범위 TypeScript 검사를 통과했다. CI는 AGENTS.md에 따라 생략했다. [오류 기록](../ERROR_LOG.md)과 [재발 방지 대책](../ERROR_PREVENTION.md)에 확인 범위를 남겼다. 기기·보조기술 수락 전 PLAN의 전체 기능 체크박스는 열어 둔다.
