# 한 문단을 직접 고치거나 AI에 맡기기

앱이 문단 하나를 선택하면 그 문단 안에서 직접 고치거나 마지막 줄에 요청을 적는다. 제안에 동의할 때만 호스트가 변경을 받는다. 기본 편집기와 블로그에는 AI 메뉴나 모델 연결이 추가되지 않는다.

## 설치 후 AI 설정

아래 명령은 Node.js 24 환경에서 AI 기능을 포함한 개발용 설치 파일이 있는 폴더를 기준으로 한다. 기존 공개판 rc.4에는 이 명령이 없다.

```sh
npm install ./yunskim-lexical-tufte-editor-0.1.0-rc.5-dev.1.tgz
npx lexical-tufte-ai
```

1. 터미널에 표시된 `http://127.0.0.1:…/`을 열고 **AI 설정**에서 제공자를 선택한다. 교재 교정기는 ‘엔트로피 교정.command’를 열면 같은 설정이 나온다.
2. 아래 표에 따라 준비한 뒤 **확인 후 연결**을 누른다. 이때는 로그인 상태나 모델 접근만 확인한다. 원고는 보내지 않는다. 모델에서 구조화된 응답까지 지원하는지는 첫 요청에서 확인된다.
3. **+ AI 요청**을 누르거나 ⌘ Enter로 같은 편집기의 마지막 줄을 연다. 예를 들어 ‘두 문장으로 나눠 주세요’라고 적고 **AI에게 보내기**를 누른다. 설치 예제에서는 작성한 문단과 요청만 모델에 전달한다. 계정 사용량이나 비용이 발생할 수 있다.
4. 제안을 비교한 뒤 승인하거나 반려한다. 예제의 저장 내용은 새로 고침하면 사라진다. 다른 제공자를 쓰려면 **AI 설정 → 연결 해제** 후 다시 선택한다. 마칠 때는 터미널에서 Control+C를 누른다.

