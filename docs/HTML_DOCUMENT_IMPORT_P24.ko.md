# P2.4 HTML 문서 가져오기

Playground의 **Open HTML Document**에서 HTML 파일을 선택한다. 변환과 편집기 재직렬화 검증이 끝나면 문서를 열고 Undo/Redo의 기준을 새 문서로 설정한다. **Save JSON**이 정본을 보관하고 **Export HTML**이 순수 렌더러로 article을 발행한다. **Import HTML Blocks**는 코드·영상 조각을 열린 문서에 추가하는 명령이다. [조각 가져오기](HTML_MEDIA_FRAGMENT_P23D.ko.md)

라이브러리에서는 `@lexical-tufte/document/html-document`의 `parseTufteHTMLDocument(source, {fallbackId, fallbackLocale})`를 사용한다. 성공 결과의 `document`는 검증한 스키마 v1 JSON이며 실패 결과에는 `diagnostics`가 있다. 브라우저의 편집기 진입점은 변환 JSON과 편집기 재직렬화 JSON을 각각 발행하여 article HTML의 동일성을 확인한 뒤 문서를 교체한다.

## 지원 범위

| 입력 | 검증과 제한 |
| --- | --- |
| 고정 공식 문서 | 9개 section, 60개 블록, 7개 노트와 newthought의 교차 부모 인접 구조를 지원한다. HTML 문법상 생략 가능한 문단 끝과 문서 끝의 공백을 인식한다. 고정 원본의 활성 iframe은 현재 정책에서 거부한다. [공식 예제 대응표](UPSTREAM_DOM_PARITY_P22E.ko.md) |
| 프로젝트 발행 HTML | 단일 article에서 제목과 제목 앵커, 노트, 그림과 코드·영상을 복원한다. 발행 article ID에서 문서 ID, 길이가 포함된 발행 노트 접두부에서 정본 ID를 복원한다. 합본 HTML의 여러 article은 거부한다. |
| 제3자 Tufte 문서 | h1과 부제목, section, h2/h3, 문단, 구분선, 목록 및 정의 목록, 인용·제사·출처, 노트, 그림, 표, 코드·영상과 공용 인라인 서식을 지원한다. 제목은 텍스트와 인라인 코드, 정의·표 셀은 스키마가 허용하는 자식을 요구한다. 목록 시작 번호는 보존하며 편집 시 바뀌는 개별 번호 점프와 인접한 같은 종류 목록은 거부한다. |

- 입력은 단일 `article` 또는 명시적인 HTML5 doctype·`html`·`head`·`body` 안의 단일 article이다. head의 문서 제목, UTF-8, viewport, 스타일시트 링크는 페이지 설정으로 읽는다. 발행용 스타일은 기존 호스트가 제공한다. 제목과 locale은 article의 h1과 lang을 사용하며 페이지 lang을 대체값으로 사용한다.
- 파서는 실제 소스 구간과 해석된 구조를 대조한다. 허용 태그·속성과 닫는 태그, 노트 인접 관계, 링크와 이미지 URL을 검사한다. 대응되지 않는 노트, 중복 ID, 파서가 삽입하거나 옮긴 구조, 임의 스타일·스크립트, 다중 article은 위치를 포함한 진단을 표시한다. 거부 뒤에는 열린 편집 상태와 Undo/Redo가 유지된다.
- 제3자 노트의 checkbox ID는 노트 정본 ID로 보존하고, 그 checkbox를 가리킨 직접 fragment 링크는 새 발행 ID로 연결한다. 일반 heading ID와 링크는 유지한다. 발행 구조에 필요한 toggle의 접근 가능한 이름과 링크의 보안 속성은 기존 발행 규칙을 적용한다.
- 발행 HTML에서 복원할 수 있는 이미지는 URL·대체 텍스트·표시 치수까지다. 프로젝트 내부 자산 ID, 호스트 이미지 연결, 편집 이력과 상대 URL의 원본 파일 위치는 JSON으로 복원할 정보가 필요하다. 상대 URL 문자열은 그대로 보존한다.
- 고정 예제를 직접 가져오려면 활성 `iframe`의 주소를 `https://www.youtube-nocookie.com/embed/YslQ2625TR4`로 바꾸고, `frameborder`를 제거하고, 의미 있는 `title`을 추가한다. 영상 wrapper는 기존 16:9 정책을 적용한다. 예제에서 문자로 표시하는 코드에는 원래 주소와 속성을 그대로 보존한다.

## 반복 검증

기존 포트에서 Playground를 실행한 뒤 `pnpm test:html-document-import`를 실행한다. 순수 파서의 범위·거부 사례와 제품의 공식·발행·제3자 HTML 입력, 편집 → 저장 → 재열기 → 재발행, 거부 뒤 Undo/Redo를 검사한다. 발행 표와 노트는 375·759·760·761·1440px에서 확인한다. 보조 HTML·미리보기와 발행 HTML의 비교 및 코드·영상 조각 회귀는 [P2.3.e 검증표](MEDIA_ROUNDTRIP_P23E.ko.md)를 따른다.
