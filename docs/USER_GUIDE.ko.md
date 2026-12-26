# Lexical Tufte CSS 사용 가이드

## 빠른 시작

저장소의 `codex/playground-editor` 작업 트리에서 Node.js 24와 pnpm 11.25.0을 사용합니다. 처음 실행할 때 Playground는 고정 버전의 Lexical 소스와 Tufte CSS 예제 자산을 준비합니다.

```sh
pnpm install --frozen-lockfile
bash playground/start.sh --port 5173
```

[Playground](http://127.0.0.1:5173/)에서 **Open Tufte Sample**을 선택한 뒤 제목과 본문을 편집합니다. **Save JSON**으로 저장하고 **Open JSON**으로 다시 엽니다. **Preview Articles**에서 발행 모양을 확인하고 **Export HTML**로 `<article>` 조각을 받습니다. 이미지를 참조하는 문서는 HTML을 제공할 호스트에도 해당 이미지를 제공해야 합니다.

실제 초안 저장과 발행을 로컬에서 시험하려면 [블로그 예제](../examples/blog/README.md)를 사용합니다. 이 예제는 별도 서버에서 초안 만들기, 미리보기, 저장한 리비전 발행, 비공개 전환, 이전 발행본 복원을 제공합니다.

## 기능별 사용법

| 범위 | Playground에서 하는 일 |
| --- | --- |
| F01–F03 · 구조와 글자 | **Document Elements**의 **Section**, **Section Heading (H2)**, **Subheading (H3)**를 사용합니다. 제목과 부제목은 페이지 상단에서 편집합니다. 문서 제목이나 H2/H3에 커서를 놓으면 **Editing → Edit Heading Anchor**가 활성화됩니다. 문단 서식은 **Formatting & Layout**, 링크는 **Document Elements → Link**에 있습니다. |
| F04–F05 · 서체와 Tufte 스타일 | 편집·미리보기·발행에서는 라틴 ET Book, 한글 본명조·본고딕 정책을 사용합니다. 텍스트를 선택하고 **Formatting & Layout**에서 **Sans Serif**, **New Thought**, **Old-style Numerals**, **Danger**를 적용합니다. |
| F06–F09 · 목록, 구분선, 인용 | **Document Elements**에서 **Bulleted List**, **Numbered List**, **Definition List**, **Divider**, **Block Quote**, **Epigraph**를 삽입합니다. 목록이나 인용에 커서를 두고 해당 항목 추가 및 출처 메뉴를 사용합니다. 인용문 텍스트 안에서도 노트를 삽입할 수 있습니다. |
| F10–F13 · 노트와 그림 | **Sidenote**, **Margin Note**, **Note Image**, **Figure**, **Figure Caption**, **Figure Margin Note**를 선택합니다. 편집기에서 Alt+↓로 다음 노트에 들어가고 Escape로 본문에 복귀합니다. 그림의 대체 텍스트는 삽입·편집 대화상자에 입력합니다. |
| F14–F19 · 레이아웃과 미디어 | **Figure**, **Full-width Block**, **Table with Headers**, **Inline Code**, **Code Block**, **Video Embed**, **ImageQuilt**를 삽입합니다. 선택한 블록에 맞춰 **Formatting & Layout**의 본문 폭·전체 폭·가로 스크롤 옵션을 사용합니다. 영상은 지원되는 YouTube·Vimeo URL과 제목을 사용합니다. |
| F20–F22 · 좁은 화면, 테마, 합본 | 발행 테마에서 760px 이하의 접힌 노트는 키보드 Space 또는 클릭으로 펼칩니다. 밝은·어두운 모양은 시스템 색상 설정을 따릅니다. **Preview Articles**에서 추가 JSON 파일을 선택하고 **Export Articles HTML**로 글별 ID가 분리된 합본을 저장합니다. |

블록 옆 **+**는 해당 블록 바로 아래에 삽입합니다. 우클릭과 블록 조작의 세부 키는 [블록 조작 가이드](EDITOR_BLOCK_ACTIONS.ko.md)와 [Playground 메뉴 가이드](../playground/README.ko.md)를 참고합니다. 기능별 수락 상태는 [F01–F22 작업표](PLAN.ko.md#tufte-전체-기능-검증표)와 [P6 증거표](P6_VERIFICATION.ko.md)에 있습니다.

## React에 편집기 연결

호스트의 편집 페이지에서 `TufteEditor`에 유효한 v1 문서를 넘깁니다. `onChange`의 값을 다시 `value`로 넘기고, 사용자가 저장할 때 호스트의 리비전 저장소에 기록합니다. `onChange`는 편집 스냅숏을 제공하며 저장 완료는 호스트가 알려 줍니다.

```tsx
import {useState} from 'react';
import type {TufteDocument} from '@lexical-tufte/document';
import {TufteEditor} from '@lexical-tufte/editor-react';
import '@lexical-tufte/editor-react/styles.css';
import '@lexical-tufte/theme/editor.css';

export function DraftEditor({initial}: {initial: TufteDocument}) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');

  return (
    <div className="tufte-editor-theme">
      <TufteEditor
        value={value}
        onChange={setValue}
        onError={problem => setError(problem.message)}
        ariaLabel="초안 본문 편집"
      />
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
```

호스트는 읽기 전용 화면에 `readonly`를, 외부 툴바에 `editorRef`를 사용할 수 있습니다. `assetAdapter`와 편집기별 `assetNamespace`를 넘기면 편집기가 호스트의 `AssetProvider`를 사용합니다. 실행 가능한 저장·오류·이미지 업로드 연결은 [블로그 관리자 예제](../examples/blog/src/main.tsx)에 있습니다.

## JSON 저장과 HTML 발행 API

저장소 루트에서 아래 명령을 실행하면 예제 JSON을 정본으로 직렬화하고 다시 읽어 발행 HTML을 출력합니다.

```sh
pnpm build
pnpm --filter @lexical-tufte/blog-example exec node --input-type=module <<'JS'
import {readFile} from 'node:fs/promises';
import {canonicalizeDocument, parseCanonicalDocument} from '@lexical-tufte/document';
import {renderArticle} from '@lexical-tufte/render';

const input = JSON.parse(await readFile('../../fixtures/tufte/server-document.json', 'utf8'));
const saved = canonicalizeDocument(input);
if (!saved.ok) throw new Error(JSON.stringify(saved.diagnostics));
const reopened = parseCanonicalDocument(saved.value);
if (!reopened.ok) throw new Error(JSON.stringify(reopened.diagnostics));
const published = renderArticle(reopened.value);
if (!published.ok) throw new Error(JSON.stringify(published.diagnostics));
console.log(published.html);
JS
```

전용 공개 페이지에는 `@lexical-tufte/theme/full-page.css`를 사용합니다. 기존 사이트에 삽입할 때는 `@lexical-tufte/theme/embedded.css`와 `<div class="tufte-embedded">`를 사용합니다. 스타일시트와 같은 기준 경로에서 `fonts/`와 `et-book/` 디렉터리를 제공하는 방법은 [테마 패키지](../packages/theme/README.md)를 참고합니다. 여러 글을 같은 페이지에 놓을 때는 글별로 고유한 `idPrefix`를 넘기고 `scopeHeadingIds: true`를 사용합니다.

외부의 한 글 전체는 `@lexical-tufte/document/html-document`의 `parseTufteHTMLDocument`, 그림·표·임베드 조각은 `@lexical-tufte/document/html-media-fragment`의 `parseTufteMediaFragment`로 파싱합니다. 실패 시 진단의 코드와 경로를 보여 주고 문서를 교체하거나 발행하지 않습니다. [HTML 변환 계약](HTML_DOCUMENT_IMPORT_P24.ko.md)

## 저장소 어댑터와 업그레이드

| 목적 | 공개 진입점 |
| --- | --- |
| 파일로 초안과 발행 저장 | 서버의 `@lexical-tufte/adapter-fs`에서 `FilePostRepository`와 `FilePublicationStore`를 연결합니다. `FileRecoveryStore`는 편집 복구 버퍼, `FileAssetStore`는 이미지에 사용합니다. [파일 어댑터와 내구성](../packages/adapter-fs/README.md) |
| 다른 저장소 또는 데이터베이스 | `@lexical-tufte/document`의 `PostRevisionStoreV2`, `@lexical-tufte/blog`의 `PublicationStore`·`EditorRecoveryStore` 계약에 맞춥니다. SQLite 구현은 각 패키지의 `SqlitePostRevisionStoreV2`, `SqlitePublicationAdapter`, `SqliteEditorRecoveryStore`를 참고합니다. [발행·복구 포트](../packages/blog/README.md) |
| 브라우저에서 호스트 자산 선택 | `@lexical-tufte/editor-ports`의 `AssetProvider`를 구현합니다. 검색 결과, 리비전, 갱신 가능한 URL은 호스트가 제공합니다. 인증과 파일시스템 어댑터는 서버에 둡니다. |

교체하기 전에 저장 원본을 보관합니다. v2 게시물은 `createPostBackupV2`로 현재 리비전을 백업할 수 있습니다. 구형 v1이나 이전 노트 형식은 `migrateStoredDocument`로 v2 저장 형식에 맞추고 `loadMigratedDocumentIntoEditor`로 편집 호환성을 확인합니다. 지원하지 않는 버전은 진단에 따라 원본을 보존합니다. 발행에 v2 저장 문서를 사용할 때는 `PublicationService` 경로를 사용합니다. [문서 마이그레이션 계약](LEXICAL_MIGRATION_CONTRACT.ko.md)

배포 전 `pnpm check`와 `pnpm package:check`를 실행하고 기존 JSON → 편집 → 저장 → 재열기 → 발행 표본을 검사합니다. 현재 패키지는 저장소 workspace와 로컬 tarball로 검증합니다. 사용 중인 React·Lexical 요구 버전은 각 패키지의 `peerDependencies`에서 확인합니다.

## 노드 확장

별도 Lexical 편집기를 구성할 때 `@lexical-tufte/lexical`의 `TUFTE_NODES`를 등록합니다. 문서 경계에는 `loadDocumentIntoEditor`와 `exportEditorToDocument`를 사용합니다. 원시 `EditorState.toJSON()`은 편집기 내부 스냅숏이므로 호스트 저장에는 정본 내보내기 경로를 사용합니다.

새 영속 노드를 추가할 때는 고유 타입과 버전을 정하고 `packages/document`의 노드·부모/자식 계약, `packages/lexical`의 클래스와 레지스트리, `packages/render`의 발행 프로필과 HTML 출력에 반영합니다. HTML 가져오기를 지원할 경우 변환 정책도 추가합니다. 기존 저장본과 신규 노드를 대상으로 JSON 재열기, HTML 발행, 미지원 구조 진단, 좁은 화면과 키보드 동작을 검증합니다. [블록 직렬화 계약](LEXICAL_BLOCK_SERIALIZATION.ko.md)
