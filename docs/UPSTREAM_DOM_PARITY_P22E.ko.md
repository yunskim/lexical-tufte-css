# 공식 Tufte CSS 예제 DOM 대응표 — P2.2.e

기준은 Tufte CSS v1.9.0, commit `b5d7b7bbe5ce9c4c50fcfad4f19ee3646cfd7ae1`의 [고정 HTML](../fixtures/tufte/upstream/index.html)이다. [원본 섹션 목록](UPSTREAM_PARITY_CHECKLIST.ko.md#공식-원본의-섹션-대응표)의 순서대로 9개 섹션, 직계 블록 60개, 노트 7개를 비교한다. <code>pre &gt; code</code>의 설명용 태그는 코드 문자열로 집계한다.

| 기능 | 고정 예제의 실제 DOM | 정본 / 편집 명령·경로 | 순수 발행 및 검증 |
| --- | --- | --- | --- |
| F01 | `body > article > section` | 문서 envelope, `tufte-section` / 섹션 묶기·추가·분할·병합 | article 경계·클래스, section 직계 순서. body는 호스트가 제공 |
| F02 | `h1#tufte-css + p.subtitle`, section 직계 h2/h3 | envelope 제목·앵커와 `heading` / 제목 서식·앵커 편집 | 앵커와 제목 순서 유지. 제목 인라인 코드는 별도 fixture |
| F03 | section 직계 p, `em`, `a[href]` 및 링크 내부 강조 | `paragraph`, `text.format`, `link` / 인라인 서식·링크 | p·em·a의 중첩과 URL 유지. strong·sup은 별도 fixture |
| F04 | 원본 CSS의 ET Book 4개 face | 글꼴은 테마 자산 / 공통 서체 정책 | 원본 글꼴과 발행 face 확인. 한글 원본·웹폰트·실패 동작은 별도 검증 |
| F05 | `p.sans > code`, `span.newthought` | `paragraph.tufteClass`, `tufte-span.kind` / 인라인 span 설정 | 클래스·코드 중첩 보존. newthought 끝의 노트 label은 F10 경로. numeral·danger는 별도 fixture |
| F06 | 목록·정의 목록의 실제 요소 없음 | `list/listitem`, `tufte-definition-list/term/definition` / 목록·정의 쌍 명령 | ul/ol/li, dl/dt/dd는 별도 목록 시험 |
| F07 | hr·section 직계 footer 없음 | `horizontalrule`, `tufte-section-footer` / 구분선·문헌 삽입 | hr, section > footer는 별도 구획 명령 시험 |
| F08 | `section > blockquote[cite] > p + footer > a` | `quote`, `tufte-attribution`, link / 인용문·출처 | cite 속성·출처 순서 유지. 인용문 안 두 노트는 별도 fixture |
| F09 | `div.epigraph > blockquote` 3개, `footer > cite` 또는 텍스트 | `tufte-epigraph`, quote, attribution, `tufte-cite` / 제사·인용 추가·이동 | 직접 자식, 텍스트 또는 p 본문, 끝 출처 보존 |
| F10 | label/input/sidenote, 한 곳의 `newthought > label` | `tufte-sidenote.noteId`, 인접 `tufte-span` / 사이드노트 삽입 | 노드 1개가 label·input·span으로 발행. 지정된 인접 형태에서 label만 newthought에 위치 |
| F11 | label/input/marginnote, ⊕ 기호 | `tufte-marginnote` / 마진노트 삽입 | `label[for]`↔`input[id]`, 다음 형제 span. 발행용 ID와 접근성 이름 추가 |
| F12 | `span.marginnote > img` | `tufte-inline-image` / 노트 이미지 삽입·속성 | 원본 src·alt 보존. 자산·치수·복사는 별도 fixture |
| F13 | `section > figure > img`, 그림의 직계 노트 | `tufte-figure`, inline image, marginnote / 그림과 여백 주석 편집 | figure 직계 note/이미지 구조. 원본에 figcaption이 없어 별도 검증 |
| F14 | `section > figure.fullwidth > img` | `tufte-figure.width` / 본문 폭·전체 폭 전환 | fullwidth 클래스·이미지 순서 유지 |
| F15 | div.fullwidth·table.fullwidth 없음 | `tufte-fullwidth`, `tufte-table-layout` / 전체 폭 그룹·표 폭 | 별도 레이아웃 fixture |
| F16 | table 및 스크롤 wrapper 없음 | `tufte-table-layout`, table/row/cell / 표·헤더·폭 편집 | 별도 표 fixture에서 th/td, scope, wrapper 검증 |
| F17 | `p > code` 또는 `pre > code` | text format, `tufte-code` / 인라인 코드·코드 블록 | 원문 공백·줄바꿈 유지. 전체 폭·탭·서식 거부는 별도 fixture |
| F18 | `figure.iframe-wrapper > iframe` 1개와 앞 코드 예시 | `tufte-embed(layout:'tufte')` / 비디오 삽입·속성 | 직계 구조 유지, 허용 URL·제목·샌드박스·16:9 적용. div는 별도 fixture |
| F19 | ImageQuilts 섹션의 일반 `figure > img` 2개 | 원본은 `tufte-figure`+inline image / 전용 ImageQuilt는 별도 노드·메뉴 | 같은 콘텐츠 원본 비교는 일반 img. 크기 지정·전용 클래스는 별도 fixture |
| F20 | CSS 미디어 쿼리와 input 토글 | 읽기 화면 CSS / 편집 중 노트는 펼쳐 편집 | 760px 경계는 화면 검증, 물리 터치는 별도 수락 |
| F21 | CSS 밝은/어두운 테마 | 테마 CSS / OS 테마 연동 | 한글 fallback과 어두운 테마는 별도 반응형 fixture |
| F22 | 원본 article 1개 | 다중 article 렌더·미리보기 | 합본 counter·앵커·노트 격리는 별도 회귀 |

## 변경을 허용하는 경계

- 발행 article에 ID·언어·scoped CSS 클래스를 붙인다. 노트에는 발행 이름공간과 접근 가능한 이름을 추가한다. 제목과 섹션 앵커는 보존한다. newthought 안에 label을 발행하는 모델은 [앵커 결정 기록](ADR_NEWTHOUGHT_NOTE_ANCHOR.ko.md)을 따른다.
- 영상은 원본의 레거시 YouTube 주소와 frameborder 대신 허용된 주소와 안전 속성으로 출력한다. 바로 앞 설명용 코드도 같은 내용으로 갱신한다. 원본은 부모 폭의 56.25%와 상단 25px으로 높이를 계산하며 발행은 래퍼 자체 폭 기준 16:9를 사용한다. 둘의 너비·높이는 독립적으로 검증한다. [영상 배치 계약](EMBED_LAYOUT.ko.md).
- 원본에 나타나는 구조의 일반화에는 별도 스키마가 적용된다. 같은 콘텐츠 시험의 fixture 재구성기는 원본 밖의 태그·속성 및 불완전한 노트 구조를 거부한다. 대표 거부 fixture에서는 원본 레거시 주소를 정본에 그대로 넣으면 편집기 로드와 발행이 동일한 경로의 `UNSAFE_EMBED`를 반환하는지 확인한다. 열린 편집기의 문서는 그대로 유지된다.

## 실행 경로

- `tests/helpers/pinned-upstream-article.mjs`에서 브라우저 DOM을 정본 fixture로 재구성한다. `tests/upstream-full-document-roundtrip-browser.mjs`로 v1→v2 이전, Lexical 저장·재열기, 전체 9개 섹션의 속성·자식·형제 순서, 대표 거부와 6개 화면 폭의 영상 규격을 검증한다.
- `tests/upstream-full-document-editor-browser.mjs`에서 실제 키 입력, Undo/Redo, 저장·재열기와 순수 발행을 실행한다.
- 별도 제품 fixture는 [Playground 수락표](archive/VERIFICATION_PLAYGROUND_ACCEPTANCE_2026-12-11.ko.md)와 [진행 기록](PROGRESS.md)에 연결한다. 전체 화면 픽셀 및 실제 기기·외부 공급자 수락은 P4/P6에서 관리한다.
