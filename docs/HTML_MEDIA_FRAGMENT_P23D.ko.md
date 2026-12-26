# P2.3.d 코드·영상 HTML 조각 변환

Playground의 **Import HTML Blocks**는 선택한 HTML 파일의 코드와 영상 블록을 현재 문서의 마지막 섹션 끝에 추가한다. 성공한 가져오기는 한 번의 Undo로 되돌린다. Node 또는 별도 브라우저 호스트에서는 `@lexical-tufte/document/html-media-fragment`의 `parseTufteMediaFragment(source)`를 사용한다.

| 지원 입력 | JSON 및 발행 |
| --- | --- |
| `pre > code` | 본문·전체 폭, 방향·정렬, `data-language`, HTML 해석 후 코드의 공백·탭·줄바꿈, `span.tufte-code-token[data-highlight]` 토큰 |
| `figure.iframe-wrapper > iframe` 또는 `div.iframe-wrapper > iframe` | 공식 구조, 16:9, 본문·전체 폭, 허용 공급자의 URL과 필수 제목 |
| 발행기의 `figure/div.tufte-embed` | `data-tufte-ratio`와 정확한 생성 SVG 공간 요소, iframe. 가로세로 비율 0.1–10과 본문·전체 폭 보존 |

가져오기는 HTML을 데이터로만 파싱한다. 스크립트 실행과 외부 리소스 로딩이 발생하지 않으며, 입력 DOM이나 속성을 편집기에 옮기지 않는다. 새 영상은 기존 YouTube privacy-enhanced 또는 Vimeo URL 검사와 공통 iframe 정책을 적용해 생성한다. iframe에 그 정책 관련 속성이 명시돼 있으면 호환되는 값만 받는다. 본문 코드의 HTML entity는 브라우저 HTML과 같은 방식으로 해석하며 줄바꿈은 HTML 표준에 따라 정규화한다.

전체 페이지, 일반 본문 블록, 임의 인라인 서식·CSS, iframe 대체 콘텐츠 또는 출처·정책 불일치는 위치가 있는 진단을 반환한다. 문서 일부를 먼저 삽입하지 않는다. 파서가 무시한 마크업과 닫는 태그 누락도 거부한다. 지원 HTML에서 보존하는 것은 코드 내용과 구조적 속성이다. 이미 발행 HTML에 표시되지 않은 편집 전용 정보와 원래의 엔티티 표기·속성 순서는 복구 범위에 포함되지 않는다. 전체 문서 HTML 변환은 P2.4에서 다룬다.

## 재실행

- `pnpm review:regression E189` — 파서에 넘기는 순수 조각, 출력과 의미를 비교하는 fixture, 거부 위치를 검증한다.
- Playground를 가동한 뒤 `pnpm review:regression E190` 또는 `pnpm test:html-media-import` — 파일 선택, Undo/Redo, JSON 저장·재열기, HTML 재발행·재입력, 거부 후 DOM·JSON·HTML 보존을 검증한다. 기본 WebKit과 Brave를 사용하며 영상 응답은 테스트에서 대체한다.
- `pnpm package:check` — 패키지의 변환 진입점이 독립 소비자에서 동작하는지 확인한다.
