# P2.3.e 노트·그림·표·코드·영상 통합 회귀

`bash playground/start.sh --port 5173`로 Playground를 준비한 뒤 `pnpm test:p23e`를 실행한다. 빌드가 통과한 뒤 아래 fixture를 순서대로 검사한다. Playground 기본 엔진은 WebKit이다. Brave 등 Chromium 계열로 실행할 때는 `TUFTE_PLAYGROUND_BROWSER=chromium`과 `TUFTE_BROWSER_EXECUTABLE`을 지정한다. 예제 편집기 실행 파일은 `CHROMIUM_PATH`로 필요할 때 지정한다.

| 기능 | 편집과 저장 fixture | 발행 단언 |
| --- | --- | --- |
| F10 사이드노트 | `test-document-roundtrip.mjs` 삽입·이동·전환·Undo/Redo·재열기 | note ID 단일성 및 label/input/payload 대응. 합본 카운터와 토글 분리 |
| F11 마진노트 | 같은 브라우저 왕복에서 종류의 양방향 변경과 원본 내용 보존 | `test-published-notes.mjs`의 759/760/761px 키보드·터치 토글, 링크·코드·강조 |
| F12 노트 이미지 | 이미지 삽입·편집·복사 뒤 새 note ID와 이미지 치수 보존 | 발행 이미지 alt·치수 보존. 관리 자산은 test-published-notes의 로컬 asset fixture로 확인 |
| F13 일반 그림 | URL·alt·캡션·여백 노트 변경 및 재열기 | section 직계 figure, 직접 img/figcaption/노트, 노트 control 인접성 |
| F14 전체 폭 그림 | `test-layout-roundtrip.mjs` 본문 폭↔전체 폭 전환 | 375/759/760/761/1440px에서 figure 폭과 페이지 overflow |
| F15 전체 폭 블록 | 같은 fixture에서 div/table 폭 변경 | section 직계 div·table 및 clear 동작 |
| F16 표 | 헤더·셀·열·행 치수와 보조 캡션 설정·재열기 | table caption, 열/행 scope, 표 내부 스크롤 및 영역 이름 |
| F17 코드 | 인라인/블록 코드, 공백, 언어, 토큰 보존 | `tests/publication-browser.mjs`에서 순수 renderer와 Lexical 보조 HTML의 구조와 내용 비교. `test-html-media-import.mjs`에서 발행 조각 재입력과 거부 |
| F18 영상 | 래퍼·비율·URL·제목 변경·재열기, 지원 HTML 조각 재입력 | figure/div 직계 iframe, 고정 및 사용자 비율, CSP와 허용 공급자. 실제 외부 응답은 별도 수락 |
| F19 ImageQuilt | `test-responsive-publication.mjs` 로컬 asset ID 교체·이력·삭제된 참조 거부 | 발행 src·치수·캡션·폭, 실제 미리보기와 발행 HTML의 article DOM 비교 |

문서 asset ID나 호스트 locator는 JSON 계약에 속한다. 발행은 확인한 URL·alt·치수만 사용하고 내부 자산 메타데이터는 출력하지 않는다. 노트의 발행 ID는 article 이름공간에 속하며 label/input의 관계를 검사한다. 미리보기와 합본의 동일 콘텐츠 비교에서 허용하는 차이는 샌드박스 내부 앵커의 `about:srcdoc` 접두사다.

공식 원본 전수 비교와 전체 문서 HTML 가져오기는 P2.4 계획에 연결한다. 실제 기기·운영 공급자·보조기술 수락은 F01–F22 수락표에서 관리한다.
