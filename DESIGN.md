---
version: alpha
name: Lexical Tufte CSS
description: 공개 글의 읽기 흐름과 편집 상태를 구분하는 블로그·편집기 화면 원칙
---

## 첫 화면과 이동

- 공개 화면은 글 제목과 발행일, 요약 순으로 글을 찾게 한다. 개별 글에서는 사이트 이름으로 목록에 돌아간다. Archive, Tags, Atom feed를 같은 위치에 둔다. 발행 본문의 여백과 사이드노트 영역은 Tufte CSS에 맡긴다.
- 관리 화면은 로그인 후 글을 고르거나 새 초안을 만든다. 선택한 글에 굵은 글씨와 세로선, aria-current를 함께 쓰고 제목으로 포커스를 옮긴다. 미저장 상태와 작업 결과를 글과 함께 읽을 수 있게 한다. 실패하면 원인과 다시 조작할 입력란이 보여야 한다.
- 독립 편집기에서는 세 메뉴의 이름을 항상 표시한다. 작은 화면에서는 보조 아이콘보다 메뉴 이름에 공간을 먼저 배정한다. 본문 편집과 블록 조작은 구분한다.

## 역할과 구현

| 역할 | 밝은 화면 / 어두운 화면 | 적용 위치와 이유 |
| --- | --- | --- |
| 종이 | #fffff8 / #151515 | 관리자 --paper와 발행 배경을 맞춰 편집과 읽기의 연속성을 유지한다. |
| 강조 | #245345 / #b0dec8 | 공개 --blog-accent, 관리자 --accent. 링크에는 밑줄, 주요 동작에는 채움을 쓴다. |
| 보조 정보 | #505c56 / #c4cec6 | --blog-muted와 --muted로 날짜와 안내를 본문에서 구분한다. |
| 구분선 | #bcc6bb / #59665f | --blog-rule과 --rule로 글과 영역을 구분한다. 입력 테두리는 별도 --edge를 쓴다. |
| 오류 | #952d21 / #ffb4a8 | 관리자 --danger와 오류 문구를 함께 쓴다. |

제목과 읽기에는 ET Book과 본명조, 메뉴와 입력 안내에는 본고딕과 시스템 산세리프를 쓴다. 독립 편집기는 기존 --tufte-ink, --tufte-paper, --tufte-sans를 유지한다.
공개 목록은 최대 54rem, 로그인은 30rem, 목록과 편집을 함께 보는 작업 영역은 76rem으로 제한한다. 작은 폭에서는 한 열로 읽는다. 주요 터치 버튼은 높이 44px 이상으로 두고 포커스 윤곽선을 보존한다.

[공개 화면](packages/theme/blog.css) · [관리 화면](examples/blog/src/style.css) · [편집기](playground/overlay/packages/lexical-playground/src/plugins/TuftePlayground.css)

## 변경 시 확인

320px와 375px 터치 화면, 넓은 화면에서 글 읽기 → 로그인 실패와 재시도 → 글 선택 → 편집을 확인한다. 밝고 어두운 테마에서 색 대비, 키보드 이동과 Escape 복귀, 이름 잘림, 가로 넘침을 확인한다. 브라우저 200% 확대와 텍스트 확대를 구분하고 실기기 확인 여부를 작업 기록에 명시한다.

### 상단 툴바

영문 블록 선택기는 현재 위치를 표시한다. Document Title과 Subtitle은 문서당 하나이므로 기존 위치를 찾아가거나 처음에 만든다. Paragraph, Section Heading, Subheading은 현재 블록을 변환한다. 새 블록을 추가할 때는 Insert, 나머지 서식과 편집 명령은 More를 사용한다. 우클릭 메뉴는 별도의 분류를 유지한다.

버튼 수에는 메뉴 세 개가 포함된다. 화면 너비에서 편집기 바깥 여백과 내부 패딩을 제외한 툴바 너비를 기준으로 정한다.

| 사용 가능 폭 | 버튼 | 배치 |
| --- | --- | --- |
| 62rem 이상 | 17 | 이력, 블록, 인라인 서식, 두 목록과 인용, 두 노트, 그림과 표, Insert, More |
| 44rem 이상 62rem 미만 | 12 | 목록·인용·그림·표는 Insert에서 선택 |
| 44rem 미만 | 10 | 위에 Undo·Redo·Bold·Italic·Link·Sidenote·Margin Note, 아래에 세 메뉴 |
| 15rem 미만 | 10 | 확대 시 메뉴당 한 줄을 사용해 이름을 보존 |

모바일에서 New Thought는 More, Inline Code는 Insert에서 찾는다. 아이콘과 명령, 운영체제별 단축키는 메뉴와 공유한다. 비활성화와 눌림 상태를 구분한다. Tab으로 툴바에 한 번 진입하고 좌우 방향키로 화면 순서대로 이동한다. Home과 End는 처음과 끝으로 이동한다. 변경 시 tests/playground-quick-actions-browser.mjs와 tests/p6-accessibility-browser.mjs로 확인한다.

### Tufte 전용 작성과 편집 보조

공통 디자인 원칙의 첫 과업, 기존 서체와 색상, 한 손 조작, 포커스 복귀 기준을 적용한다. 발행 요소와 편집기 전용 동작을 구분한다.

- 텍스트 서식은 packages/document/src/tuftePolicy.ts의 strong, em, code, sup를 사용한다. Tufte 전용 sans, newthought, numeral, danger는 구조가 있는 span으로 별도 보존한다. 링크 자체의 밑줄과 코드 토큰 표시는 유지한다.
- 밑줄·취소선·아래 첨자·일반 형광 강조·임의 정렬을 새로 만들지 않는다. 기존 JSON은 구조 검증과 무손실 재열기 검사를 거친다. 정책 밖의 서식은 진단과 함께 HTML 발행을 막고 원문을 유지한다. Markdown은 굵게·기울임·인라인 코드·링크만 변환한다. 목록과 제목은 문맥을 확인하는 전용 명령을 사용한다.
- 데스크톱·태블릿의 밑줄 위치에는 New Thought를 둔다. More의 Writing Tools에 Table of Contents, Find & Replace, Focus Mode, Keyboard Shortcuts를 둔다. 본문에 목차를 삽입하지 않는다. 링크 편집에는 URL 입력 이름과 키보드로 실행하는 수정·해제·적용·취소 버튼을 제공한다.
- 글자 수는 공백을 뺀 유니코드 코드 포인트 수, 단어 수는 공백으로 구분한 덩어리 수다. 제목과 노트가 포함된다. 파일 작업 영역에서 확인하고 입력할 때마다 읽어 주지 않는다.
- Save Local Version은 자동 복구와 별개로 현재 브라우저에 수동 저장한다. Local Draft Recovery에서 비교·복원하거나 버전을 직접 삭제한다. 복원·삭제 전에 확인하고, 저장에 실패하면 실패 문구를 표시한다.
- 빌드 및 Playground 타입 검사를 통과한 뒤 대상 브라우저와 URL을 설정하고 pnpm test:playground-tufte로 입력 정책과 작업 도구, 화면 폭별 툴바를 확인한다.
