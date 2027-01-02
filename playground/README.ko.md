# Lexical 기반 Tufte CSS 편집기

Node.js 24와 pnpm 11을 사용합니다. 저장소 루트에서 실행합니다.

```sh
bash playground/start.sh
```

[로컬 편집기 열기](http://127.0.0.1:5191/)

첫 실행에서 고정된 Lexical 소스와 의존성, 공식 Tufte CSS 예제의 그림과 글꼴을 가져옵니다. Lexical 원본은 `playground/.cache/`에 저장하고, 이 저장소의 `playground/overlay/` 변경분을 적용합니다. 포트와 호스트를 지정할 수 있습니다.

```sh
bash playground/start.sh --help
bash playground/start.sh --port 5200
bash playground/start.sh --port 5200 --host 0.0.0.0 -- --open --force
bash playground/start.sh --port 5200 --allow-port-fallback
```

기본 호스트는 `127.0.0.1`, 기본 포트는 `5191`입니다. `TUFTE_PLAYGROUND_HOST`와 `TUFTE_PLAYGROUND_PORT`로 기본값을 바꿀 수 있습니다. 포트가 사용 중이면 기본적으로 종료합니다. `--allow-port-fallback`을 지정하면 다음 빈 포트를 사용합니다. `--` 뒤의 옵션은 Vite로 전달합니다.

편집기는 공식 Tufte CSS 예제로 시작합니다. 제목과 부제목을 본문에서 각각 편집할 수 있고, 블록 왼쪽의 `+` 버튼은 현재 블록 바로 아래에 삽입합니다. 우클릭 메뉴에는 문단, 그림, 주석, 인용문과 섹션에 해당하는 작업이 표시됩니다.

## Tufte 편집 메뉴

기준은 고정 Tufte CSS 예제와 [기능 검증표 F01–F22](../docs/PLAN.ko.md#tufte-전체-기능-검증표)입니다.

| 상단 메뉴 | 그룹 | 기능 |
| --- | --- | --- |
| **Document Elements** | **Structure** | 제목·부제목, 섹션, 문단, h2·h3, 구분선, 전체 폭 블록 |
| | **Lists** | 글머리표 목록, 번호 목록, 정의 목록, 목록 항목, 용어와 정의 |
| | **Quotations** | 인용문, 제사(epigraph), 인용 출처·출처 URL, 섹션 출처·문헌, 제사 안 인용문 |
| | **Notes** | 사이드노트, 마진노트, 노트 이미지 삽입·속성 편집 |
| | **Figures** | 그림, 그림 캡션, 그림 안 마진노트, ImageQuilt 및 **Edit ImageQuilt** |
| | **Tables** | 표, 헤더가 있는 표. 삽입 창에서 폭·가로 스크롤과 헤더 행·열을 선택합니다. |
| | **Video** | YouTube·Vimeo 임베드, figure/div 래퍼, 화면비 선택 |
| | **Links and Code** | 링크, 인라인 코드, 코드 블록 |
| **Formatting & Layout** | **Text Style**, **Tufte Styles** | 굵게·기울임·밑줄·취소선·위/아래첨자·강조, 산세리프·문단 도입부 강조·숫자 서체·경고 강조 |
| | **Paragraph Style**, **Block Width** | 문단을 산세리프로 변환하거나 기본 서식으로 복원하고, 그림과 코드의 본문 폭·전체 폭, 표의 본문 폭·전체 폭·가로 스크롤을 바꿉니다. |
| | **Table**, **Code Block**, **Video** | **Edit Table Dimensions**, **Edit Code Language**, **Edit Video Embed**에서 선택한 요소의 속성을 수정합니다. |
| **Editing** | **History**, **Convert Block**, **Convert List**, **Clear Formatting** | 실행 취소·다시 실행, 문단·제목 및 목록 종류 변환, 텍스트·Tufte 서식 해제 |

**Document Elements**의 항목은 항상 표시됩니다. 선택 위치에서 실행할 수 없는 항목은 비활성화되며, 마우스를 올리면 필요한 선택 위치가 표시됩니다. 블록 옆 `+`에는 같은 **Document Elements**의 분류를 적용합니다. 우클릭 메뉴는 클릭한 요소에서 가능한 **Document Elements**, **Formatting & Layout**, **Editing** 그룹을 표시합니다. 표 셀 메뉴에서 행·열 삽입과 삭제, 헤더 변경, 표 삭제를 할 수 있습니다.

데스크톱 블록 조작 회귀는 서버 실행 후 `node playground/test-block-operations.mjs`로 확인할 수 있습니다.

## 공식 예제와 F01–F22 메뉴 대조

기준은 [고정 공식 예제](../fixtures/tufte/upstream/index.html)와 [F01–F22 수락 조건](../docs/PLAN.ko.md#tufte-전체-기능-검증표)입니다. 아래 표는 현재 Playground에서 사용 가능한 조작과 남은 작업을 기록합니다.

| ID | 메뉴나 CSS에서 제공하는 기능 | 남은 작업 |
| --- | --- | --- |
| F01 | **Section**, 섹션 분할·병합, 발행 시 article/section 배치 | 전체 페이지·관리 UI 스타일 격리 수락 |
| F02 | **Document Title**, **Subtitle**, h2/h3, 섹션 경계 편집, 제목·부제목 **Inline Code**, **Edit Heading Anchor**. 제목 계층의 메뉴 미리보기는 본문 CSS 크기를 사용합니다. | 다른 브라우저·실제 보조기술 검증 |
| F03 | 문단·굵게·기울임·링크·위첨자. 링크 모양은 CSS가 적용 | 방문 상태·반응형 브라우저 검증 |
| F04 | ET Book 및 본명조·본고딕 웹폰트를 편집·미리보기·발행에 연결 | 물리 모바일과 제어 환경별 대체 글꼴 |
| F05 | **Sans Serif**, **New Thought**, **Old-style Numerals**, **Danger**, **Inline Code** | 전체 조합 회귀 |
| F06 | **List Item**, **Term and Definition**, 목록 들여쓰기·내어쓰기·종류 전환, 정의의 이동·삭제 | 실제 IME와 중첩 경계 수락 |
| F07 | **Divider**, **Section Footer**, **Section Citation** | 실제 접근성 수락 |
| F08 | 인용문 텍스트에 사이드노트·마진노트 직접 삽입, 출처 및 URL 유지 | 실제 스크린리더 수락 |
| F09 | **Epigraph**, 인용 항목 재배열 및 출처. 발행 WebKit 접근성 트리에서 인용과 출처의 읽기 순서 확인 | 실제 스크린리더 낭독 수락 |
| F10 | **Sidenote**, 노트 편집·분할·병합·이동·삭제, 여러 article의 카운터 격리·고유 ID·긴 연속 노트 검증 | 다른 브라우저에서 시각 확인 |
| F11 | **Margin Note**, 링크·코드·강조 본문. 759/760px에서 WebKit 키보드·터치 에뮬레이션 토글, 761px의 여백 표시 확인 | 물리 모바일에서 토글·키보드 검증 |
| F12 | **Note Image**, **Edit Note Image**, alt·픽셀 크기 발행, 카탈로그 이미지 발행 및 합성 클립보드 복사·이동 검증 | 실제 OS 클립보드 및 지원 브라우저 확대 |
| F13 | **Figure**, **Figure Caption**, **Figure Margin Note**, **Edit Figure Image**를 통한 일반 그림 URL·alt 편집 | 운영 호스트 자산 교체 검증 |
| F14 | 그림 **Body Width** / **Full Width** 전환 | 실기기 시각 수락 |
| F15 | **Full-width Block**, 표 **Full Width** 및 다른 배치로 전환 | 다른 브라우저·실기기의 혼합 레이아웃 시각 수락 |
| F16 | **Table with Headers**, 행·열 및 헤더 조작, **Horizontal Scroll**, **Edit Table Dimensions**와 치수 발행 | 실제 방향키 스크롤 및 스크린리더 표 탐색 |
| F17 | **Inline Code**, **Code Block**, 코드의 **Body Width** / **Full Width**, **Edit Code Language**, 기존 강조 토큰의 HTML 발행 | 다른 브라우저·실기기 레이아웃 수락 |
| F18 | **Video Embed**, **Edit Video Embed**, figure/div, 화면비, 제목, YouTube/Vimeo | 물리 기기와 실제 재생 수락 |
| F19 | **ImageQuilt**, **Edit ImageQuilt**, 캡션·대체 텍스트·치수 및 그림 폭 변경 | 실기기·실제 스크린리더 수락 |
| F20 | 편집 노트 본문, 공식 발행 760px 이하 키보드·터치 토글, 761px부터 여백 배치 | 물리 모바일과 타 브라우저 수락 |
| F21 | 시스템 밝은/어두운 편집·발행, ET Book 네트워크 실패와 한글 후보 스택 | 실제 기기별 한글 글리프와 표시 수락 |
| F22 | **Preview Articles**, **Export Articles HTML**, 글별 앵커·카운터·토글과 연속 장문 노트의 배치 | 실제 보조기술·타 브라우저 수락 |

## 문서 저장과 발행

툴바, 블록 옆 + 버튼과 우클릭 메뉴의 공통 동작은 같은 영문 이름과 아이콘을 사용합니다. 툴바의 단축키는 펼친 메뉴의 각 항목과 버튼 툴팁에 표시됩니다. macOS는 Command, Windows/Linux는 Ctrl을 사용합니다. 굵게·기울임·밑줄·취소선, 링크, 서식 지우기와 Undo/Redo를 지원합니다. Redo는 macOS에서 Command+Shift+Z, Windows/Linux에서 Ctrl+Y 또는 Ctrl+Shift+Z입니다.

한 블록의 텍스트를 선택하면 플로팅 툴바에서 **Bold**, **Italic**, **Underline**, **Link**, **Inline Code**, **Highlight**를 사용할 수 있습니다. 지원되는 본문 위치에서 **Sidenote** 또는 **Margin Note**를 선택하면 원문을 보존하고 선택 범위 끝에 노트를 추가합니다. 문서 제목과 부제목은 **Inline Code**를 제공합니다. 노트 안, 코드 블록, 비어 있는 선택과 IME 조합 중에는 툴바가 숨겨집니다. `Alt+Shift+F`로 툴바에 들어가 방향키와 Enter로 조작하고 Escape로 닫을 수 있습니다.

**Save JSON**으로 Tufte 문서를 내려받고 **Open JSON**로 다시 편집합니다. **Export HTML**은 순수 발행 렌더러가 생성한 `<article>`을 내려받습니다. 발행 페이지는 Tufte CSS와 [발행 보조 CSS](../packages/render/styles.css), 문서가 참조하는 이미지 URL을 제공합니다. 제목·부제목의 인라인 코드는 기존 제목 문자열에 선택적 코드 구간을 덧붙여 저장합니다. **Editing → Edit Heading Anchor**에서 문서 제목 및 h2·h3의 앵커를 바꾸거나 지웁니다. 지정한 표 열 너비·행 높이·셀 너비와 코드 언어·기존 강조 토큰은 HTML에 보존됩니다. 표 줄무늬·행/열 고정처럼 발행에서 지원 범위를 벗어난 속성은 경로를 포함한 진단을 반환합니다.

**Open JSON**과 **Additional JSON articles**는 v1과 Lexical format 1의 v2를 읽습니다. **Save JSON**은 마지막에 성공적으로 연 JSON의 스키마 버전으로 새 파일을 내려받습니다. 옛 노트 종류는 읽을 때 현행 형태로 변환되며 입력 파일은 보존됩니다.

**Open HTML Document**는 지원되는 Tufte article 한 편을 새 문서로 엽니다. 변환이 거부되면 현재 문서와 실행 취소 이력을 유지합니다. [지원 HTML과 검증 명령](../docs/HTML_DOCUMENT_IMPORT_P24.ko.md)

**Import HTML Blocks**는 지원되는 코드·영상 HTML 조각을 마지막 섹션에 추가합니다. 미지원 구조나 속성을 포함한 파일은 위치가 있는 진단으로 거부합니다. [지원 구조와 반복 검증](../docs/HTML_MEDIA_FRAGMENT_P23D.ko.md).

발행 호스트는 공식 Tufte CSS 다음에 `@lexical-tufte/render/styles.css`를 외부 스타일시트로 제공하고, 같은 위치에 패키지의 `fonts/` 디렉터리를 배치합니다. 한글 웹폰트는 이 스타일시트에서 상대 경로로 불러옵니다. 내려받은 HTML은 기존처럼 호스트에 삽입하는 article 조각입니다. Playground 미리보기에는 같은 발행 스타일시트가 적용됩니다.

스크롤 표에서 Tab을 누르면 첫 행의 각 열로 이동합니다. 포커스된 표 영역에서 좌우 방향키 스크롤을 제공하려면 발행 호스트에서 렌더 패키지의 `table-scroll.js`를 제공하고 페이지에 `<script defer src="/assets/table-scroll.js"></script>`를 추가합니다. 내려받는 article은 정적 HTML 조각입니다.

**Preview Articles**에서 현재 문서와 **Additional JSON articles**로 선택한 파일을 함께 봅니다. **Export Articles HTML**은 각 글에 대해 고유한 ID와 내부 링크를 갖는 article들을 같은 순서로 내려받습니다.

서버가 실행 중일 때 저장·재열기·발행 회귀를 실행할 수 있습니다. 캐시된 Lexical 소스의 Playwright WebKit을 사용합니다.

```sh
playground/.cache/sources/lexical-0.52.0/node_modules/.bin/playwright install webkit
TUFTE_PLAYGROUND_URL=http://127.0.0.1:5191/ node playground/test-document-roundtrip.mjs
TUFTE_PLAYGROUND_URL=http://127.0.0.1:5191/ node playground/test-layout-roundtrip.mjs
TUFTE_PLAYGROUND_URL=http://127.0.0.1:5191/ node playground/test-responsive-publication.mjs
TUFTE_PLAYGROUND_URL=http://127.0.0.1:5191/ pnpm test:p23e
TUFTE_PLAYGROUND_URL=http://127.0.0.1:5191/ node playground/test-sample-acceptance.mjs
TUFTE_PLAYGROUND_URL=http://127.0.0.1:5191/ node playground/test-korean-fonts.mjs
```

브라우저 선택과 실기기·보조기술의 현재 검증 결과는 [F01–F22 수락표](../docs/archive/VERIFICATION_PLAYGROUND_ACCEPTANCE_2026-12-11.ko.md)에 정리했습니다.

- [기준 Lexical Playground 소스](https://github.com/meta/lexical/tree/b2af316af8ab328a86ff27885f2ce94f18dce571/packages/lexical-playground)
- [공식 Tufte CSS 예제](https://edwardtufte.github.io/tufte-css/)

## 그림 업로드와 자산 보존

**Document Elements → Figure** 또는 **ImageQuilt**에서 외부 URL이나 **Upload Image**를 사용할 수 있다. 개발 서버를 `127.0.0.1`, `localhost` 또는 `::1`에 바인딩한 경우에 브라우저에서 파일을 저장할 수 있다. 파일은 PNG·JPEG·GIF·WebP 중 실제 헤더와 MIME이 일치하는 10 MiB 이하 이미지여야 한다. SVG 업로드는 거부한다. 정보성 이미지에는 Alt text를 입력하고, 장식용 이미지는 **Decorative image**를 선택한다.

`packages/editor-ports`의 `AssetStore`는 업로드와 진행·취소의 호스트 계약이다. 개발 어댑터는 같은 origin의 업로드 요청을 처리하고 SHA-256으로 같은 파일을 한 번만 저장한다. 선택한 파일의 미리보기 blob URL은 선택 교체 또는 대화상자를 닫을 때 반환한다. 저장에 성공한 파일의 ID와 불변 URL은 JSON에서 보존한다. 본문과 전체 폭은 **Formatting & Layout**에서 바꾼다. 직전 문단이 있고 설명 없는 단일 그림은 **Move Image to Margin**으로 그 문단의 마진노트로 옮길 수 있다. 단일 이미지로 구성된 문단의 마진노트는 **Move Margin Image to Body**로 되돌릴 수 있다. 캡션이나 별도 노트가 있는 그림은 해당 변환에서 제외하며 캡션 자체를 수정하거나 명시적으로 삭제할 수 있다.

로컬 원본은 `playground/.cache/uploads-v1`에 남고, 다운로드한 HTML은 `/tufte-assets/<해시>.<확장자>`를 참조한다. 다른 서버로 발행할 때는 해당 URL에서 동일 바이트를 제공하도록 파일을 함께 이관해야 한다. 운영 어댑터에서는 인증·권한·저장소·발행 파일 제공을 호스트가 담당한다. 같은 파일이 둘 이상의 문서나 공개본에서 사용될 수 있으므로 취소·Undo·문서 삭제에서 저장된 파일을 즉시 삭제하지 않는다. 운영 회수는 편집 문서, 보존할 백업과 공개 리비전 전체의 참조 목록이 있는 호스트에서 보존 기간 이후 수행한다.

`pnpm test:playground-assets`로 파일 검사, 실제 저장, 실패·취소·재시도, 폭 이동, JSON 재열기, HTML 발행을 확인한다. 회귀 테스트가 사용하는 개발 서버 주소는 위와 같다.

## 로컬 복구

**Local Draft Recovery**에서 이 브라우저의 복구본을 선택하고 현재 문서의 JSON과 비교한 후 복원할 수 있다. JSON을 저장하면 현재 편집의 나가기 보호가 해제된다. 복구본은 브라우저 프로필과 origin 안에 저장된다. HTML 내보내기로 생성한 파일은 독립적인 공개 후보이고, 복구나 후속 편집으로 이전 내보내기 파일이 바뀌지 않는다.
