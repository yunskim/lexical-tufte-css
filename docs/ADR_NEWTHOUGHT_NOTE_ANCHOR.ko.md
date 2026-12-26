# ADR: newthought와 sidenote의 anchor 표현

- 상태: **채택·구현·검증**
- 범위: P2.2.e, F05/F10
- 참조: `fixtures/tufte/newthought-sidenote-reference.html`

## 결정

정본에서는 `tufte-span(kind:'newthought')`과 `tufte-sidenote`가 인접 형제다. `packages/render/src/index.ts`에서 두 노드가 바로 이어질 때 label을 newthought 안의 마지막 요소로 발행하고, input과 payload는 바깥의 인접 형제로 발행한다. 편집과 저장에서는 노트 ID, 노트 본문, 선택 대상이 기존 단일 노트에 속한다.

원본은 두 부모에 걸친 관계를 사용한다. 편집 트리에 별도 anchor를 만들면 참조가 끊어질 수 있고 복사·이동·삭제 때 두 노드를 함께 다뤄야 한다. 인접성에 따른 렌더링은 별도 anchor 노드나 새 스키마 버전을 요구하지 않는다. 중간에 다른 노드가 있거나 뒤의 노트가 마진노트이면 일반 label/input/payload 순서를 사용한다.

## 증거

- `tests/upstream-newthought-sidenote-browser.mjs`와 `tests/upstream-full-document-roundtrip-browser.mjs`가 부모 분할, `label[for]`와 `input[id]`, 정본 저장·재열기와 발행을 검증한다.
- `packages/render/test/upstream-demo.test.mjs`가 일반 노트, 중간 텍스트, 마진노트에서 label이 이동하지 않는 것을 검증한다.
- 모바일 실기기·운영체제 입력·실제 보조기술은 P6 수락표를 따른다.