| 제공자 | 준비할 것 |
|---|---|
| [Codex CLI](https://developers.openai.com/codex/noninteractive/) | 편집 서버를 실행하는 계정으로 `codex login`을 마친다. 기존 로그인이 있으면 바로 연결한다. 실행 파일을 직접 지정하려면 서버에서 `TUFTE_CODEX_BIN`을 설정한다. |
| [OpenAI API](https://developers.openai.com/api/docs/guides/structured-outputs) | API 키와 Responses API에서 JSON 스키마를 지원하는 모델 ID를 입력한다. |
| [Claude API](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) | Anthropic API 키와 구조화된 출력을 지원하는 모델 ID를 입력한다. |
| [Ollama](https://docs.ollama.com/api/chat) | 같은 컴퓨터에서 Ollama를 실행하고 [설치 목록](https://docs.ollama.com/api/tags)에 있는 모델 이름을 입력한다. 서버 주소는 `127.0.0.1:11434`로 고정된다. |

키 입력란은 제출할 때 비운다. 서버는 키를 연결별 메모리에만 두고 최대 한 시간 후 삭제한다. 탭을 닫거나 새로 고칠 때도 해제를 시도한다. 확실히 종료하려면 **연결 해제**를 누른다. 이미 제공자에 보낸 데이터는 취소로 회수할 수 없다. 직접 편집과 메모에는 연결이 필요 없다.

## 내 앱에 설정 화면 붙이기

아래 ‘앱에서 켜기’ 예제에서 `generate={suggest}` 자리에 `providerEndpoint="/api/ai"`를 지정하면 설정이 편집기 위에 나타난다. 앱이 직접 관리하는 편집기에서는 `AIProviderSettings`의 `endpoint`와 `onConnection`을 사용한다. 연결된 객체의 `generate`로 제안을 요청할 수 있다. 연결 해제 때는 `null`을 받는다.

Node.js 쪽에서는 `@yunskim/lexical-tufte-editor/ai/server`의 `createAIProviders()`를 사용자별로 한 번 만든다. 같은 출처에서 JSON POST만 허용하며 `/api/ai/` 아래의 `providers`, `connect`, `disconnect`, `suggest`에 대해 `await service.request(action, body, signal)`을 호출한다. 서버를 닫을 때 `service.close()`를 호출한다. [설치 예제 서버](../distribution/editor/ai-local.mjs)는 로컬 단일 사용자용이다. 이 포트를 외부에 공개하면 안 된다. 공동 작업 앱은 사용자 인증, 문서 권한, 버전 확인을 별도로 처리하고 각 사용자의 연결을 격리한다. 요청 본문과 토큰은 기록하지 않는다.

앱 전용 제공자는 서버에서 `createAIProviders({custom: {label, connect}})`로 등록한다. `connect(signal)`은 인증을 확인한 뒤 `async (context, signal) => ({text, reason})` 함수를 반환한다. 문서별 지침은 `instructions`로 지정할 수 있다.

## 연결 없이 먼저 써 보기

빌드한 저장소에서 `node scripts/build-ai-demo.mjs`를 실행하면 `dist/ai-demo/index.html`을 브라우저로 바로 열 수 있다. 개발 중에는 `pnpm dev:editor`를 실행하고 표시된 주소 뒤에 `/ai.html`을 붙인다. [예제 코드](../examples/editor/src/aiDemo.tsx)는 회의록 한 문단을 메모리에서만 바꾼다.

1. ‘+ AI 요청’을 누르고 ‘짧게’라고 쓴다. 단축키는 Mac에서 ⌘ Enter, 그 밖에서는 Ctrl Enter다. 마지막 줄에 직접 `@AI 짧게`를 써도 된다.
2. ‘AI에게 보내기’를 누른다. 예제는 정해 둔 문장을 돌려주며 네트워크로 문단을 전송하지 않는다.
3. 원문과 수정안, 바뀐 이유를 읽고 ‘반려’하거나 ‘수정안 편집’으로 문장을 더 고친다. 직접 고친 경우에는 ‘수정안 비교’를 누른다.
4. ‘승인’을 누르면 아래의 저장된 본문과 버전이 바뀐다. 새로 고침하면 예제는 초기화된다.
5. 메모는 ‘+ 메모’ 또는 ⌘ Shift Enter, Ctrl Shift Enter로 시작한다. 직접 입력할 때는 `@메모` 또는 `@memo` 뒤에 한 칸 띄운다. ‘메모 저장’은 별도 콜백만 실행한다.

## 앱에서 켜기

이 기능은 현재 저장소에서 빌드한 버전에 들어 있다. 이미 공개한 0.1.0-rc.4에는 들어 있지 않다. 모노레포에서는 아래 경로를 쓰고, [직접 빌드한 독립 패키지](../tests/standalone/README.md)에서는 두 import의 패키지 이름을 `@yunskim/lexical-tufte-editor`로 바꾼다. AI 편집 화면은 React에서 바로 실행되며 이 화면만 쓸 때는 iframe 파일을 복사할 필요가 없다.

```jsx
import {AIEditPlugin, createAIEditClient, toParagraphPatch} from '@lexical-tufte/editor-react/ai';
import '@lexical-tufte/editor-react/ai.css';

const suggest = createAIEditClient('/api/suggest');

export function Paragraph({snapshot, row, saveMemo, saveApproved, setSnapshot}) {
  return <AIEditPlugin
    locale="ko-KR"
    documentId={snapshot.id}
    paragraphId={row.id}
    revision={snapshot.baseRevision}
    text={row.text}
    generate={suggest}
    onMemo={saveMemo}
    onApprove={async change => {
      const patch = toParagraphPatch('my-notes', change);
      const next = await saveApproved(patch);
      setSnapshot(next);
    }}
  />;
}
```

호스트는 `snapshot.paragraphs`에서 고유 ID로 현재 `row`를 찾는다. 저장이 끝나면 다음 버전의 문단 목록으로 교체한다. 문서 ID, 문단 ID, 버전, 원문 또는 언어가 바뀌면 편집 세션이 초기화된다. 전환 전에 미저장 초안을 처리하는 정책은 앱에서 정한다. 읽기 전용일 때는 `readonly`를 전달한다.

| 연결 지점 | 전달하는 값 | 호스트가 할 일 |
| --- | --- | --- |
| `generate(request, signal)` | 문서·문단 ID, 버전, `draft`, `instruction` | 수정안 `text`와 이유 `reason`을 반환한다. 빈 `text`는 답변만 보여 준다. |
| `onMemo(note)` | 문서·문단 ID, 버전, `message` | 메모를 별도로 저장한다. |
| `onApprove(change)` | 문서·문단 ID, 버전, `before`, `after` | 권한과 최신 버전을 확인하고 승인된 변경을 저장한다. 실패하면 예외를 던진다. |

`generate`와 `onMemo`는 각각 생략할 수 있다. `onApprove`만 연결하면 수동 교정과 비교를 쓸 수 있다. 한 번에 서식 없는 한 문단을 편집한다. 서식, 그림, 여러 문단, 수식 노드의 변환은 지원하지 않는다. 지시와 메모는 각각 2,000자, 모델이 제안한 문장은 20,000자, 이유는 4,000자까지다.

## 모델과 저장소 연결

`createAIEditClient`는 사용자가 보낼 때만 같은 출처의 지정 경로로 JSON POST 요청을 보낸다. 위 코드의 주소는 앱이 구현할 예다. 모델 인증과 문서별 권한 검사는 서버에서 처리한다. 모델에는 필요한 본문과 지시만 전달한다. 저장·발행 도구와 인증 정보를 모델 입력에 넣지 않는다. 서버가 받는 예시는 다음과 같다.

```json
{"documentId":"minutes","paragraphId":"decision","revision":"v1","draft":"회의에서 결정된 사항에 대한 확인을 부탁드립니다.","instruction":"짧게"}
```

```json
{"text":"회의에서 정한 내용을 확인해 주세요.","reason":"확인을 부탁드립니다를 확인해 주세요로 줄였습니다."}
```

모델을 직접 선택하려면 같은 계약의 함수를 `generate`로 넘긴다. 취소 신호를 전달하고, 요청 중 내용이 바뀌면 이전 응답을 적용하지 않는다. 취소 전에 서버에 도착한 요청은 이미 처리 중일 수 있다.

`toParagraphPatch`는 승인한 문단을 Document API v1의 `{apiVersion, plugin, id, baseRevision, edits: [{id, text}]}` 형태로 바꾼다. 이 단계에서 메모·지시·원문은 제외한다. 서버는 허용한 플러그인만 사용하고 문단 소속과 버전을 다시 검사한다. `api.patch`가 돌려주는 변경안은 호스트가 검증하고 버전 조건을 걸어 저장해야 한다. 교재의 Markdown 서식, 업무 시스템의 태스크 완료, 배포 등은 각 호스트가 결정한다.

## 확인하기

- `pnpm test:ai-edit`로 Chromium과 모바일 너비 WebKit에서 직접 편집, 메모, 취소, 비교, 반려, 승인, 오류 응답을 확인한다.
- `AI_PACKAGE_DIR=/path/to/extracted-package node tests/ai-edit-browser.mjs`로 독립 패키지의 JS와 CSS를 같은 조건에서 확인한다.
- `pnpm check`와 `node scripts/pack-and-check.mjs`로 타입, 기본 진입점과 패키지 내보내기를 확인한다.

## 2027-01-02 검증 기록

선택형 기본 플러그인을 기존 저장소에서 제공한다는 요청에 따라 일반 편집기 진입점은 유지하고 React와 독립 배포 패키지에 각각 `/ai`와 `/ai.css`를 추가했다. 이전의 지연 응답과 편집 대상 변경 사례를 검토했다. 입력과 초점 복귀, WebKit 버전, 오프라인 파일 검사 기록은 E280–E282와 M260–M262에 있다.

- `pnpm check`, 여덟 패키지 검사, 기존 controlled-editor-browser 검사를 통과했다.
- 소스 빌드와 독립 tgz를 풀어 각각 Chromium 1280px와 WebKit 375px에서 검사했다. 모의 응답과 HTTP 요청 가로채기로 실패·취소·재시도와 본문 변경을 확인했다. 오프라인 파일에서도 양쪽 브라우저로 승인까지 확인했다.
- 교재의 엔트로피 부록에서 한 문단 변경안을 만들고 버전 불일치가 거부되는지 확인했다. 원고에는 쓰지 않았다.
- 실제 모델 호출과 물리 기기의 한글 조합 입력은 확인하지 않았다. 첫 호스트 연결 때 권한 거부, 승인 저장 충돌과 실기기 입력을 다시 확인한다.

## 제공자 연결 검사

2027-01-02. E283·M263과 E284·M264를 반영했다. `pnpm check`에는 제공자 테스트 6건이 포함된다. 설치본과 교재 교정기는 아래처럼 각각 실행한다. 각 명령은 Chromium 1280px와 WebKit 375px를 검사한다.

```sh
AI_PACKAGE_DIR=/path/to/node_modules/@yunskim/lexical-tufte-editor node tests/ai-settings-browser.mjs
AI_BOOK_ROOT=/path/to/addition-and-multiplication node tests/ai-settings-browser.mjs
```

기본 검사는 임시 CLI로 문단을 전송하고 수정안 도착을 확인한다. 위 명령 앞에 `AI_LOGIN_ONLY=1`을 지정하면 실제 Codex 로그인 확인까지만 진행한다. 두 방식에서 다른 출처의 접근 거부, 키 입력 초기화와 오류 표시, 연결 후 초점과 연결 해제 후 원문 보존을 확인했다. 제공자 API는 모의 응답으로 검사했다. 유료 모델 생성, 실물 휴대폰 조작과 실제 Magnolia Works 계정 연결은 검사하지 않았다.

### 문서 전체에서 플러그인 메뉴 사용하기

`TufteEditor`의 `menus`를 생략하면 기존 화면이 유지된다. 빈 배열이면 공통 편집 도구와 블록·삽입·더보기 메뉴가 나타난다. 기본 컴포넌트가 메뉴 순서, 초점, 키보드 이동과 배치를 관리한다. 호스트가 명시적으로 등록한 플러그인만 뒤에 붙는다.

```tsx
import {TufteEditor, type EditorMenu} from '@lexical-tufte/editor-react';
import {aiMenu} from '@lexical-tufte/editor-react/ai';

const menus: EditorMenu[] = [
  aiMenu(beginInlineRequest, openProviderSettings),
  {id:'review', label:'검토', items:[
    {id:'compare', label:'변경 비교', disabled:!dirty, run:()=>openComparison()}
  ]}
];
<TufteEditor value={doc} onChange={setDoc} menus={menus}/>
```

메뉴 ID는 고유해야 한다. block, insert, more는 예약되어 있고 중복 ID는 앞선 메뉴만 사용한다. 항목의 run(editor)은 현재 편집기를 받는다. renderToolbar를 전달하면 호스트가 React 포털로 위치를 정할 수 있다. 읽기 전용일 때 툴바는 숨긴다. AI 작업 선택은 beginInlineRequest에 요청문 문자열을 전달한다. 실제 전송·취소·비교·승인·저장은 호스트에서 관리한다. 메뉴와 연결 정보는 문서에 저장되지 않는다.

로컬 강의 호스트에서 320·375·768·1366px, 키보드 End·아래 화살표·Escape, 문단 변환과 실행 취소, AI 초안·모의 응답·승인, 저장 충돌을 검사했다. 실제 모바일 기기와 외부 AI 요청은 이 검사에 포함하지 않았다.

## 플러그인을 어디에 연결할까

| 하고 싶은 일 | 연결할 곳 | 호스트가 맡을 일 |
| --- | --- | --- |
| 문단을 AI와 교정 | 선택형 AI 컴포넌트와 `/ai.css` | 문단 ID, 원문, 현재 리비전을 넘기고 승인한 제안을 저장 |
| 모델 제공자 연결 | Node의 `/ai/server` | 사용자별 서비스와 접근 권한, 연결 해제, 비밀 키 관리 |
| 편집 명령 추가 | 소스 워크스페이스의 React `TufteEditor`에 `menus` 전달 | 고유한 메뉴 ID와 명령, 배치 위치 제공 |
| 목차·그림 번호·PDF 양식 | 문서를 조립하고 출력하는 호스트 | 문서 구조를 읽어 화면과 출력물에 같은 규칙 적용 |

### 메뉴를 추가하는 예

소스 워크스페이스의 `@lexical-tufte/editor-react`에서 다음처럼 사용할 수 있다. 기존 React 호스트가 전달하던 문서와 저장 콜백은 그대로 둔다. 이 예제는 선택한 글자의 수만 호스트에 알린다.

```tsx
import {TufteEditor} from '@lexical-tufte/editor-react';
import {$getSelection} from 'lexical';
import type {ComponentProps} from 'react';

export function WithCount(props: ComponentProps<typeof TufteEditor>) {
  return <TufteEditor {...props} menus={[{
    id: 'tools', label: 'Tools',
    items: [{
      id: 'count', label: 'Count selection',
      run(editor) {
        const size = editor.getEditorState().read(
          () => $getSelection()?.getTextContent().length ?? 0
        );
        window.alert(String(size));
      }
    }]
  }]} />;
}
```

`menus`를 생략하면 이 도구 모음은 표시되지 않는다. 빈 배열은 표준 명령만 표시한다. `renderToolbar`로 도구 모음을 호스트의 지정 위치에 렌더링할 수 있다. 읽기 전용 화면에서는 명령을 노출하지 않는다. 배포용 iframe에 이 React 속성을 직접 전달할 수는 없다.

### 설치와 검증

1. [개발용 설치 파일](https://github.com/yunskim/lexical-tufte-css/releases/tag/v0.1.0-rc.5-dev.1)을 받아 위 설치 명령을 실행한다. 일반 편집기만 사용하면 제공자 연결은 필요 없다.
2. 예제의 임시 문단으로 제안을 요청한다. 취소했을 때 원문이 유지되고 승인하면 선택한 문단만 바뀌는지 확인한다.
3. 호스트에서 문서가 바뀌거나 저장 버전이 달라지면 이전 제안을 자동 적용하지 않는다. 저장 실패 때는 제안을 남겨 다시 비교한다.
4. 연결을 끊고 일반 편집기를 열어 AI 요청 없이 편집할 수 있는지 확인한다. 호스트에서 등록한 메뉴나 가져오기 규칙을 빼도 원고는 보존한다.
