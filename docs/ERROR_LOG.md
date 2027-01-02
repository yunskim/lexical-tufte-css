# 에러 기록

새 오류는 [AGENTS.md의 로컬 회귀 검증과 오류 리뷰](../AGENTS.md#로컬-회귀-검증과-오류-리뷰)에 따라 기록한다. 아래 항목을 새 기록에 사용하고, 재발하면 기존 E-ID의 날짜별 이력을 갱신한다.

- **E-ID, 날짜, 작업 ID 및 영향 범위**
- **최초 실패 증거** — 명령, 환경과 재현 조건, 기대 결과와 실제 결과, 관련 테스트 또는 로그
- **원인과 해결책** — 확인된 원인과 추정, 기존 검사가 놓친 조건, 적용한 수정과 임시 우회 여부
- **검증과 상태** — 수정 후 같은 재현 절차의 결과, 관련 회귀 결과, 미검증 범위와 연결된 [M-ID](ERROR_PREVENTION.md)

## E148 — 노트 플러그인 추출 후 예제 버튼의 미정의 함수 참조 (실행 검증, 2026-11-11)

- `examples/editor/src/main.tsx`의 `enterNote()`·`leaveNote()` 구현을 `TufteNoteInteractionPlugin`으로 이동하면서, 같은 파일의 **'다음 노트로'와 '본문으로'** 버튼이 이전 함수를 계속 직접 호출했다. 전체 파일 참조 검토에서 남은 두 호출을 발견했다.
- 원인: 코드 블록 이동의 정적 동일성(19/19)만 확인하고 이관한 함수의 **예제 외부 호출 지점**을 확인하지 않았다. 실제 `pnpm check`를 실행하지 못했으므로 해당 분리 커밋의 성공 여부는 미증명이며, 구체적인 TS diagnostics는 확보하지 않았다.
- 조치: 공유 플러그인에 `ENTER_TUFTE_NOTE_COMMAND`/`LEAVE_TUFTE_NOTE_COMMAND`를 등록·해제하고, 예제 버튼이 `dispatchCommand`로 재사용하도록 수정했다. `tests/note-browser.mjs`에 두 버튼의 실제 진입/복귀 단언과 패키지 JS 공개 export 검사를 추가했다.
- 당시 판정: 코드/정적 참조 수정, 실행 대기. 후속 Work 실행에서 전체 build/typecheck·unit629·package6 및 `note-browser.mjs`의 두 버튼과 공통 노트 상호작용 검사를 통과했다. E148의 버튼 경로 수정은 이 실행 범위에서 수락한다. [2026-11-11 실행 보고서](archive/VERIFICATION_DEFERRED_2026-11-11.ko.md). 재발 방지는 M131.


## E133 — cite 삭제의 단일 Undo 누락 (명시한 경계 검증 완료)

- P2.2.c C1.a 신규 headless 27개 중 cite 삭제의 Undo와 선택 비교 2개가 실패했다. 선택 비교는 내부 dirty flag까지 동일하다고 기대한 테스트 오류로, 실제 anchor/focus/format/style 동일성을 RangeSelection.is로 검사하도록 고쳤다.
- 제품 원인: Lexical 0.52 History는 dirty text가 하나이고 직렬화가 같으면 HISTORY_PUSH_TAG가 있어도 history merge한다. cite 삭제가 남은 author 텍스트의 next 링크만 변경하는 경우 삭제 자체가 Undo 항목으로 남지 않았다.
- 최초 removed leaf markDirty 우회는 headless에서 통과했지만 실제 1440px UI의 한 Undo가 cite 삭제 이전 대신 attribution 추가 이전까지 돌아가 실패했다. 이 우회는 제거했다.
- 수정: cite 삭제 후 부모 attribution/section-footer를 공개 $copyNode로 교체하고 남은 자식·모든 metadata·caret을 보존한다. 남은 텍스트의 부모 변경으로 실제 구조 편집을 이력에서 구분한다. cite-only/빈 attribution, 남은 본문/노트·서식, canonical 재열기와 실제 UI Undo/Redo를 검사한다. M123.
- 마지막 attribution 삭제로 빈 quote가 되는 경계는 빈 paragraph를 넣어 유효한 편집 위치를 유지한다. headless 최초 수정 후59개와 UI1440/375px 통과; 추가 빈 구조 회귀 포함 최종 check551·quotation63·실제UI1440/375px·package5개 통과. 전체 브라우저/실제 OS IME는 이번 범위 밖이다.


## E132 — 정의목록 추가 명령의 구조·위치 검증 누락 (지원/거부 경계 검증 완료)

- 2026-10-31 P2.2.b.3: malformed dd/dt 순서와 root 직속 dl에서 APPEND가 내용을 변경했다. 새 경계17개 중2개 실패로 재현했고 범위/조합/note 거부15개는 통과했다.
- 원인: append만 nearest dl의 클래스만 확인해 selectedGroup의 그룹 순서·선택 주체·최상위 section 검증을 사용하지 않았다.
- 조치: append도 이동/삭제와 같은 selectedGroup 경계를 사용한다. 잘못된 구조를 임의 수선하거나 변경하지 않고 INVALID_DEFINITION_SELECTION 진단으로 거부한다. 실행 결과는 정의목록 수락 보고서에 기록한다. M122.
- 추가 정적 검토: insert의 허용 자식 검사가 현재 block이 아닌 고정된 definition-list 타입을 검사하고 있었다. 현재 block의 canonical type을 검사하도록 수정하고 section의 직접 TextNode를 선택했을 때 무변경 진단하는 회귀를 추가했다. 처음2개 실패와 이 후속 정적 발견은 구분한다.
- 종료: check501·정의목록 두 폭·publication/contextual·package5개 통과. [범위/실행 보고서](archive/VERIFICATION_DEFINITION_LIST_2026-10-31.ko.md). 관련 과거 기록/상태와 환경·실기기·자산 한계는 유지한다. 다음 P2.2.c.1에서 재점검한다. CI 생략.

## E131 — 공식 문서 편집 회귀의 navigation load 대기 초과 (수락 경로 완화 검증, 리소스 원인 미확정)

- 2026-10-31 K5 전수 실행: upstream-full-document-editor-browser.mjs의 최초 page.goto가 load 대기10초 초과로 실패했다. editor DOM 검사 전의 실패이며 구체적으로 어떤 리소스가 지연됐는지는 미확정이다. 로컬 HTTP 준비 응답과 외부 URL 차단만으로 load 완료를 보장할 수 없다.
- 조치: 최초 탐색/재로드를 domcontentloaded로 하고 기존 editor.waitFor 및 실제 9섹션 복원·편집·이력·저장 검사를 그대로 수락 게이트로 유지한다. assertion이나 원본/golden, 시간 제한은 완화하지 않는다. 재실행 결과는 K5 보고서에 기록한다. M121.
- 종료: 해당 파일 독립 재실행과 편집/저장/발행 검사는 통과했다. K5 최종 unit483·package5·Python16/HTTP 및 browser35/36(기존 보류 자산1실패), 공식6폭 pixel차이0. [수락 결과](archive/VERIFICATION_LIST_ACCEPTANCE_2026-10-31.ko.md). 최초 실패와 재실행을 분리하고 구체적 지연 리소스는 미확정으로 남긴다. CI 생략.

## E130 — 중첩 목록 컨테이너의 변경 없는 Tab 소비 (지원/거부 경계 검증 완료)

- 2026-10-31 K4: list-only wrapper 자체의 element 선택에서 setIndent는 아무 작업도 하지 않는데 keyboard handler가 preventDefault와 true를 반환했다. 명시적 wrapper 선택을 만든 ul/ol 단위2개에서 재현했다.
- 원인: Lexical의 nested-list 컨테이너는 일반 항목의 indent/outdent 대상이 아니다. 기존 경계 검사는 이전 형제/깊이만 확인했다.
- 조치: 첫 자식이 ListNode인 컨테이너는 Tab/Shift+Tab을 기본 탐색에 위임하고 toolbar 명령은 진단·무변경 거부한다. UI 두 폭의 실제 기본 focus와 깊이19/20, 상태/노트 보존을 검사한다. M120 및 최종 K4 보고서 참조.
- 테스트 준비 오류: wrapper.selectStart()는 내부 텍스트로 내려가 최초 테스트가 컨테이너 선택을 검사하지 않았다. 공개 RangeSelection API로 wrapper element0을 선택하고 실제 anchor key를 확인한 뒤 재현·수정 검증했다. 통과했다는 사실만으로 입력 경계를 검증했다고 간주하지 않는다.
- 종료: check475·집중10개·포커스/목록 두 폭·contextual UI 및 package5개 통과. 기본 탐색·JSON/depth·노트 보존을 함께 확인했다. [실행 보고서](archive/VERIFICATION_TAB_FOCUS_2026-10-31.ko.md), M120. 다음 K5에서 재점검한다. CI 생략.

## E129 — 첫 비어 있지 않은 목록 항목 Backspace 해제 누락 (지원/거부 범위 검증 완료)

- 2026-10-31 K3 실제 browser: 첫 항목 시작에서 Backspace 후 UL이 남아 문단 해제 수락 검사가 실패했다. 기존 native 위임만으로 이 경계의 제품 동작을 보장할 수 없었다.
- 조치: root-level Tufte section의 첫 ul/ol 항목이며 문단에 허용된 phrasing 자식만 있을 때 HIGH handler가 문단으로 이동한다. 내용·노트 ID·direction/format/textFormat/textStyle과 나머지 목록을 보존하고 HISTORY_PUSH_TAG를 사용한다. 중첩 payload 전체를 강제 해제하지 않는다. 최종 실행은 후속 보고서 참조. M119.
- 테스트 절차 오류: 최초 headless 회귀 중 native 첫 항목 해제·일반 문자 삭제4건은 window object not found로 실패했다. 브라우저 Selection API 필요 경로를 fake DOM으로 통과시키지 않고 실제 browser로 이동했다. 구현한 Tufte 해제 경로는 DOM 없이도 별도 검사한다.
- 최종 check465개·package5개·목록1440/375px와 note browser3개 통과. 첫 nested payload는 진단·무변경 거부한다. 기존 nonempty 위임 회귀는 시작 경계의 새 소유권과 구분해 문자 내부 offset1을 검사하며 시작 offset0은 새 테스트에서 검사한다. [실행 결과](archive/VERIFICATION_BACKSPACE_2026-10-31.ko.md). M119를 적용했고 다음 K4/K5에서 재점검한다. CI 생략.

## 2026-10-27 K1·K2 종료 검증

E127/E128의 명시된 지원·거부 경계에서 수정 검증 완료. 최종 check458개·package5개·1440/375px 목록 UI 통과. 전체 browser34/35(보류 자산1실패), 공식6폭 pixel mask 밖 차이0이며 마지막 체크리스트 제외 조건 이후의 집중 재검증은 [보고서](archive/VERIFICATION_LIST_KEYBOARD_2026-10-27.ko.md)에 구분했다. E127의 모든 일반 혼합 구조 편집을 구현한 것은 아니며 K3/K4는 미완료다. 두 오류 문서의 전체 기록/상태를 재점검했고 환경·실기기 IME·스크린리더·보류 자산 한계는 유지한다. CI 생략.

## E128 — 실제 중첩 목록 저장 JSON을 발행기가 거부 (검증 범위 해결)

- 2026-10-27 새 목록 UI 회귀: Enter/Undo/Redo/저장·재열기는 성공했으나 renderArticle이 nested listitem.indent:1을 UNSUPPORTED_RENDER_PROPERTY로 거부했다.
- 원인: Lexical은 ListItemNode.getIndent()에서 구조적 깊이를 계산해 exportJSON에 넣는다. renderer profile은 모든 nonzero indent를 임의 서식으로 간주했다. 기존 목록 UI는 중첩 상태의 실제 JSON을 발행하지 않아 발견하지 못했다.
- 조치: listitem의 nonzero indent가 목록 조상 깊이와 일치할 때만 허용한다. 불일치 값과 다른 노드의 임의 들여쓰기는 계속 거부한다. 저장 JSON이나 golden을 지우거나 정규화하지 않았다. render 독립 회귀와 실제 nested Enter 저장·발행 UI로 검증한다. M118.

## 2026-10-27 목록 테스트 작성 중 E097/M088 가정 재발

- `section ul`의 동적 last()가 중첩 후 내부 UL을 가리켜 3개 외부 항목을 1개로 오판했다. 최종 section의 직접 자식 UL로 선택자를 제한했다.
- 빈 LI의 innerText는 BR 때문에 줄바꿈이지만 textContent는 빈 문자열이다. 빈 내용 검사는 textContent로 변경하고 실제 항목 수·구조·JSON assertion은 유지했다. 제품 오류와 테스트 오류를 구분한다. M117/M118의 실제 저장·발행 비교를 적용한다.
- Enter 끝 위치의 회귀 초안은 list-only 빈 wrapper도 계속 남을 것으로 기대했다. 실제 wrapper는 자식이 없어지면 제거되는 계약이므로 해당 기대만 수정했고 텍스트 있는 부모와 노트 보존 검사는 유지했다.
- 축약한 import 행 컨텍스트의 patch가 거부됐다. 파일 무변경을 확인하고 실제 완전한 컨텍스트로 재적용했다(M113). 실행 실패를 성공으로 취급하지 않았다.

## E127 — 중첩 항목 내어쓰기에서 텍스트 있는 부모 소실 (안전한 지원/거부 경계 검증)

- 2026-10-27 P2.2.b.2: 실제 registerRichText와 Tufte 핸들러의 등록 순서/ul·ol 교차 회귀에서 빈 중첩 항목 Enter 후 부모 Beta/Parent가 사라졌다(최초 집중35개 중5실패).
- 원인: Lexical0.52.0 ListItemNode.setIndent의 outdent는 부모 항목이 중첩 목록 전용 wrapper라는 가정 아래 그 부모를 제거한다. 문서에 허용된 텍스트+중첩 목록 혼합 부모에는 안전하지 않다. 기존 테스트는 Child/Tail만 확인해 부모 손실을 놓쳤다.
- 조치: 빈 항목 Enter는 앞쪽 부모 내용·뒤쪽 목록·메타데이터를 보존하며 직접 한 단계 이동한다. 일반 outdent의 혼합 부모는 진단 거부, Tab은 기본 탐색에 위임한다. 실제 RichText 등록 순서 두 가지와 ul/ol 교차 회귀를 추가했다. 최종 검증은 LIST_KEYBOARD_P22B2.ko.md에 기록한다. M117.
- K3 후속 재현: 실제 registerRichText의 Backspace→DELETE_CHARACTER→collapseAtStart도 같은 내부 outdent를 호출해 Parent와 backspace-parent 노트를 제거했다(ul/ol 두 회귀 모두 실패). toolbar/Tab 거부만으로 이 경로를 보호하지 못하므로 키보드의 항목 시작 경계까지 검사한다. 일반 문자 삭제와 안전한 병합은 위임한다.

## 2026-10-25 전체 회귀 재실행 점검

기준 `25d8995`: check425·package5·Python16/HTTP·제안 모델12그룹 통과. browser34/35통과(보류 자산 등록1실패, 파일timeout·skip0), 공식6폭 mask 밖 pixel차이0. E004는 공식 설치기 fallback으로 완화, M004의 설치 완료→기본 shell smoke→전체 회귀를 적용해 E005 재발 없음. E124/M113의 동일 venv 지정 적용. 두 오류 문서 전체 기록·상태를 재점검했고 미구현 자산/OS IME 등의 제한은 유지한다. [실행 보고서](archive/VERIFICATION_RETEST_2026-10-25.ko.md). 다음 기능 작업 시작·완료 및 환경 변경 시 재점검. CI 생략.



## 2026-10-24 잔여 회귀 실행 및 E004/E005 재발 점검

검증 기준 `7636a98`: check425개·package5개·Python16/HTTP·발행 제안 모델12그룹 통과. browser34/35 통과, 유일한 실패는 기존 보류된 문서 이미지 자산 등록 버튼 부재다. 파일timeout·skip0. 공식6폭 pixel 대조와 note-dom 통과. [실행 증거](archive/VERIFICATION_REMAINING_TESTS_2026-10-24.ko.md), [JSON](verification/remaining-tests-20261024.json). CI 생략.

- **E004 재발:** 최초 CDN 응답의 ZIP central-directory 오류 후 공식 설치기 Microsoft fallback이 고정 Chromium134/headless shell 설치에 성공했다. 네트워크/캐시의 상세 원인은 미확정이며 일반 다운로드 문제를 해결 처리하지 않는다.
- **E005 재발:** 설치 완료 전 일반 Chromium 경로를 지정한 smoke에서 singleton socket() Operation not permitted로 종료했다. 기존 기본 shell 대책을 지키지 않은 절차 실수다. 설치 완료를 회수한 뒤 기본 headless shell smoke 및35개 파일 실행으로 검증했다. 권한 변경 없이 환경 완화 상태를 유지한다.
- 두 문서 전체 기록/상태를 점검하고 M004를 설치 완료→기본 shell smoke→전체 회귀의 순서로 강화했다. 보류 자산·실제 OS IME·이전 환경의 한계는 해결 처리하지 않는다. 다음 점검: P2.2.b.2 시작/완료 또는 브라우저 환경 변경 시.

## E126 — Tufte span HTML 복원 누락 및 native export의 정렬 소실 (해결)

- 발견(2026-10-23, P2.2.b.1): TufteSpanNode에 importDOM이 없어서 HTML에서 sans/newthought/numeral/danger 의미를 복원할 수 없었다. 새 실제 브라우저 왕복에서 native export 후 format:right가 빈 값으로 바뀌는 실패도 재현했다.
- 원인: ElementNode 기본 HTML export는 Tufte 종류를 해석하는 converter를 제공하지 않으며 인라인 정렬도 출력하지 않는다. JSON 왕복/일반 기본값 출력 통과만으로 HTML 의미 보존을 입증할 수 없었다.
- 수정: 인식한 Tufte class를 typed node로 복원하고 native export에 scoped 정렬 class를 출력. dir 및 단일 안전한 text-align 입력을 보존하고 복수 kind/알 수 없는 속성·클래스/임의·중복·important CSS/정렬 충돌은 오류 처리한다. 원본 style 문자열도 검사해 CSSOM의 잘못된 선언 생략을 손실 승인으로 오인하지 않는다.
- 검증:4 kind×3방향/정렬 입력의 native/publisher 왕복36회, malformed12종 거부 시 기존 편집 상태 보존. inline unit15개와 실제 UI1440/375px history/저장/IME guard·취소/키보드 Space 검증. 전체 check425개·package5개·Python16/HTTP 및 browser34/35 통과, 유일한 실패는 기존 보류 자산 등록이다. M116 참조.
- 지원 한계: HTML 검증은 인라인 span/link fragment다. 전체 문서/노트 controls/외부 HTML strict importer는 P2.4에 남는다. 실제 OS IME/스크린리더는 P6. [보고서](archive/VERIFICATION_INLINE_SPAN_2026-10-23.ko.md).

## 2026-10-23 E120/E123 수정 및 전체 원본 대조 완료

기준 `bb2b80e` 후속 변경: **check423개·package5개 소비·Python16개·HTTP 통과, browser33통과/1실패/timeout·skip0**. 유일한 실패는 보류 중인 문서 자산 등록 UI다. [최신 보고서](archive/VERIFICATION_UPSTREAM_PARITY_2026-10-23.ko.md). 이전29/5 등은 각 과거 tree의 이력이다.

- E123 해결: Lexical DOM reconciler가 하위 텍스트에서 textFormat/textStyle을 계산한다. base serializer는 직접 TextNode 자식만 확인하여 링크 안에만 텍스트가 있는 노트의 파생 값2를 저장했다. NoteNode는 모든 텍스트 자손 유무로 저장 필요성을 판단한다. 텍스트 없는 이미지 노트의 명시적 insertion format은 보존한다. 중첩/이미지 전용 회귀와 실제9섹션 편집·Undo/Redo·저장·재열기 통과.
- E120 해결: 선택 필드 layout:'tufte'가 원본 CSS의 figure/div.iframe-wrapper > 단일 iframe을 명시한다. layout 생략 시 기존 임의 비율·CSP 출력 유지. 충돌 비율/알 수 없는 layout 거부, v1/v2/clone/두 wrapper 및 기존5비율×5폭 CSP 검증 통과. [저장 계약](EMBED_LAYOUT.ko.md).
- 공식9섹션/60블록/7노트의 strict 저장·재열기·DOM, 실제 React 편집, 6폭 geometry 및 iframe 제외 exact RGBA pixel 비교 통과. 원본 라이브러리 버전·HTML/CSS·기존 golden은 변경하지 않았다. 외부 iframe 재생은 별도 호스트 검증이다.

## E125 — 앞선 제품 실패에 가려진 원본 대조 테스트의 잘못된 기대

- 전체 DOM 검사에서 Object.entries를 정렬한 배열 JSON을 빈 객체 문자열 '{}'와 비교해 항상 실패했다. 양쪽에 같은 normalized 함수를 사용하도록 수정했다.
- 독립 복사본 편집 후 원본 불변성 검사가 onDisk와 migrated.document의 JSON 문자열을 비교해 속성 순서 차이를 변경으로 오판했다. 편집 전 onDisk 문자열을 캡처하고 동일 객체의 편집 후 문자열과 비교해 실제 변경을 검사한다. 전체 DOM·한정 텍스트 수정 검사는 유지한다.
- Figures/전체 roundtrip의 접근성 이름에 E119와 같은 옛 spelling이 남았다. 현행 고정 이름으로 수정하고 모든 활성 소스를 검색했다. audit:notes에 구형 이름 검출을 추가했고, 이 검사가 tree serializer 테스트의 추가2곳을 찾아 함께 수정했다.
- 검증: audit181파일 및 전체423개·browser33/34 통과. 테스트 조건 완화나 skip 없음. 유일한 자산 실패는 기존 보류 기능이다. M114/M115.
- 문서 patch의 동일 파일 중복 target은 적용 거부됐다. 한 Update 항목으로 합쳐 재적용했으며 미적용 상태에서 파일을 덮어쓰지 않았다. M113의 컨텍스트 확인 절차를 유지한다.

## 2026-10-23 E117 수정 및 재검증

기준 `be2317d` 후속 수정. **check418개·package5개·Python16개·HTTP 통과, browser29통과/5실패/timeout·skip0**. [최신 보고서](archive/VERIFICATION_NODE_REGISTRY_2026-10-23.ko.md). 아래12/20/2는 이전 tree의 이력이다.

- E117: base factory를 유지하고 metadata 블록은 고유 runtime type으로 등록, canonical 저장 경계에서 기존 paragraph/quote/heading을 보존. heading 기본 factory 충돌도 함께 해결. 기본 factory/transform·v1/v2 메타데이터·기존 golden·HostLink/HostAsset·React 기본 편집 회귀 통과. 상세 [계약](LEXICAL_BLOCK_SERIALIZATION.ko.md). 전체 원본 편집 parity까지 해결했다는 뜻은 아니다.
- E114: bridge 파일 timeout 해소, titleId v1→v2→저장→재열기 회귀 통과.
- E118: packed JS/선언 검사 통과, 파일 시간 초과 없음. 실행 제한은 유지한다.
- E120: roundtrip이 이제9개 섹션의 저장/재열기 후 iframe-wrapper 검사까지 도달해 실패. Figures와 full visual도 같은 구조 차이로 계속 실패. 미해결.

## E121 — 내부 runtime JSON과 canonical 저장 JSON의 경계 미분리

- 원인: registry 충돌을 피하려고 고유 내부 type을 도입하면 raw toJSON을 기존 문서로 직접 저장하는 경로가 호환되지 않는다. root/section의 own undefined는 JSON 저장 전후 deep equality에도 차이를 만들었다.
- 조치: blockSerialization에 명시적 canonical export/parse를 구현하고 bridge·예제 저장/복구/검사·관련 테스트를 연결했다. type 변환은 노드 children 위치에 한정, 저장 schema/golden은 유지. JSON에 없는 undefined는 export에서 제외한다. parser 입력 unknown의 root 검사를 추가해 TS2345와 잘못된 호출 경계를 해결했다.
- 검증: 전체418개 및 패키지 소비 통과. 단위 기본factory/transform·metadata 고유 type·v1/v2 동등성·detached export·원자적 거부 회귀 포함. M111.
- 작업 절차 오류: 초안 patch에서 잘못된 헤더/상대 경로로 적용이 거부됐다. 파일은 변경되지 않았으며 실제 현재 컨텍스트/절대 경로를 확인해 재적용했다. M113.

## E122 — 브라우저 선택자·재구성 fixture에 오래된 실행 가정

- dimensions의 부분일치 불러오기 selector가 두 버튼에 일치해 strict mode 실패. exact:true 적용 후 실제 크기 수정/저장/재로드 테스트 통과.
- 전체 editor의 JSON textarea는 닫힌 details 내부인데 열지 않고 읽었다. summary를 열고 읽도록 수정. closed details 안의 role locator로 부모를 찾을 수 없었던 초안도 textarea 속성 selector로 교정. HTML open 속성의 빈 문자열을 false로 취급하지 않고 존재 여부로 검사.
- upstream 재구성 helper는 원본 HTML에서 읽지 않은 root textFormat:0/textStyle:''를 추가했다. Lexical0.52는 이 기본값을 생략하므로 strict bridge가 손실로 거부했다. helper에서 **추가한 기본값 두 개만** 제거하고9섹션/60블록/7노트·콘텐츠·metadata 검사는 유지. validator나 손실 거부를 완화하지 않았다.
- 재검증: dimensions 통과. 전체 roundtrip은 저장/재열기·titleId 보존을 통과하고 E120 iframe 검사에서 실패. 전체 editor는 실제 JSON 비교에 도달해 E123을 발견. M112.

## E123 — React 전체 문서 재열기에서 노트 textFormat 추가 (해결)

- 실제9섹션 restore 후 첫 JSON 비교에서 sn-in-his-later-books sidenote에 원본 상태에 없는 textFormat:2가 추가됐다. DOM 또는 콘텐츠 삭제를 확인한 것은 아니지만 **정확한 저장 동등성 실패**다.
- headless 왕복은 통과하므로 React 갱신/정규화 경로를 별도 분석해야 한다. 정확한 쓰기 지점/원인은 아직 확정하지 않았다. 서식 필드를 무조건 삭제하거나 수락 비교에서 제외하지 않았다.
- 후속 확인: 상단 최신 실행 기록과 같이 중첩 텍스트의 파생 서식 저장을 수정했고 단위 및 실제 React 전체 문서 restore/Undo/Redo/재로드를 검증했다. M112/M114.

## E124 — HTTP 회귀가 테스트 venv 대신 시스템 Python을 사용

- 최초 실행은 시스템 Python에 uvicorn이 없어 ModuleNotFoundError. pytest 실행 venv와 HTTP subprocess의 interpreter가 달랐다.
- RECOVERY_PYTHON=/tmp/tufte-recheck-python/bin/python으로 기존 의존성 설치 환경을 명시해 재실행 통과. 전역 설치나 의존성 변경 없음. M113.
- P5 종료 검증에서 기본 실행 이름 `python`이 없어 `spawn python ENOENT`가 재발했다. 테스트가 시작 오류를 처리하고 자식 프로세스·임시 DB를 정리하게 수정했다. 경로가 없는 인터프리터에는 가상환경 지정 안내를 확인했고, 별도 Python 3.13 가상환경에 기존 잠금 의존성을 설치한 뒤 `RECOVERY_PYTHON`을 명시해 실제 HTTP와 pytest를 통과했다.

## 2026-10-23 remediation 브랜치 재검증

기준 `383d25c`, 현재 판정은 [재검증 보고서](archive/VERIFICATION_BROWSER_REMEDIATION_2026-10-23.ko.md). browser **12통과/20실패/2시간초과**, 전체 통과 아님. 아래 main의 19/15는 과거 별도 tree 결과다. E115 문서 회귀는 57개 패키지 테스트에서 통과했지만 E114 bridge 회귀는 파일 시간 초과로 미검증이다.

## E116 — unknown 입력의 closure 내부 타입 좁히기 유실

- 최초 빌드: validate.ts의 중첩 visit에서 input.titleId 접근이 TS18046으로 실패.
- 수정: 객체 검사 이후 titleId를 지역 상수에 캡처해 기존 충돌 검사에 사용. validator 규칙 변경 없음.
- 검증: 수정 후 전체 build/typecheck 및 document57개 통과. 해결. M107.

## E117 — 동일 wire type을 사용하는 Lexical 교체 노드 등록 충돌 (해결)

- 확인: TufteParagraphNode/ParagraphNode는 paragraph, TufteQuoteNode/QuoteNode는 quote type을 공유한다. TUFTE_NODES의 마지막 replace 항목이 Lexical0.52 registry의 해당 type을 기본 klass로 덮어쓴다.
- 재현: heading-id.test.mjs의 block command 테스트가 `$createParagraphNode()` → replacement 생성에서 `Type paragraph in node TufteParagraphNode does not match registered node ParagraphNode with the same type`으로 실패. 다수 편집기 브라우저는 .editor 생성 이전 실패.
- 정적 근거: Lexical의 resolveRegisteredNodeAfterReplacements는 withKlass의 getType으로 다음 registry를 찾는다. 같은 type이면 자기 자신을 반복할 위험이 있다. 각 대기 프로세스의 스택을 확보한 것은 아니므로 모든 시간 초과의 직접 원인으로 단정하지 않는다.
- 조치/잔여: 강제 등록 우회, node_modules 변경, wire type의 임의 변경, metadata 제거로 숨기지 않았다. 기본 factory/transform, paragraph sans·quote cite, 기존 JSON/v2 bridge를 함께 보존하는 등록 설계 수정 후 전체 회귀 필요. M108.

## E118 — 멈춘 테스트/packed consumer의 무제한 대기

- pnpm check가 Lexical 테스트에서, package:check가 packed JS consumer에서 진행되지 않아 해당 실행을 중단했다. 완료 통과로 기록하지 않음.
- 조치: 단위 파일별 15초, 잔여 브라우저 파일별 40초+종료 유예3초로 결과를 독립 회수. packed JS 15초/선언30초 제한을 스크립트에 반영.
- 재실행: packed JS가 ETIMEDOUT으로 명확히 실패, 후속 선언 검사는 도달하지 못함. all-nodes/document-bridge 단위 파일과 note-export/full-document-roundtrip 브라우저 시간 초과 유지. 제한 시간은 제품 수정이 아니다. M109.

## E119 — 공식 섹션 테스트에 오래된 marginnote 접근성 이름 잔류

- fundamentals/sidenotes가 `Toggle margin note`를 기대했지만 현재 renderer의 고정 이름은 `Toggle marginnote`다(E109와 같은 원인 재발).
- 세 기대값만 수정하고 접근 가능한 이름·연결·모바일 toggle 수락은 유지. 두 파일 독립 재실행 통과. M100/M110.

## E120 — iframe 발행 DOM과 공식 전체 페이지 수락 계약 차이 (해결)

- 자산9개 무결성 검증·동기화 후 실제 시각 테스트를 실행했다. published iframe은 `figure.tufte-embed` + 보조 svg이며 수락 계약은 단일 iframe을 가진 `figure.iframe-wrapper`다.
- visual은 `Modernized published iframe/snippet changed`에서 실패하여 픽셀 비교에 도달하지 못했다. Figures 섹션은 svg 부재 검사에서 실패. screenshot이 생성됐다는 이유로 parity 통과라고 하지 않는다.
- 후속: layout:'tufte'로 공식 구조를 명시하고 기존 임의 비율과 함께 검증했다. 최종 Figures/전체 roundtrip/6폭 visual 통과. 원본·golden·수락 조건을 유지했다. M110/M114.

## E114 — v2 문서 브리지에서 문서 제목 앵커(titleId) 소실 위험

- 발견(2026-10-23, E1 정적 점검): `packages/lexical/src/documentBridge.ts`의 `loadMigratedDocumentIntoEditor` 및 `exportEditorToDocumentV2`가 문서 envelope의 `titleId`를 v1 strict bridge로 전달하지 않았다. 특히 v2 export는 `titleId`를 제거하므로 공식 Tufte CSS의 `h1#tufte-css` 앵커가 저장·재열기 후 사라질 수 있었다.
- 수정: v1↔v2 투영 시 `titleId`를 선택적으로 전달한다. 검증은 원래 schema validator를 사용하고 `editorFormat`, `assets`, `lexicalState` 등 기존 계약을 유지한다.
- 회귀 테스트 추가: `packages/lexical/test/document-bridge.test.mjs`의 v1→v2→JSON 저장→재열기→v2 export 동등성 및 입력 불변성 검사.
- 판정: 코드·테스트 **작성**, 테스트·빌드·실제 브라우저 검증 **미실행**. M105 참조.

## E115 — 서로 다른 섹션의 heading.id 중복으로 발행 앵커 충돌

- 발견(2026-10-23, E1 정적 점검): `packages/document/src/validate.ts`는 제목 ID와 heading ID의 충돌은 검사하지만 **heading 사이**의 중복은 거부하지 않았다. 여러 섹션에서 동일한 `id`를 발행할 수 있었다.
- 수정: 문서 전체 heading ID의 집합을 검증 순회에서 추적해 `DUPLICATE_HEADING_ID` 진단을 발생시킨다. 유효한 개별 섹션 ID 및 기존 `DUPLICATE_TITLE_ID` 계약을 유지한다.
- 회귀 테스트 추가: `packages/document/test/document.test.mjs`에서 여러 섹션의 중복, 서로 다른 ID의 정상 수용, title ID와의 충돌 및 입력 불변성 확인.
- 판정: 코드·테스트 **작성**, 실제 실행 **미완료**. M106 참조.


## E113 — 이미지 속성을 브라우저 prompt에 의존하고 대상 노드 정체성을 잃을 위험

- 발견(2026-10-23): 노트 이미지 선택·설명·크기 기능이 메인 UI에 없고 기존 브라우저 테스트는 prompt 기반 UX를 요구했다. 이미지 교체로 구현하면 assetId/hostAsset 식별자와 선택 위치·저장 동등성 보존이 어려워진다.
- 조치: Wagtail의 검색/썸네일 선택/상세 속성 편집 흐름을 참고한 모달 추가. 선택 당시 note/image key를 보유해 폼 포커스 이동 뒤에도 대상 확인. `InlineImageNode.setImagePresentation`에서 alt 및 크기를 일괄 검증해 동일 노드·자산 연결을 유지. 구형 prompt 기반 두 브라우저 테스트는 접근 가능한 실제 폼 검증으로 변경.
- 상태: 코드 및 테스트 작성, 빌드·실행 검증 전. **문서 자산 라이브러리/업로드 및 관리 envelope는 미구현**이며 자산 등록 테스트는 계속 실패 대상으로 분리한다. M104 참조.


## E111 — 발행 노트 DOM wrapper와 기본 텍스트 span이 원본 구조를 훼손

- 정적 원인(2026-10-23): publisher는 `data-tufte-note` wrapper 아래 label/input/payload를 출력했고, 모든 text를 `tufte-pre-wrap` span으로 감쌌다. 공식 Tufte CSS에서는 세 노트 요소가 직접 형제이며, newthought+인접 sidenote의 label만 newthought 안에 있다. 두 경로가 같은 Lexical 모델을 가져도 DOM 동등성 검사를 통과할 수 없다.
- 조치: publisher의 세 요소를 직접 형제로 배치하고 문단의 즉시 인접 newthought/sidenote에만 split-parent 출력을 적용. 일반 text span 추가를 중단하고 자연스러운 HTML 공백 처리로 변경. 관련 렌더 테스트와 서버 선택자 갱신.
- 상태: 코드 수정, 빌드·테스트 **미실행**. 정확한 DOM·시각 차이와 남은 브라우저 실패는 재검증 대기. M102 참조.

## E112 — 숨겨진 주석 체크박스 키보드 포커스 부재 및 허위 통과 테스트

- 원인(2026-10-23): 공식 CSS는 `input.margin-toggle {display:none}`을 사용한다. 출판 접근성 요구에는 키보드 포커스가 필요하며 기존 `tests/note-browser.mjs`의 `[data-tufte-note]` 조회는 wrapper 제거 후 빈 배열에서 `.every()`가 항상 true가 될 수 있었다.
- 조치: scoped CSS에서 체크박스를 레이아웃을 차지하지 않는 시각적 숨김 형태로 복원해 포커스 가능하게 하고, `:focus-visible` 레이블 강조 추가. 존재 개수·실제 연결/인접/접근 가능한 이름을 검사하도록 브라우저 테스트를 수정.
- 상태: 코드·검사 수정, 실제 브라우저 포커스·모바일 동작 **재실행 전**. M103 참조.


## 2026-10-23 main 실행 검증

기준 `c081546ee4275129b9f41a1a3012e61371d57271`과 후속 수정. 최종 check403개·package5개 소비·Python16개·HTTP 통과, browser34개 중 19통과/15실패. CI 생략. 이전 작업 브랜치의 실행 결과와 혼합하지 않는다. [검증 보고서](archive/VERIFICATION_MAIN_2026-10-23.ko.md) 및 파일별 결과가 현재 판정이다.

## E105 — editor-ports 의존성의 lockfile·tarball 소비 누락

- 최초 frozen install이 editor-ports의 TypeScript specifier 누락으로 실패했다. 설치 정합성 보정 후 lockfile diff는 editor-ports importer와 lexical→editor-ports workspace link 추가뿐임을 확인하고 frozen 재실행 통과했다.
- package consumer는 lexical이 import하는 editor-ports를 임시 소비 환경에 설치하지 않아 ERR_MODULE_NOT_FOUND로 실패했다. pack/check 대상에 editor-ports를 포함하고 LICENSE/notices/OFL 및 prepack 정책을 동일 적용했다.
- 상태: frozen install 및 실제 5개 tarball JS/선언/SQL/왕복 소비 검사 통과. M097.
- 2026-12-26 · 새 체크아웃에서의 개발 서버 시작도 확인했다. `56a782d`의 빈 폴더에서 pnpm 11.25.0 고정 설치 후 별도 빌드 없이 `pnpm dev:editor`를 실행했다. document·editor-ports → lexical → editor-react 빌드 후 Brave에서 HTML과 /src/main.tsx가 모두 HTTP 200이고 편집 영역이 표시됐다. M097.

## E106 — HostAsset 타입 좁히기와 async publication state 사용 오류

- 빌드에서 InlineImageNode.exportJSON의 반복 getLatest 호출 때문에 hostAsset 필수 필드가 optional로 추론됐다. 한 번 얻은 최신 node로 분기·복제하여 타입과 detached JSON을 유지했다.
- SqlitePublicationAdapter.commitPublication이 Promise인 readState를 Result처럼 읽었다. 잠금 안의 조회를 기존 동기 private head로 통일해 await 없는 CAS 트랜잭션 경계를 유지했다.
- 상태: 전체 build/typecheck, 관련 host-link/image·publication unit 회귀 및 pnpm check 통과. M098.
- 2026-12-26 · 이미지 직렬화의 기존 TS2322 증상을 재점검했다. E105의 초기 빌드와 `packages/lexical/test/note.test.mjs`의 hostAsset 복제본 변경 후 원본 보존 검사를 통과했다. M098.

## E107 — 실행 테스트의 오래된 API·불명확한 fixture 입력

- note.kind, 과거 import 오류 문자열 기대가 남았고 host-link exportDOM 테스트가 active editor와 editor 인자를 제공하지 않았다. 두 blog 테스트는 parameter property가 있는 TS 원본을 Node strip-only 모드로 import했다.
- concrete type/실제 버전 거부를 검사하고 active EditorState.read 및 exportDOM(editor)를 사용한다. blog 테스트는 빌드된 JS를 소비한다.
- hostLink(undefined) fixture helper의 기본값이 유효한 reference를 만들어 잘못된 입력 거부 테스트가 실패했다. 필드를 직접 undefined로 지정하여 실제 부정 입력을 검사한다.
- 상태: package unit 전부 실행, 403통과/실패·skip0. M099.

## E108 — generation 0과 stale CAS 혼동, 손상 fixture를 막는 immutable trigger

- Restore expectedGeneration:0은 유효한 오래된 generation이 아니라 INVALID_PUBLICATION_INPUT이다. 두 번째 발행으로 실제 generation2를 만든 뒤 generation1의 stale Restore/Unpublish를 검사하고, 0의 입력 거부도 별도 확인한다.
- snapshot 손상 테스트가 immutable SQL trigger에 먼저 막혀 checksum 검증에 도달하지 못했다. 운영 guard 거부를 먼저 assert한 다음 일회용 테스트 DB에서만 update trigger를 제거해 at-rest 손상을 주입한다. 운영 SQL/trigger는 변경하지 않았다.
- 상태: blog77개 및 SQLite adapter/service CAS·rollback·checksum 회귀 통과. M099.

## E109 — 형제 HTML 출력에 남은 wrapper selector 및 accessible-name 기대

- note-dom-browser가 제거된 data-tufte-note wrapper를 조회해 0개를 반환했다. 실제 input 기준 label/payload 부모·인접성·ID·종류·모바일 열기/닫기를 검사하도록 수정했다.
- note-export-parity는 main의 공통 accessible name인 Toggle marginnote를 과거 Toggle margin note로 기대했다. 이름 기대만 현재 계약에 맞췄다.
- 상태: note-dom 재실행 통과. export-parity는 이름 검사를 지난 뒤 실제 publication split-parent 차이(E110)에서 여전히 실패한다. M100.

## E110 — main 런타임과 이관된 브라우저 수락 계약 불일치 (미해결)

- 후속 정적 보완(2026-10-23): `fix/main-browser-parity-20261023`에서 시각 자산 검증·명시적 동기화 경로, 원본 메타데이터(`titleId`/heading.id/quote.cite/paragraph.sans)와 bare 상대 이미지 경로, 마진노트 우선 figure 구조, Lexical roundtrip을 선별 반영했다. **변경 후 빌드·테스트 미실행**이므로 E110을 해결 처리하지 않는다. [후속 체크리스트](archive/MAIN_BROWSER_PARITY_REMEDIATION_2026-10-23.ko.md) 참조.

- 실제 browser34개 전수 실행 및 변경한 두 파일 재실행 후 15개 실패가 남았다. main에는 관리 자산 등록/노트 이미지 선택/크기 수정 UI가 없으며 테스트는 해당 버튼에서 timeout으로 실패한다.
- 전체/섹션 fixture는 titleId·heading.id·quote.cite·tufteClass, note-first figure 및 img/... 상대 URL을 요구하지만 main schema/validator는 지원하지 않는다. 전체 editor 로드는 같은 fixture를 받아들이지 못해 완료 상태를 얻지 못한다.
- 발행 renderer는 pre-wrap 및 note wrapper를 유지하고 newthought split-parent 처리를 하지 않아 opening DOM, Lexical/publication note parity 및 원본 newthought 대조가 실패한다. Lexical 쪽 이름/selector 기대만 고쳐 이 제품 차이를 숨기지 않았다.
- visual 테스트는 scripts/upstream-visual-assets.mjs 및 그 manifest/download 경로가 main에 없어 import 단계에서 실패한다. pixel comparator self-test의 통과는 공식 페이지 시각 비교 성공이 아니다.
- 상태: 미해결이며 기능 완료·원본 parity·전체 통과로 표시하지 않는다. main의 HostLink/HostAsset 계약을 보존하는 선별 구현/이관과 전체 재실행이 필요하다. M100/M101.

## E103 — concrete note 전환 후 테스트 코드와 golden fixture에 구형 API 잔류

- 발견(2026-10-23): 실행 전 정적 점검에서 Lexical 단위 테스트 다수가 제거된 `$createNoteNode()`를 호출하고, v2 서버 fixture와 all-node golden이 `tufte-note` + `kind`를 유지함. 이 상태에서 테스트 실행 시 가져오기/스키마 불일치가 발생할 수 있음.
- 처리: 실제 `SidenoteNode`/`MarginnoteNode` 팩터리, 직렬화 기대값, 서버 v1/v2 fixture, host-link all-node fixture를 갱신. 정적 검출용 `pnpm audit:notes`를 `pnpm check` 선행 단계에 추가.
- 상태: 2026-10-23 audit:notes/check 및 현행 fixture/golden 회귀 실행 통과. 추가 브라우저 통합 차이는 E110으로 분리한다. M095 참조.

## E104 — 발행 note 토글의 aria-label이 HTML 허용 목록에서 거부됨

- 발견(2026-10-23): `packages/render/src/index.ts`는 note checkbox에 `aria-label`을 발행하지만 `packages/render/src/tree.ts` 허용 속성에 없어 렌더 과정에서 예외가 발생할 수 있음.
- 처리: 허용 속성에 정확히 `aria-label`을 추가하고, 접근 가능한 input 직렬화 및 그림 마진노트 구조 회귀 테스트를 추가.
- 상태: 2026-10-23 render44개 및 관련 unit 직렬화 검사 통과. split-parent 구조 차이는 별도 미해결이다. M096 참조.


2026-10-19 완료 판정: E102 수정 후 check318개/browser16개/package4개/실제HTTP와 Python16개 통과. [실행 보고서](archive/VERIFICATION_DOMPARSER_2026-10-19.ko.md)의 범위에서 검증했다. 전체 원본 fidelity 차이는 해결 처리하지 않는다.

## E102 — 신규 upstream 정규식의 이중 escape 재발

- 2026-10-19 mainaa7cb0a check에서 신규2건 실패. label regex literal의 \\b, article/section의 \\b·\\s, RegExp 문자열의 과도한 escape가 실제 HTML 대신 literal backslash를 찾았다.
- literal은 단일 slash escape, RegExp 생성자 문자열은 문자열 계층을 한 번 더 escape하도록 수정했다. 기존 기대 구조·노트 pairing은 유지한다. E084/M077과 같은 원인 재발이며 M094 참조.

2026-10-18 upstream 후속 판정: E098–E101은 [대조 실행 보고서](archive/VERIFICATION_UPSTREAM_2026-10-18.ko.md)의 최종 check316개/browser15개/package4개 범위에서 검증했다. 기존 원본 전체 fidelity 차이는 해결 처리하지 않는다.

## E100 — span 부재를 부모 오류로 분류

- 새 회귀에서 span 밖 텍스트의 unwrap은 무변경 거부됐지만 INVALID_SPAN_PARENT를 반환해 명시한 INVALID_SPAN_SELECTION 기대와 불일치했다.
- span 부재를 먼저 selection 오류로 분리하고 실제 span 부모/자식 불허는 기존 parent 진단을 유지한다. M092.

## E101 — 목록 note fixture의 타입명·선택 위치 오류

- 중첩/추가 회귀가 실제 tufte-note를 note로 조회해 undefined 접근. annotated listitem.selectEnd는 마지막 note payload로 들어가 목록 명령이 의도대로 거부됐다.
- 실제 노드 타입명과 본문 텍스트 선택을 사용한다. note 내부 거부 정책을 우회하지 않고 note ID·형제/본문 보존 검사를 유지한다. M093.

## E098 — upstream 예제에 없는 확장 요소를 필수로 기대

- 2026-10-18 main02bb314 check의 새 upstream vocabulary 테스트가 figcaption에서 실패했다. 고정 index.html에는 figcaption/table/dl/dt/dd가 없으며 CSS/자체 확장 fixture와 원본 예제를 혼동했다.
- 실제 원본의 figure/img/pre/code/iframe 등을 검사하고 위 다섯 요소의 부재도 명시적으로 고정한다. 확장 렌더 지원은 기존 자체 fixture에서 검사하며 원본 전체 지원의 증거로 대체하지 않는다. M090 참조.

## E099 — marginnote 라벨 glyph 때문에 구조 비교에서 누락

- 새 노트 구조 regex가 빈 label만 허용해 ⊕ marginnote를 놓치고 두 노트 종류 기대값에서 실패했다.
- 실제 라벨 텍스트를 capture하여 sidenote 빈 값/marginnote ⊕를 각각 검증한다. 두 kind의 집합과 인접 input ID=label for도 검사하여 무조건 임의 내용을 허용하지 않는다. M091 참조.

2026-10-18 최종 판정: E088–E097의 수정/대책은 [실행 보고서](archive/VERIFICATION_2026-10-18.ko.md)의 check297개·browser15개·package4개 범위에서 검증했다. E086/E087 실행 대기도 현행 타입/명령/UI/의존성 검증 근거를 확보했다. 아래 최초 발견/과거 대기 기록은 이력으로 유지한다.

## E095 — 신규 browser snapshot이 접힌 details 내부 role을 조회

- inline-span snapshot이 숨겨진 문서 JSON textbox를 role로 찾다 timeout. list/definition helper에도 같은 패턴이 있었다.
- JSON·HTML 생성 후 details를 명시적으로 연 뒤 접근한다. 입력 데이터와 검사 내용은 유지했다. M088.

## E096 — 기본 RichText Enter가 목록 경계 처리보다 먼저 소비

- 실제 브라우저의 마지막 빈 listitem Enter에서 종료 대신 빈 항목이 추가됐다. 동일 EDITOR 우선순위의 RichText handler가 먼저 소비해 새 경계 핸들러까지 오지 않았다.
- 좁은 Enter/Backspace 경계 핸들러만 HIGH로 등록한다. 노트/IME/일반 텍스트는 false 반환으로 위임을 유지한다. 먼저 등록된 EDITOR handler와 함께 우선순위/일반 텍스트 위임 headless2건 추가 및 browser Enter/Backspace 실행. M089.

## E097 — 누적 목록 fixture에서 마지막 UL을 새 목록으로 오인

- 일반 Enter 분할 검사에서 이전부터 뒤에 있던 목록을 last UL로 골라 AlphaBeta가 아닌 목록을 편집해 timeout.
- 키보드 시나리오별 새 최종 section에 목록을 만든다. 마지막 목록 selector가 검사 대상과 일치하는 상태를 보장하고 실제 분할/병합 검사를 유지한다. M088.

## E092 — floating 메뉴의 일반 레이아웃 margin 잔류

- contextual 브라우저에서 메뉴 y+height가 viewport를 넘어섰다. 기본 block-context-menu margin이 fixed top 계산 밖에서 더해졌다.
- is-floating에 margin:0을 명시했다. 실제 기본/375px 경계 검사 통과. M086 참조.

## E093 — Shift+Tab 검사와 메뉴 밖 이동 계약 불일치

- 구현/M080은 메뉴 컨테이너 밖 이전 tabbable로 이동하지만 테스트는 컨테이너 안 토글을 기대해 실패했다.
- 이전 외부 요소인 editor focus를 검사한다. 닫힘/floating 제거/숨은 항목 focus 방지 검사는 유지했다. 제품 동작 변경 없음. M087.

## E094 — 인라인 browser가 첫 자식을 DOM Text로 가정

- 신규 inline-span 선택 helper가 Lexical span wrapper를 Text로 가정해 실행 전 실패했다.
- TreeWalker SHOW_TEXT로 실제 텍스트를 찾고 동일한 부분 offset 선택을 유지한다. wrapper를 제거하거나 제품을 바꾸지 않는다. M087.

## E090 — 정의 그룹 위로 이동의 insertBefore 수신자 반대

- 단위 테스트 두 건에서 down→up 왕복이 원본과 달라졌다. term.insertBefore(previousFirst)는 이전 그룹 첫 용어를 이동시켜 그룹을 손상했다.
- previousFirst.insertBefore(term/description)으로 선택 그룹 전체를 이전 그룹 앞에 순서대로 이동한다. 단일/다중 용어 그룹·note ID 왕복 테스트로 확인한다. M084 참조.

## E091 — 목록 회귀의 비교 깊이·구조적 들여쓰기 대상 불일치

- 유형 왕복 검사는 inline children 배열과 listitem 객체 배열을 서로 비교했다. Tab 검사는 실제 중첩 대상 대신 Lexical의 최상위 wrapper item 깊이를 기대했다.
- 양쪽 inline children을 비교하고 Tab 뒤 실제 마지막 텍스트의 부모 listitem 깊이를 검사한다. 제품 코드의 구조적 중첩 동작을 바꾸지 않는다. M085 참조.

## E088 — 목록 자식 검증 뒤 타입 좁히기 유실

- 2026-10-18 main0411b03 clean check에서 listCommands.ts의 getDirection/getChildren 등6개 TS2339 발생. some의 거부 조건은 items 배열을 ListItemNode[]로 좁히지 않았다.
- every의 명시적 ListItemNode 타입 술어로 동일한 전체 자식 허용 검증을 유지했다. M083 참조. 최종 실행 결과는 후속 보고서에 기록한다.

## E089 — mutable valid 불리언으로 selection 타입 추론 불가

- E088 수정 후 editor typecheck에서 captureTarget(selection)에 nullable BaseSelection이 전달돼 TS2345 발생. valid 변수의 값은 TypeScript의 range type guard가 아니다.
- captureTarget 호출 직전에 $isRangeSelection을 명시해 런타임/정적 계약을 함께 확인한다. M083 참조. 최종 실행 결과는 후속 보고서에 기록한다.

## E087 — editor example의 직접 import가 manifest·lockfile importer에 누락됨

- `examples/editor/src/main.tsx`가 `@lexical-tufte/document`와 `@lexical/rich-text`를 직접 import했으나 `examples/editor/package.json`에 둘 다 없었다. lockfile의 `examples/editor` importer에도 직접 선언되지 않았다.
- 기존 workspace의 전이 의존성/hoisting 때문에 우연히 해석될 가능성과 clean consumer에서 실패할 위험을 구분했다. 이번 점검에서 **직접 의존성 정합성 결함**을 발견했으며 설치 오류가 실제 발생했다고 주장하지 않는다.
- `c2a8e4a`, `e36382f`에서 두 manifest/lockfile을 동시에 수정했다. `pnpm install --frozen-lockfile`·`pnpm check` 성공 전에는 해결 완료로 처리하지 않는다.
- 상태: 코드·메타데이터 수정 완료, **검증 대기**. M081 참조.


## E086 — 메뉴 진입 경로별 open guard 누락 (코드 점검에서 발견)

- 선택 위치 보존 리팩터링 직후 우클릭 경로에 `menuOpenRef.current=true`가 중복 삽입되고, `Shift+F10/ContextMenu` 경로에는 삽입되지 않은 것을 소스 재조회에서 발견했다. 같은 문자열 치환의 반복 적용이 원인이었다.
- 우클릭 경로의 중복을 제거하고 키보드 경로에도 동일한 open guard를 지정했다 (`20418e9`). 세 진입 경로(우클릭·키보드·버튼)에서 열림 guard 설정을 정적 재점검했다.
- `tests/contextual-ui-browser.mjs`의 키보드 진입/첫 항목 focus 검증 및 실제 명령 실행은 사용자 요청에 따라 **일괄 테스트 대기**다. 정적 수정 사실과 실행 검증 완료를 구분한다.
- 상태: 코드 수정, **검증 대기**. M080 참조.


## E085 — 메뉴 표시와 키보드 focus 도착 시점 혼동

- contextual 검사에서 Shift+F10 후 group 표시만 기다리고 Escape를 보내, requestAnimationFrame의 첫 버튼 focus 이전에 키가 editor로 전달되어 닫힘 검사가 timeout했다.
- 키보드 진입 검사는 명시적으로 첫 버튼 focus를 기다린 뒤 Escape/방향키를 보낸다. focus 전에 입력한 매우 빠른 Escape의 사용자 동작 지원은 이번 범위에서 보장하지 않는다.
- 상태: 검사 readiness 수정. M078.

## E084 — 신규 섹션 브라우저 회귀의 정규식·삽입 위치 가정 오류

- 새 footer/cite 정규식에 이중 escape가 들어가 JS parser가 Invalid regular expression flags로 중단했다. quote의 문자 범위도 이중 escape였다. 실제 mjs literal에 맞춰 수정하고 50개 mjs 파일 node --check 통과.
- 수정 뒤 footer 테스트가 첫 블록 뒤 삽입인데도 섹션 마지막 자식이라고 기대해 실패했다. 실제 현재 블록 뒤 삽입 계약에 맞춰 마지막 문단을 선택한 뒤 footer/quote/epigraph를 검사한다. 제품 명령 위치는 바꾸지 않았다.
- 상태: 구문 검사와 target 브라우저 통과. M060 재발 및 M077 참조.

## E080 — 출처 HTML 테스트가 공백 보존 wrapper를 무시

- main d53d7eb의 check에서 footer/cite 의미 구조는 맞지만 텍스트가 span 없이 직결된다는 신규 assertion이 실패했다.
- footer 범위 안에서 지정된 tufte-pre-wrap span만 벗겨 cite 부모/순서·본문을 정확히 비교한다. 렌더러 동작은 바꾸지 않았다. E049 계열 검사 계약 오류 재발.
- 상태: 수정 후 전체 check 결과는 UI 검증 보고서 참조. M073.

## E081 — 선택 도구막대 추가 후 포맷 버튼 selector 중복

- text-format-browser에서 밑줄 버튼이 주 도구막대/선택 도구막대 두 곳에 있어 strict locator 오류.
- 기존 R10 테스트는 이름 있는 주 도구막대로 한정하고 새 선택 UI는 별도 실제 UI 검사로 검증한다. E074/M068의 영역 구분 원칙을 toolbar에도 적용한다.
- 상태: 수정 후 전체 browser 결과는 UI 검증 보고서 참조. M074.

- P3.1.b 재발. `pnpm test:tufte-actions`에서 375px **Bold**를 페이지 전체에서 찾으면서 주 메뉴와 플로팅 툴바 두 버튼에 일치했다. 기존 검사를 **Text Style** / **Links and Code** 그룹으로 한정하고 새 툴바에는 별도 영역 이름을 사용했다. 플로팅 툴바 밖에서 다른 메뉴를 누르면 선택을 유지한 채 팝업을 닫는다. M068.

## E082 — 우클릭 DOM 커서와 Lexical 선택 불일치

- 실제 브라우저에서 두 번째 문단에 커서를 둔 뒤 주석을 포함한 첫 문단 우클릭→h3 실행 시 첫 문단의 거부 대신 이전 두 번째 문단이 변환됐다.
- focus 뒤 DOMRange를 Lexical RangeSelection.applyDOMRange로 변환하고 discrete update에서 $setSelection한다. 주석 내부는 명령 메뉴로 가로채지 않는다.
- 상태: 해당 반례·이전 제목 유지·실제 우클릭 제목 변경·키보드/375px 검증 통과. M075.

## E083 — 브라우저 검증 서버 포트 공유

- 새 contextual 검사와 기존 browser 묶음을 동시에 5174로 실행한 시도에서 기존 서버를 재사용할 수 있어 테스트 격리가 확보되지 않았다. 해당 첫 contextual timeout을 제품 실패 증거로 사용하지 않는다.
- contextual 전용 5177로 분리하고 독립 실행하여 E082를 재현·수정했다. 기존 테스트의 포트 공유 프로세스는 병렬 실행하지 않는다.
- 상태: 검사 절차 수정. M076.

- 추가: 빌드와 browser를 동시에 실행한 검사에서도 JSON textarea가 비어 파싱이 실패했다. Vite가 참조하는 dist 갱신/HMR 영향을 배제할 수 없어 제품 데이터 유실로 단정하지 않는다. 최종 검증은 build/check/package 종료 후 browser 전체와 target을 직렬 실행한다.

## E079 — F07 검증 환경에서 GitHub DNS 해석 실패 및 checkout 부재

- 2026-10-17 실행 컨테이너에서 `git ls-remote https://github.com/yunskim/lexical-tufte-css.git HEAD`가 `Could not resolve host: github.com`으로 실패했다. `/mnt/data`에 checkout이 없고 pnpm 실행 파일도 없다. Node v22.16.0은 확인했다.
- GitHub 커넥터로 원격 파일 읽기/커밋은 가능하나, 이는 로컬 빌드·실행 검증을 대체하지 못한다. F07 테스트는 미실행이며 제품 결함으로 분류하지 않는다.
- 상태: **open / environment-blocked**. 네트워크와 checkout을 제공하는 실행 환경에서 M072 순서대로 검증한 뒤에만 닫는다. 동일한 DNS 실패를 반복 호출해 해결됐다고 추정하지 않는다.

## E076 — 복구 목록 SQL 인터페이스에 all 누락

- 2026-10-17 main5fb4d20 clean build에서 TS2339. list 구현은 all()을 호출하지만 기존 PublicationDatabase는 get/run만 선언했다.
- RecoveryDatabase를 별도 정의해 all을 요구하고 공개 타입으로 export했다. publication 소비자의 기존 계약은 유지한다.
- 상태: verified (수정 후 check253개 통과). M069 참조.

## E077 — Python editable 설치의 모듈 자동 탐색 실패

- pip install -e apps/recovery-server[test]에서 app/host/security의 여러 최상위 모듈 자동 탐색을 setuptools가 거부했다.
- build backend 및 py-modules를 명시하고 격리 venv에서 설치 성공. 테스트 당시 의존성을 test-constraints.txt로 남겼다.
- 상태: verified (editable 설치 및 pytest16개 통과). M070 참조.

## E078 — stream 소비 후 요청 본문 replay가 빈 본문 전달

- Python 계약 테스트 4건 실패. 정상 PUT도 400이며 RequestValidationError는 body missing을 보고했다. 기존 middleware는 request.stream 소비 뒤 _receive만 교체했다.
- BaseHTTPMiddleware의 소비 상태와 일치하도록 크기 검사 후 _body cache를 채워 downstream 전달을 사용한다. 수동 replay/가짜 disconnect를 제거했다.
- 상태: verified (pytest16개 및 실제 TS client→Python HTTP→SQLite 저장/조회/목록/CAS/권한/CSRF/삭제). FastAPI/Starlette 내부 cache 계약은 고정 실행 환경 범위이며 업그레이드 때 재검증한다. M071 참조.

## E075 — E065 paint 동기화 대책이 최초 폰트 검사에 누락

- 2026-10-17 전체 browser의 font-proof 최초 검사에서 fonts.ready 직후 DejaVu를 관측해 custom glyph assertion 실패. 지연 swap 검사에만 두 frame 대기가 있고 최초 로드에는 없었다.
- 최초 로드에도 같은 두 animation frame 대기를 적용했다. 고정 metrics/custom glyph/지연 swap/차단 검사가 통과했다. M058을 최초 로드에도 확장한다.
- 상태: verified (고정 Chromium134 폰트 회귀). 기본 환경 한국어 시스템 fallback 부재 E064는 유지.

## E072 — 복구본 필터 타입 술어 불일치

- 2026-10-17 main 038e551 clean checkout의 check에서 TS2677/TS18047 발생. truthy 검사를 거친 state 추론 타입보다 넓은 unknown을 filter 술어에 지정했다.
- NonNullable<typeof item>으로 원소 타입을 유지하면서 null만 제거. 수정 후 check237개(실패/skip0) 통과. M066 참조.
- 상태: verified (현재 Node24 타입 검사).

## E073 — 검증 환경의 캐시·브라우저 부재

- offline frozen install은 @floating-ui/core 메타데이터 부재로 중단. 일반 frozen install 성공. 첫 browser 실행은 Chromium 부재로 중단.
- Playwright 설치 중 첫 CDN의 손상 ZIP은 도구의 대체 다운로드로 정상 설치. 의존성/Chromium134 준비 완료와 제품 테스트 성공을 구분한다. M067 참조.
- 상태: mitigated (환경 준비 완료).

## E074 — 자동 저장 상태 추가 후 브라우저 status selector 충돌

- note-editing-browser에서 getByRole('status')가 작업/자동 저장의 두 요소와 일치해 strict mode 실패. 주석 붙여넣기 거부 문구 자체는 정상 출력됐다.
- 작업 상태에 접근 가능한 이름을 부여하고 note-editing/section 명령 테스트를 해당 이름으로 한정했다. M068 참조.
- 상태: 수정 후 전체 브라우저 재검증 결과는 2026-10-17 보고서 참조.

실제 발생한 실패를 기록한다. 재발 방지 대책은 [ERROR_PREVENTION.md](ERROR_PREVENTION.md)에 별도로 관리한다. 실패한 실행을 성공으로 덮어쓰지 않는다. 로그에 토큰·개인정보를 넣지 않는다.

상태: open / investigating / mitigated / verified / reopened. `verified`는 명시한 검증 범위에 한정하며 모든 환경에서 해결됐다는 뜻이 아니다.

## E001 — workspace 밖에서 설치 실행

- 발생: 2026-10-16, P0. Node 24.19.0 / pnpm 11.25.0.
- 증상: `ERR_PNPM_NO_PKG_MANIFEST`, 프로젝트 상위 경로에서 `pnpm install` 실행.
- 원인: 파일 생성 경로와 명령의 workdir가 달랐다.
- 처리: lexical-tufte-work를 workdir로 지정해 설치, frozen install·check 통과.
- 상태: verified. 대책: M001. 증거: docs/PROGRESS.md의 P0 검증.

## E002 — 임시 smoke 코드 문법 오류

- 발생: 2026-10-16, P0 headless smoke.
- 증상: `SyntaxError: Unexpected token ')'`.
- 원인: 즉석 heredoc 코드의 닫는 괄호 중복. 첫 실행은 모듈 import 전에 실패했다.
- 처리: 괄호와 실행 디렉터리 기준 import 경로를 수정, 한글 JSON smoke 통과. 이후 반복 검증을 `packages/lexical/test/note.test.mjs`의 실행 가능한 파일로 옮겼다.
- 상태: verified. 대책: M002. 증거: `pnpm test`의 실제 테스트 2개 통과.

## E003 — 새 export 및 CSS 타입을 소비자가 찾지 못함

- 발생: 2026-10-16, P1.1 첫 `pnpm check`.
- 증상: NoteNode 등 export가 없다는 TS2305, CSS side-effect import TS2882.
- 원인: 소비자가 이전 dist 선언을 읽었고 Vite CSS 타입이 tsconfig에 없었다.
- 처리: 예제 typecheck는 workspace 소스 paths를 사용, `vite/client` types 추가. 브라우저 테스트 명령은 build 후 실행.
- 상태: verified. 대책: M003. 증거: `pnpm check`, `pnpm test:browser` 통과.

## E004 — 브라우저 배포 파일 다운로드 실패

- 발생: 2026-10-16, P1.1 환경 준비.
- 증상: Playwright CDN의 첫 다운로드에서 ZIP central-directory 오류. 런타임 Playwright 1.62.1의 Chromium 151 설치는 실패했다.
- 원인: 수신된 다운로드가 유효한 ZIP이 아니었다. 네트워크/캐시의 구체적 원인은 확인하지 못했다.
- 처리: 별도 검증용 Playwright 1.51.1을 고정. 해당 설치기의 공식 Microsoft 대체 배포 경로에서 Chromium 134와 headless shell 설치 성공.
- 상태: mitigated. 이 환경의 검증 기준 확보이며 최신 브라우저 다운로드 문제가 해결된 것은 아니다.
- 대책: M004. 증거: pnpm-lock.yaml, docs/DEPENDENCIES.md, Chromium 회귀 테스트 결과. 최신 브라우저 검증 확대는 P6.

## E005 — 일반 Chromium 실행 제한

- 발생: 2026-10-16, P1.1 브라우저 테스트.
- 증상: 일반 Chrome binary가 process singleton socket 생성 중 `Operation not permitted`로 종료.
- 원인: 현재 실행 환경에서 해당 OS 기능을 사용할 수 없음. 상세 정책은 확인하지 못했다.
- 처리: Playwright의 기본 headless shell로 실행해 테스트 통과. 시스템 권한은 변경하지 않았다.
- 상태: mitigated. 대책: M004. 증거: tests/note-browser.mjs의 기본 launch 경로 및 통과 결과.

## E006 — 테스트 서버 연결 실패

- 발생: 2026-10-16, P1.1.
- 증상: `ERR_CONNECTION_REFUSED`, 다른 실행에서 시작한 서버 또는 readiness 확인 없이 서버를 사용.
- 원인: 해당 테스트에서 사용할 서버의 접근 가능·준비 완료를 보장하지 않았다. 네트워크 격리 여부는 확정하지 않았다.
- 처리: 테스트가 직접 Vite 서버 시작→HTTP readiness 확인→브라우저 실행→서버 종료를 소유하도록 변경.
- 상태: verified. 대책: M005. 증거: tests/note-browser.mjs 전체 시나리오 통과.

## E007 — 노트 경계 입력이 본문으로 빠짐

- 발생: 2026-10-16, P1.1 실제 Chromium 테스트.
- 증상: Alt+↓로 노트 시작점에 진입한 후 입력한 텍스트가 본문에 들어감. 이후 링크 삽입이 ‘먼저 노트 안으로 이동’ 메시지로 거부됨.
- 확인한 원인: Lexical 0.52의 inline 경계 입력/선택 정규화. canInsertTextBefore/After 변경과 CONTROLLED_TEXT_INSERTION_COMMAND만으로 해결되지 않았다.
- 처리: prototype 편집기에서 일반 insertText의 노트 경계 beforeinput을 Lexical 기본 처리 전에 직접 반영. IME/composition은 이 guard에서 제외.
- 상태: verified (P1.1 일반 insertText 범위). P1.2에서 드러난 별도 경계 문제와 수정은 E009–E011에 연결한다. Chromium 조합·paste·삭제·split/merge 회귀는 추가 통과했으며 OS별 실제 IME는 P6에 남긴다.
- 대책: M006. 증거: tests/note-browser.mjs의 진입 후 입력/노트 payload/본문 복귀 검증 통과. 후속 P1.2/P1.3.

## E008 — 접힌 검사 패널의 textarea 접근 실패

- 발생: 2026-10-16, P1.1 브라우저 테스트.
- 증상: role=문서 JSON locator가 30초 timeout.
- 원인: details가 접혀 있어 접근성 role 검색 대상에서 textarea가 숨겨짐. JSON 생성 오류는 아니었다.
- 처리: UI의 summary를 열고 값을 검사. 기본 테스트 timeout은 5초로 제한.
- 상태: verified. 대책: M007. 증거: JSON 저장→재로드→복원 비교 통과.

## 새 기록 양식

- ID / 날짜 / 작업 ID / 환경·버전:
- 재현 조건·명령 / 실제 증상 / 기대 결과:
- 확인한 원인 (미확인 사항은 따로 기재):
- 수정·우회 / 영향 범위 / 상태:
- 대책 ID / 회귀 검증 / 코드·문서·이슈 링크:
- 재발 시 이전 ID 연결·재발 횟수·기존 대책이 실패한 이유:

## E009 — 복사·붙여넣기 후 노트 구조가 재생성되지 않음

- 발생: 2026-10-16 P1.2 첫 Chromium 회귀 검사.
- 증상: 노트 전체 선택→Ctrl+C→본문 끝 Ctrl+V 이후 note 개수가 2개가 되지 않아 5초 timeout.
- 확인한 원인: NoteNode의 inherited extractWithChild=false로 노트 wrapper 없이 payload 텍스트만 복사됐다. 실제 본문에 plain text가 붙은 DOM을 확인했다.
- 처리: 노트 wrapper 추출을 보존하고 clipboard import에서 copy ID 재발급·같은 문서 내 cut 이동 ID 보존·중첩 note 붙여넣기 거부를 적용했다.
- 상태: verified (동일 namespace의 내부 rich clipboard와 plain text). 대책 M008: native clipboard 테스트에서 실제 MIME payload·붙여넣기 결과를 확인하고, 복제 ID와 내용 보존을 함께 검사한다.

## E010 — 노트 시작점의 한글 조합 입력 이탈

- 발생: 2026-10-16 P1.2 Chromium CDP composition 검사. E007의 미검증 범위를 확장한 결과다.
- 증상: `ㅎ→하→한` 조합 후 commit해도 note payload가 원문 그대로여서 `^한` 검사 실패.
- 확인한 원인: P1.1 일반 insertText guard가 composition을 제외했고, Lexical의 composition 시작 경계 heuristic이 본문 쪽으로 삽입했다.
- 처리: COMPOSITION_START_COMMAND에서 경계에 Lexical이 정리하는 임시 위치 표식을 제공한 뒤 기본 composition 처리로 넘긴다. 조합을 별도 editor로 이관하거나 직접 확정하지 않는다.
- 상태: verified (Chromium CDP 조합 시작/확정/취소/undo/redo 및 표식 제거 범위). OS별 실제 IME는 미검증. 대책 M009: 조합 시작/갱신/확정/취소를 실제 Chromium 입력 경로로 검사하고 중간 조합 상태를 문서 정본과 분리할지 검토한다. OS별 실제 IME 검증과 CDP 시뮬레이션을 구분한다.

## E011 — rich note 분할·병합 회귀 검사 실패

- 발생: 2026-10-16 P1.2 확장 Chromium 검사.
- 증상: 분할·병합·undo/redo 시나리오에서 기대 개수 1에 실제 0으로 실패. 다른 9개 시나리오는 통과.
- 확인한 원인: 노트 시작점에서 프로그램 방식 insertNodes가 링크를 본문으로 내보냈다. 이어 이미지 삽입은 노트 밖 선택으로 거부됐다. 분할·병합 자체의 유실은 아니었으며 P1.1이 일반 텍스트를 먼저 입력하는 시나리오여서 놓친 경계 변형이다.
- 처리: 경계의 phrasing 삽입을 전용 helper로 처리하고 toolbar·paste에 적용했다. split 후 merge에서 경계의 동일 속성 LinkNode를 다시 합쳐 wrapper 분할도 복원한다.
- 검증: 노트 시작점 링크/이미지 삽입, rich clipboard, 링크 내부 분할/병합과 undo/redo 통과.
- 상태: verified (prototype 지원 경로). 대책 M010: 실제 삽입 위치와 링크·이미지·노트 ID·내용을 단계별로 검사하고 명확한 assertion 위치를 기록한다.

## E012 — 이미지 발행 HTML에 편집 전용 속성 유출

- 발생: 2026-10-16 P1.3 DOM 분리 Chromium 검사.
- 증상: 발행 HTML의 img에 `contenteditable="false"`가 남아 편집 전용 속성 배제 assertion 실패.
- 확인한 원인: InlineImageNode.exportDOM이 편집용 createDOM을 그대로 재사용했다.
- 처리: 의미적 이미지 속성(src/alt) 생성만 공유하고 편집 전용 contentEditable 속성은 createDOM에서만 설정하도록 분리했다.
- 검증: tests/note-dom-browser.mjs에서 두 note 종류의 편집 속성 배제·마크업·export JSON 불변성·모바일 CSS 토글 및 전체 P1.1/P1.2 회귀 통과.
- 상태: verified (현재 주석·이미지 DOM export 범위). 대책 M011: 편집 DOM과 발행 DOM을 별도로 검사하고 발행 결과의 편집 class/data/contenteditable 유출을 회귀 테스트로 차단한다.

## E013 — table export의 DOM 반환 타입 불일치

- 발생: 2026-10-16 P1.4 타입 검사. 첫 build 결과를 회수하기 전에 두 번째 검사 묶음을 시작해 같은 타입 오류를 재확인했다.
- 증상: TS2322, exportDOM.after에서 querySelector의 Element를 반환하여 HTMLElement 계약과 불일치.
- 확인한 원인: table 선택 결과의 구체적 DOM 타입을 지정하지 않았다.
- 처리: querySelector<HTMLTableElement>로 구체화하고 타입 검사 후 후속 검증을 실행한다.
- 상태: verified (타입·빌드·후속 브라우저 검사 통과). 대책 M012: DOM export 반환 타입을 확인하고 선행 빌드가 끝나고 통과하기 전에는 의존 검증을 시작하지 않는다.


## E014 — 실패한 빌드 뒤 브라우저 검증을 실행함

- 발생: 2026-10-16 P1.4. E003/M003의 선행 build 규약을 ad-hoc 실행 묶음에 일관되게 적용하지 못했다.
- 증상: 선행 pnpm check가 실패했는데 다음 줄의 브라우저 검증이 실행되어 .editor 5초 timeout.
- 확인한 원인: shell 실행 묶음이 실패 시 중단하지 않아 새 export를 빌드하지 못한 상태로 UI를 실행했다. UI timeout만 별도 제품 오류로 해석하면 안 된다.
- 처리: 의존 검증 실행은 set -e 또는 &&로 fail-fast하고 기존 test:browser의 build 선행 조건을 유지한다.
- 상태: verified (타입·빌드·후속 브라우저 검사 통과). 대책 M012: 실행 묶음의 실패 전파와 선행 결과 회수도 점검한다.

- 2026-12-12 후속 검증. 실행기의 선행 빌드에 종료 코드 7을 주입했을 때 후속 단계의 로그가 생성되지 않았다. 성공 경로에서는 두 단계 로그가 모두 생성됐다. `pnpm review:regression E014` 통과. M012.
- 같은 날 CLI 재검증에서 E177의 빌드 단계에 종료 코드 7을 주입했다. 실행기가 7을 그대로 반환했고 증거 JSON에는 빌드 한 단계만 남았다. 단위·브라우저 단계는 실행되지 않았다. 미등록 ID와 잘못된 실행 단계는 종료 코드 2를 반환했다.

## E015 — 스크롤 검증 fixture에 줄바꿈 가능한 문자열 사용

- 발생: 2026-10-16 P1.4 Chromium 레이아웃 검사. 타입·빌드·단위 6개는 통과했다.
- 증상: 실제/기준 CSS 비교는 일치했지만 scroll wrapper의 overflows가 false여서 강제 스크롤 조건 assertion 실패.
- 확인한 조건: 길게 반복한 fixture 문자열에 하이픈이 포함되어 줄바꿈 기회가 있었다. 긴 문자열이라는 이유만으로 min-content 폭 초과를 가정했다.
- 처리: 줄바꿈 기회 없는 연속 문자열로 실제/수동 기준 fixture를 수정하고 viewport·측정값을 assertion에 포함한다.
- 상태: verified (5개 viewport에서 실제 overflow와 문서 넘침 격리 확인). 대책 M013: overflow fixture는 길이뿐 아니라 줄바꿈 가능성과 scrollWidth/clientWidth를 확인하고, 기준 HTML 일치와 제품 요구 조건을 별도로 검사한다.

## W001 — 편집기 prototype 번들 크기 경고

- 발생: 2026-10-16 P1.4. Vite가 minified chunk 500kB 기준 경고를 출력했다. 빌드는 성공했다.
- 관측: 편집기 JS 약 511.80kB, gzip 160.49kB. TablePlugin을 포함한 개발 예제의 값이다.
- 상태: open (경고). 기준을 올려 숨기지 않는다. P3/P6에서 lazy loading/분할 및 성능 예산을 검토한다. 독자용 페이지에 편집기 번들을 넣지 않는 기존 경계를 유지한다.
- 대책 M014: 작성/독자 번들 경계와 실제 번들 크기를 P3/P6에서 확인하고 변경 전후 측정 결과를 기록한다.
- P6. 블로그 관리자 앱은 668.95 kB 한 청크에서 로그인 221.44 kB와 글을 열 때 읽는 편집 452.26 kB로 분리했다. 브라우저에서 실제 요청 시점을 검사했다. 기존 편집기 prototype의 크기 경고는 유지한다.

## E016 — JSON fixture와 undefined 속성 있는 JS 객체를 직접 비교

- 발생: 2026-10-16 P1.5 headless 비교 실험.
- 증상: JSON roundtrip 비교에서 textFormat/colWidths 등의 `undefined` 속성이 actual에만 존재해 deepStrictEqual 실패.
- 확인한 원인: Lexical toJSON()의 JS 객체와 파일에서 읽은 JSON을 동일한 계층으로 비교했다. JSON.stringify는 undefined 속성을 생략하므로 저장 데이터 유실과 다르다.
- 처리: 저장/재읽기 계약은 JSON.parse(JSON.stringify(...))로 정규화한 JSON 값을 비교한다. 별도의 export 전후 메모리 상태 불변성 비교는 그대로 유지한다.
- 상태: verified. 대책 M015: JS 내부 객체·JSON 저장 값·발행 HTML의 비교 경계를 테스트마다 명시한다.

## E017 — 서버 DOM adapter에서 전역 HTMLElement 참조 실패

- 발생: 2026-10-16 P1.5 withDOM + headless HTML export 실험.
- 증상: NoteNode.after에서 `ReferenceError: HTMLElement is not defined`.
- 확인한 원인: custom export가 전역 constructor 기반 instanceof를 사용했지만 withDOM은 document/window 등을 제공하고 HTMLElement 전역은 설치하지 않는다. 브라우저 한 realm 검사로는 놓친 차이다.
- 처리: NoteNode/LayoutNodes의 검사에 Lexical isHTMLElement를 사용하여 전역 DOM constructor 의존을 제거한다.
- 상태: verified (전역 constructor 의존 제거; 전체 DOM export 제한은 E018로 분리). 대책 M016: Node 무DOM·withDOM·실제 브라우저 경로를 모두 회귀 검증하고 DOM node 판별에 전역 constructor를 가정하지 않는다.

## E018 — 고정 Happy DOM의 자기 자신 replaceWith에서 표 제거

- 발생: 2026-10-16 P1.5 withDOM export, TableLayout의 자식 table 누락.
- 확인: 독립 재현 `parent.append(table); table.replaceWith(table)` 후 parent가 비었다. Lexical HTML export는 after가 같은 element를 반환해도 replaceWith를 호출한다. 단순 :scope 문제라는 추정은 폐기했다.
- 처리: upstream/전역 prototype을 임시 패치하지 않는다. 고정 adapter의 실패와 finally 전역 복원을 회귀 테스트하고, 발행은 DOM 의존 없는 순수 renderer를 선택했다. DOM export 성공으로 보고하지 않는다.
- 상태: mitigated. adapter 경로는 미지원; P2.4에서 버전 갱신/명시적 adapter 도입 시 재검증. 대책 M017.

## E019 — package export 경로를 파일 경로처럼 import

- 발생: E018 최소 재현에서 node_modules 아래 `/dom` 파일 경로 import가 ERR_MODULE_NOT_FOUND.
- 처리: package cwd에서 공개 specifier `@lexical/headless/dom`으로 실행해 재현 성공.
- 상태: verified. M018: package exports는 공개 specifier로 해석하며 즉석 검증은 해당 package cwd에서 수행한다.

## E020 — JSON import 테스트에서 fixture 함수 호출 누락

- 발생: P1.5 추가 테스트가 객체 대신 fixture 함수 자체를 stringify해 정상 입력 assertion 실패.
- 처리: `const doc=fixture()`를 명시하고 정상 입력/미래 버전 입력을 같은 문서로 검사한다.
- 상태: verified (단위 15개와 전체 브라우저 회귀 통과). M019: fixture 생성 함수의 결과를 지역 변수에 고정하고 검증 대상을 명시한다.

## E021 — 대형 Git 변경 목록 출력 잘림을 JSON으로 파싱

- 발생: P1.5 GitHub 업로드 준비. 파일 내용을 모은 실행 결과가 출력 한도로 잘렸고 JSON.parse가 실패했다. 원본 파일은 변경되지 않았다.
- 처리: 충분한 출력 한도로 다시 읽고 head/tail·완전한 JSON 파싱을 확인한 뒤 tree 항목으로 사용한다. 중단된 결과를 업로드하지 않는다.
- 상태: verified (20개 파일의 완전한 JSON 파싱 확인). M020: 대형 도구 결과는 출력 예산/완결성을 확인하고 파싱 성공 이후에만 의존 mutation을 실행한다.

## E022 — 로컬 hard reset 자동 승인 거부

- 발생: P1 업로드 후 origin 동기화 명령의 reset --hard가 로컬 미커밋 작업 유실 가능성으로 자동 승인 검토에서 거부됐다. 명령은 실행되지 않았다.
- 처리: 기존 디렉터리를 보존하고 fetch 후 별도 worktree(work-p2)를 생성해 검증된 P1 커밋에서 재개했다.
- 상태: mitigated. M021: 동기화 시 미커밋 작업을 버리는 명령을 기본으로 쓰지 않고 독립 worktree/commit 등 보존 가능한 방법을 사용한다.

## E023 — 재귀 generic intersection type의 순환 alias 오류

- 발생: P2.1 document 최초 build, TS2456 JsonNode circularly references itself.
- 원인: generic Element alias가 intersection과 JsonNode children을 통해 순환했다.
- 처리: children을 interface ElementBase로 분리해 재귀 구조의 명시적 경계를 둔다. 선행 build 실패로 render typecheck는 실행되지 않았다.
- 상태: verified (공유 build·소비자 typecheck·단위 26개 통과). M022: 재귀 노드 계약은 interface 경계를 사용하고 소비자 타입 검사까지 통과 후 완료 처리한다.

## E024 — beforeinput 취소 시점과 Lexical update 경계

- 발견: 2026-10-16 R04 공통 noteEdgeTyping 추출 코드 검토. 비동기/지연 update 콜백 내부에서 native beforeinput의 preventDefault를 호출하면 브라우저 기본 입력 취소가 이미 늦을 수 있다.
- 처리: discrete Lexical update에서 처리 여부를 동기적으로 수집하고 이벤트 핸들러에서 preventDefault/stopImmediatePropagation을 수행하도록 변경했다.
- 상태: 코드 수정, 브라우저 검증 대기. 실제 IME·브라우저별 cancelable 이벤트와 Lexical update 동기성은 확인하지 않았다. M023 참조.

## E025 — R04 실행 검증 환경 차단

- 발생: 2026-10-16 R04 테스트 실행 준비. Node.js v22.16.0은 사용 가능하나 pnpm 실행 파일이 없고, git ls-remote에서 github.com DNS 조회 실패.
- 영향: 의존성 설치 및 pnpm check/test:browser를 실행할 수 없었다. 기존 커밋의 테스트 성공을 주장하지 않는다.
- 처리: 테스트 코드 보강만 GitHub에 반영하고 실행 검증은 보류한다. CI를 새로 추가하지 않는다.
- 상태: 환경 차단, 미해결. M024 참조.

## E026 — R06 충돌 회귀 테스트의 잘못된 반례

- 발견: 2026-10-16 P2.2 안정화 재점검. 기존 테스트의 prefix=a-b/noteId=c와 prefix=a/noteId=b-c는 예전 `prefix-note-noteId` 규칙에서도 충돌하지 않았다. 따라서 이전 구현의 결함을 실제로 잡는 회귀 테스트가 아니었다.
- 처리: prefix=a-note-b/noteId=c 및 prefix=a/noteId=b-note-c로 교체. 이전 방식에서는 둘 다 `a-note-b-note-c`이며, 길이 접두어를 붙인 새 방식에서는 서로 다른 ID가 된다.
- 상태: 테스트 코드 수정, 실제 실행 미검증(E025). M025 참조.

## E027 — Corepack pnpm 부트스트랩 네트워크 실패

- 발견: 2026-10-16 R14 재점검. `corepack pnpm --version` 명령이 registry.npmjs.org DNS EAI_AGAIN으로 실패. Node v22.16.0은 정상.
- 처리: 테스트 통과로 기록하지 않고 환경 차단을 유지한다. M024에 따라 네트워크 정상 환경에서 재시도한다.
- 상태: 환경 차단, 미해결.

## E028 — 그림 왕복 fixture의 자산 참조 누락

- 발견: 2026-10-16 R02 정적 코드 점검. 그림 테스트가 assetId=chart-1을 포함하지만 document.assets에 해당 자산을 추가하지 않아 MISSING_ASSET 진단이 발생하는 입력이었다.
- 처리: 테스트 문서의 assets에 chart-1 URL, MIME, 크기를 명시해 검증 조건을 충족시켰다.
- 상태: 코드 수정, 실행 검증 대기(E025/E027). M026 참조.

## E029 — 골든 버전 확인의 package exports 가정

- 발견: 2026-10-16 R02 검토. `require('lexical/package.json')`는 패키지의 exports 설정에 따라 ERR_PACKAGE_PATH_NOT_EXPORTED를 낼 수 있어 버전 확인 방법으로 불안정하다.
- 처리: 공개 엔트리 `require.resolve('lexical')`의 실제 설치 위치에서 상위 package.json을 탐색하고 name=lexical인 manifest의 version을 검사하도록 수정.
- 상태: 코드 수정, 의존성 설치 후 실제 검증 대기(E025/E027). M027 참조.

## E030 — 가져오기 성공 결과의 호출자 객체 alias

- 발견: 2026-10-16 R11 코드 점검. `loadDocumentIntoEditor()`가 검증 성공 후 `input as TufteDocument`를 그대로 반환하여 호출자 수정이 성공 결과를 바꾸는 alias가 있었다.
- 처리: editor 상태 적용 전 구조화 복제본을 만들고 성공 결과로 반환. 호출자 title 및 lexicalState 변경 후 결과 불변성을 검사하는 회귀 테스트 추가.
- 상태: 코드/테스트 반영, 실행 검증 대기(E025/E027). M028 참조.

## E031 — 내보내기 성공 결과의 편집기 상태 alias

- 발견: 2026-10-16 R11 점검. `editorJSONToDocument()`가 validateDocument 결과를 그대로 반환하므로 lexicalState가 호출자/편집기 소유의 mutable state를 참조할 수 있었다.
- 처리: 성공 시 문서 전체를 structuredClone하여 반환. editor state와 base metadata를 사후 변경하는 회귀 추가.
- 상태: 코드·테스트 반영, 실행 검증 대기(E025/E027). M028 확대 적용.

## E032 — R03 테스트 fixture의 빈 섹션 생성

- 발견: 2026-10-16 테스트 자체 검토. 배열 순서 검사를 무조건 수행하도록 변경하면서 synthetic section의 children을 비웠으나 schema는 빈 tufte-section을 거부한다.
- 수정: 유효한 원본 section을 복제하고 기존 자식 하나를 추가해 유효하고 서로 다른 두 섹션을 구성한다.
- 검증: 코드 검토 완료, 실행 테스트 미확인.

## E033 — R03 synthetic section의 중복 note ID 위험

- 발견: 2026-10-16 테스트 fixture 재점검. 원본 section의 자식을 복제하면 기존 sidenote/marginnote의 noteId까지 중복될 수 있어 schema가 거부한다.
- 처리: 두 번째 section은 주석을 포함하지 않는 고유 text paragraph로 구성하여 순서 차이만 검증.
- 상태: 코드 수정, 실행 검증 대기.

## E034 — 외부 전체 검증에서 발견된 세 가지 테스트 실패 (2026-10-16)

- `packages/render/test/render.test.mjs`의 테이블 정규식 이스케이프 오류로 테스트 파일 구문 분석 실패.
- `packages/lexical/test/note.test.mjs`의 이미지 오류 메시지 기대값이 검증 함수 통합 이후 변경된 메시지와 불일치.
- `packages/lexical/test/document-bridge.test.mjs`의 R11 alias 테스트는 빈 assets fixture를 사용하면서 비어 있지 않음을 단언.
- 조치: 각각 정규식 수정, 메시지 허용 범위 수정, 실제 asset fixture 추가. 외부 보고에서 임시 수정 후 render 17/17, document 20/20, lexical 2건 실패를 확인했다고 전달받음. 저장소 수정 후 재실행은 아직 확인되지 않음.

## E035 — migration adapter의 불필요한 타입 강제 변환

- 발견: 2026-10-16 R03 정적 점검. v2→v1 편집기 어댑터가 `Record<string,unknown>`에서 `TufteDocument`로 이중 캐스팅한 뒤 schemaVersion을 덮어쓰고 있었다.
- 영향: v2 계약 변경 시 projection 누락 또는 잔존 필드가 컴파일러에 드러나지 않을 위험.
- 처리: v1 필드를 명시적으로 구성하는 타입 검사 가능한 projection으로 교체하고 hostile v2 envelope 회귀 테스트 추가.
- 상태: 코드/테스트 반영, 실제 타입 검사·테스트 미실행. M032 참조.

## E036 — 저장 문서 버전 판별 전 접근자 실행 위험

- 발견: 2026-10-16 R03 정적 점검. `inspectStoredDocument`가 `isRecord`만 확인한 뒤 `input.schemaVersion`을 읽어, plain prototype을 가진 getter 객체가 검사 중 코드를 실행할 수 있었다.
- 처리: 버전 필드 접근 전에 자체 속성 descriptor와 symbol을 검사해 접근자 포함 객체를 거부한다. getter 미실행 및 실패 진단 경로 회귀 테스트 추가.
- 상태: 코드·테스트 반영, 실행 검증 대기. M033 참조.
- 2026-12-13 재발. 버전 판별의 최상위 getter 차단은 동작했으나, 배열 인덱스 getter를 감지한 마이그레이션 경로가 원본을 validator에 넘겨 getter를 실행했다. 독립 형식 검사도 같은 깊은 입력에서 getter를 호출했다. 수정 전 두 검사는 `entry must not run`으로 실패했다. 재귀 descriptor 검사와 즉시 진단을 공유한 뒤 양쪽의 getter 호출 횟수 0과 위치 진단을 확인했다. E196/M033/M177 참조.

- 2026-12-13 P2.5.b 재발. 마이그레이션과 저장 형식 검사는 보호됐으나 직접 validateDocument를 호출하면 배열 인덱스 getter가 실행되어 `array accessor must not run`으로 예외를 던졌다. 공통 descriptor 검사를 일반 검증에도 적용하고, JSON에 위치를 유지할 수 없는 희소 배열과 추가 배열 속성도 경로 진단으로 거부했다. `packages/document/test/document.test.mjs`에서 호출 횟수 0·정확한 경로·입력 경계를 검증했다. M033.

## E037 — SQLite adapter에 문자 그대로 삽입된 `\\n`으로 TypeScript 구문 손상

- 발견: 2026-10-16 후속 코드 점검. `sqliteRevisionStore.ts`를 문자열 치환으로 수정하는 과정에서 실제 줄바꿈 대신 역슬래시+n이 소스에 남았다.
- 영향: TypeScript 파서가 해당 파일을 읽지 못해 빌드 차단.
- 조치: literal `\\n`을 실제 줄바꿈으로 교체. 실행 검증 대기. M034 참조.

## E038 — SQLite adapter 파일 전체의 중복 코드 오염

- 발견: 2026-10-16 저장소 원문 재조회. `sqliteRevisionStore.ts`에서 이전 문자열 치환이 메서드 일부를 여러 위치에 중복 삽입하여 TypeScript 파일이 손상됨. E037의 단순 escape 수정으로 해결되지 않았음.
- 조치: 파일을 완전한 단일 구현으로 재작성하고 원격 저장소에 반영. 테스트/타입검사 실행 미확인.
- 예방: M035 참조.

## E039 — 신규 Lexical 노드와 문서 스키마의 정적 계약 불일치

- 발견: 2026-10-16, F17/F18/F19 구현 이후 소스 대조.
- 증상(정적 검토): EmbedNode.aspectRatio는 문자열인데 validator는 유한 숫자 0.1..10을 요구함; 코드 언어 정규식에 점 허용 여부 불일치; ImageQuilt 생성 시 필수 원본 크기를 생략 가능.
- 원인: 신규 노드 구현 시 `packages/document/src/validate.ts`의 실제 제약을 동시에 대조하지 않음.
- 처리: 비율 숫자화, 언어 허용 문자 일치, ImageQuilt 필수 크기 검증, 관련 테스트 fixture 수정.
- 상태: mitigated (소스 수정 확인, 빌드/실행 테스트 미실행). 대책 M036. CI 없음.

## E040 — Embed 제목 길이와 ImageQuilt TypeScript 직렬화 계약 불일치

- 발견: 2026-10-16, F17/F18/F19 정적 계약 재점검.
- 증상: EmbedNode는 제목 최대 500자를 요구하지만 문서 validator는 1000자까지 허용. ImageQuilt는 필수 width/height를 런타임에 검증하지만 직렬화 TypeScript 타입은 선택 속성으로 선언.
- 처리: 제목 길이 1000자로 통일하고 직렬화 타입의 width/height를 필수화. 유효·무효 직렬화 계약 회귀 테스트 추가.
- 상태: mitigated (코드 수정; 실제 실행 검증 미완료). M036 재적용.

## E041 — ImageQuilt 직렬화 필수 속성 및 Embed HTML 내보내기 정책 불일치

- 발견: 2026-10-16, 문서 모델 → 편집기 → 발행 렌더러 정적 계약 재검토.
- 증상: SerializedImageQuilt.width/height는 필수인데 exportJSON()은 선택적으로만 출력하여 TypeScript 정적 타입과 모순. EmbedNode.exportDOM()은 발행 renderer와 달리 sandbox 및 크기 속성을 출력하지 않음.
- 조치: ImageQuilt 필수 필드 무조건 출력, Embed DOM export의 sandbox/referrer/iframe 크기 및 wrapper class 정렬.
- 검증 상태: GitHub 코드 변경 완료, 빌드·실행 테스트 미실행. M036의 node/serializer/render 계약 점검 적용.

## E042 — 최신 main 전체 검증에서 저장 형식 판별 함수 구문 손상

- 발생: 2026-10-16 통합 재검증, d78f455 기준 pnpm check.
- 증상: inspectStoredDocument.ts의 미종결 문자열·중복 함수 본문으로 TS1002/TS1005/TS1128. 선행 빌드 실패로 단위/브라우저 검사는 실행하지 않았다.
- 처리: descriptor 검사와 v1/v2 분기 계약에 맞춰 파일을 단일 구현으로 재구성했다. 접근자를 읽기 전에 거부하는 동작을 보존한다.
- 상태: verified (통합 check/브라우저 전체 통과). M037: 정적 원격 반영과 실제 파싱·타입·테스트 성공을 구분하고 전체 로컬 검증을 완료 증거로 남긴다.

### 오류 ID 중복 정리 (통합 재검증)

이전 기록에 E026/E027/E028 및 M026이 중복 사용됐다. 기존 최초 ID는 유지하고 후반의 신규 노드 계약 기록을 E039/E040/E041, M036으로 재배정했다. 과거 PROGRESS의 해당 제목별 참조는 이 대응표로 읽는다. 기록은 삭제하지 않았다.

## E043 — v2 unknown-field 입력의 진단 기대값 불일치

- 발생: E042 복구 후 전체 check의 document 테스트 47개 중 1개 실패.
- 원인: editorFormat.extra 입력은 UNKNOWN_FIELD가 올바른 계약인데 모든 부정 입력을 UNSUPPORTED_*로 묶어 단언했다.
- 처리: 각 입력과 정확한 오류 코드를 짝지어 버전/engine/unknown field 거부를 구분한다. validator를 약화시키지 않는다.
- 상태: verified (document47/47 통과). M038: 부정 테스트는 실패 여부뿐 아니라 잘못된 입력의 종류와 안정적인 진단 코드를 함께 확인한다.

## E044 — 저장 golden과 메모리 toJSON 객체 직접 비교 재발

- 발생: 전체 check의 Lexical 테스트에서 v2 golden 왕복 assertion 실패. JSON 파일에 없는 undefined optional 속성이 메모리 toJSON 객체에 존재했다(E016 동일 계열).
- 처리: 저장 계약 assertion은 JSON으로 직렬화·재읽기한 값끼리 비교한다. 구조 변형/미지원 속성의 fail-closed 검사와 객체 소유권 회귀는 유지한다.
- 추가 발견: 설치된 Lexical에서 생성한 golden 파일이 없어 1개 테스트가 skip됐다. 명시적 생성 모드로 만들고 내용을 검토한 뒤 커밋하며, 전체 확인은 REQUIRE_LEXICAL_GOLDEN=1로 실행한다.
- 상태: verified (Lexical67/67, golden 필수·skip0). M015/M039.

## E045 — 통합 브라우저 검증의 고정 실행 파일 부재

- 발생: 전체 check 통과 후 test:browser 시작. Playwright 1.51.1의 chromium_headless_shell-1161 실행 파일이 현재 환경에 없어 launch 실패.
- 처리: 고정 버전 공식 Playwright 설치기로 headless shell을 설치한 뒤 재실행한다. 이 실패를 제품 동작 실패나 브라우저 통과로 해석하지 않는다.
- 상태: verified (고정 shell 설치 및 브라우저6개 파일 통과; 이 환경에 한정). M004/M024 적용.

## E046 — 충돌 방지 note namespace 변경 뒤 브라우저 selector 미갱신

- 발생: 기존 브라우저 회귀 5개 중 server-browser의 오래된 ID selector timeout. 앞선 노트/IME/DOM/레이아웃과 5개 폭 서버 비교는 통과했다.
- 원인: R06에서 `tufte-{prefix.length}-{prefix}-{noteId}`로 출력 계약을 바꾸었지만 테스트는 예전 ID를 고정했다. 새 CSS를 포함하지 않은 상태도 발견했다.
- 처리: article/note의 의미 selector로 input을 찾고, 길이 접두사와 두 article ID 비동등성을 명시적으로 검사한다. 발행 CSS를 실제 호스트처럼 포함한다.
- 상태: verified (서버5폭/여러 article 토글 통과). M040: 출력 계약 변경 시 브라우저 소비자·CSS·기능 회귀를 함께 갱신하고 테스트 성공을 확인한다.

## E047 — 신규 브라우저 harness 동적 import 도중 Vite 재탐색 reload

- 발생: 신규 publication-browser가 첫 테스트 모듈을 import하는 동안 Execution context was destroyed.
- 원인: 기존 UI에 없는 의존성을 동적으로 처음 발견하면서 Vite가 dependency 최적화 후 페이지를 reload했다. 제품 입력 오류와 구분한다.
- 처리: 테스트 전용 Vite config에 UI와 harness를 optimizeDeps entry로 지정하여 mount 전 의존성을 탐색한다. 실패를 timeout 증가나 무한 재시도로 숨기지 않는다.
- 상태: verified (test entry 사전 탐색 후 전체 브라우저 통과). M041.

## E048 — iframe 반응형 비율이 실제 브라우저에서 보존되지 않음

- 발생: 신규 publication 브라우저 검사, 1440px에서 16:9/4:3 iframe 모두 폭1260/높이150(비율8.4). unit의 HTML width/height 속성 검사는 통과했었다.
- 원인: iframe은 CSS height:auto와 aspect-ratio:auto만으로 HTML 속성 비율을 반응형으로 계산하지 않는다. max-width:100%도 Tufte의 body/fullwidth 폭을 덮어썼다.
- 처리: 안전한 수치로 만든 aria-hidden SVG spacer가 비율을 제공하고 iframe은 wrapper를 채운다. 외부 CSS만 사용하며 body55%/fullwidth90%/모바일90% 경계를 적용한다. Lexical export도 같은 구조로 맞춘다.
- 테스트 fixture 보완: ImageQuilt는 실제 자체 SVG(120×48)를 정상 로드하고 자연 크기를 확인한다. 실패 이미지를 정상 비율의 증거로 삼지 않는다.
- 상태: verified (실제 CSP/5개 비율×5폭 통과). M042: iframe 속성뿐 아니라 실제 geometry와 정상 이미지 로드를 여러 폭에서 확인한다.

## E049 — 코드 노드 exportDOM의 pre>code 의미 구조 누락

- 발견: 신규 브라우저 검증 경로 정적 대조. 기본 ElementNode export에 맡겨 pre만 생성하고 code wrapper가 없었다.
- 처리: 편집용 createDOM과 별도 exportDOM에서 pre>code 및 정확한 text/tab/newline을 내보낸다. 순수 렌더러의 code direction/alignment 속성도 유지한다.
- 상태: verified (코드 DOM/정확한 공백·방향·정렬 검사 통과). M042에 의미 구조와 원문 공백 비교 포함.

## 2026-10-16 통합 완료 전 오류 전수 점검

E001–E049/M001–M042를 검토했다. E024의 경계 입력은 실제 Chromium 회귀, E026의 충돌 반례는 render 검사, E028–E041의 fixture·소유권·migration·SQLite·신규 노드 계약은 현재 check로 확인했다. 과거 ‘실행 대기’ 서술은 그 당시 이력이며 현재 판정은 통합 보고서를 따른다. E025/E027의 이전 환경은 변경하지 않았고 현재 별도 검증 환경에서 설치·실행에 성공했다. E018 DOM adapter 제한, E004/E005의 다른 환경/브라우저 범위, W001 경고 및 OS 실제 IME 미검증은 유지한다. 기능 확장/복구 UX/폰트/접근성 미구현을 오류 해결로 대신 표시하지 않는다.

## E050 — 공식 code-highlight import가 명시적 null을 생략해 strict 왕복 실패

- 발견: R02 추가 경계 점검. 유효 문서의 highlightType:null을 공식 Lexical에 넣으면 setter가 undefined로 바꿔 export에서 필드가 사라지고 LEXICAL_IMPORT_LOSSY가 반환됐다.
- 원인: null은 저장된 값이며 undefined optional 속성과 달리 JSON에서도 유지되어야 한다. non-null token만 있는 golden은 이 차이를 검출하지 못했다.
- 처리: 공식 편집 동작을 재사용하는 TufteCodeHighlightNode가 null을 보존하도록 setter/import를 구현하고 registry에 단일 클래스로 등록한다. null token을 전체 golden/실제 브라우저 재열기 검사에 추가한다.
- 상태: verified (null 포함 golden 및 React 재열기, 전체178개/브라우저7개 통과). M043: 타입 목록뿐 아니라 nullable 값·기본값·부재의 의미 차이를 실제 런타임 왕복으로 검사한다.

## E051 — public code package가 직렬화 타입을 재노출하지 않음

- 발생: R02 nullable token adapter 첫 build, @lexical/code에서 SerializedCodeHighlightNode를 import해 TS2724.
- 원인: 설치 소스에 존재하는 타입을 facade package가 public export한다고 가정했다.
- 처리: 공개 Lexical SerializedTextNode와 스키마의 명시적 highlightType 계약으로 타입을 정의한다. 추가 내부 경로나 node_modules 패치는 쓰지 않는다.
- 상태: verified (타입/빌드 및 전체 회귀 통과). M044: runtime 클래스 export와 type re-export를 구분하고 실제 소비자 typecheck/build로 확인한다. 선행 build 실패로 후속 테스트는 실행하지 않았다.

## E052 — 같은 wire type을 가진 클래스에 공식 replacement 적용 실패

- 발생: R02 nullable token 수정 후 generator에서 Type code-highlight ... does not match registered node CodeHighlightNode.
- 원인: 공식 replacement descriptor가 동일 type의 registry entry를 원본 클래스로 덮어쓴다. 서로 다른 type을 쓰는 replacement 예제를 동일 wire type에 적용한 것이 잘못이었다.
- 처리: registry에는 null 보존 클래스 하나만 등록하고 $createTufteCodeHighlightNode를 명시적 factory로 제공한다. 공식 CodeHighlightNode/factory와 같은 registry에서 혼용하지 않는다. native syntax highlighting plugin 연동은 지원했다고 주장하지 않는다.
- 상태: verified (단일 클래스 registry로 전체 회귀 통과). M045: wire type별 등록 클래스는 하나로 유지하며 공식 plugin과의 호환성을 별도 검증한다.

## E053 — 문서 로드 뒤 clear만 수행하면 첫 수정의 undo 기준이 사라짐

- 발견: R03.d 실제 registerHistory 회귀에서 B 로드 → B1 수정 → undo 결과가 B1로 남았다.
- 원인: CLEAR_HISTORY_COMMAND가 current도 null로 만든다. stack 길이만 확인했던 기존 테스트는 첫 편집의 기준 소실을 검출하지 못했다.
- 처리: 상태 설치 후 clear하고 HISTORY_MERGE_TAG로 새 문서를 기준으로 재설치한다. clear와 set을 하나의 editor.update에 넣는 시도도 실제 테스트에서 undoStack 1이 남아 채택하지 않았다. 공개 API를 쓰는 명시적 순서로 고정했다.
- 검증: 두 loader의 실제 history 흐름과 React UI 회귀. verified: 전체180개·브라우저7개 통과. M046 참조.

## E054 — 통합 계약 변경 후 성공 경로 테스트 double 누락

- 발견: R03.d 검사에서 fake editor의 dispatchCommand 누락으로 성공 기대 테스트가 실패했다. 초기 일괄 update 구현 때는 update도 누락됐다.
- 원인: parse/set만 가진 최소 fake가 새 history 통합 경계를 모사하지 못했다.
- 처리: 성공 경로 double에 dispatchCommand를 추가하고 기준 재설치 횟수를 반영한다. 실제 registerHistory/React 흐름으로 제품 동작을 별도 검증한다. production에 fake 호환 분기를 추가하지 않는다.
- 상태: verified (전체180개·브라우저7개 통과). M047 참조.

## E055 — R05 비파괴 검사에서 저장 JSON과 메모리 객체 비교 재발

- 발견: R05 전체 검사에서 33종 문서의 undefined optional 필드 때문에 deepStrictEqual 실패. E016/E044와 같은 비교 경계 실수다.
- 원인: 검사 전후 메모리 불변성 검증과 저장 JSON 동등성을 하나의 assertion으로 혼합했다. 기존 대책을 새 테스트 작성에 일관되게 적용하지 못했다.
- 처리: 검사 전 메모리 snapshot과 검사 후 snapshot을 직접 비교하고, 별도 JSON 직렬화 값으로 저장 fixture와 비교한다. null은 그대로 보존한다.
- 상태: verified (전체187개·브라우저7개). M048 참조.

## E056 — R05 브라우저 fixture의 섹션 위치 가정

- 발견: 첫 섹션에 figure가 있다고 가정한 테스트 입력 변경기가 undefined.children으로 실패했다. 실제 golden은 그림/표가 두 번째 섹션에 있다.
- 처리: 전체 트리에서 type으로 fixture 대상을 찾는다. 제품 오류와 테스트 준비 오류를 구분한다.
- 상태: verified (React 3종 구조 복구와 전체187개·브라우저7개). M049 참조.

## E057 — R10 링크 전체 텍스트 교체와 내부 수정의 기대값 혼동

- 발견: 포맷 토글은 링크 URL을 보존했으나 링크 전체 텍스트 선택 후 입력으로 교체하면 Lexical이 링크 컨테이너를 제거해 URL 유지 assertion이 실패했다.
- 처리: 포맷 토글 후 URL 보존을 별도 확인하고, 내부 caret 입력의 포맷·링크 유지 회귀를 추가한다. 전체 링크를 지우고 새 텍스트를 넣는 기본 동작을 내부 텍스트 수정과 혼동하지 않는다. 링크 전체 교체 UX 정책은 P2 편집 기능에서 별도 다룬다.
- 상태: verified (포맷/내부 수정의 URL 보존과 전체189개·브라우저8개). M050 참조. 링크 전체 교체 동작 자체를 수정했다고 주장하지 않는다.

## E058 — 주석 전체 payload에 붙여넣을 때 주석 컨테이너 유실

- 발견: R10 clipboard 실제 입력에서 여백 주석의 전체 텍스트를 선택해 붙여넣으면 note가 제거되어 noteId를 찾을 수 없었다.
- 원인: 기본 RangeSelection.insertNodes가 선택한 inline container까지 교체한다. 기존 helper는 collapsed edge만 처리했다.
- 처리: 같은 주석의 처음부터 끝까지 선택한 payload 교체는 NoteNode를 유지한 채 자식만 바꾼다. forward/backward 단위 회귀와 실제 clipboard로 noteId/kind/format 보존을 검사한다.
- 상태: verified (실제 clipboard 및 양방향 회귀, 전체189개·브라우저8개). M051 참조.

## E059 — 주석 교체 수정에서 일시적 빈 컨테이너와 선택 유실

- 발견: E058 첫 수정의 note.clear() 후 append가 실제 단위 테스트에서 selection lost를 발생시켰다.
- 원인: NoteNode.canBeEmpty=false이므로 자식을 먼저 모두 지우면 컨테이너가 제거된다. 최종 상태만 생각하고 중간 상태의 Lexical 불변식을 놓쳤다.
- 처리: 새 payload를 먼저 append한 후 이전 자식을 제거하고 새 끝으로 선택을 이동한다. 빈 중간 상태를 만들지 않는다.
- 상태: verified (양방향 선택과 clipboard 및 전체 회귀). M052 참조.

## E060 — R11 CAS의 시간 불변식 추가 후 SQL bind 계약 테스트 미갱신

- 발견: 실제 SQLite 검사는 통과했지만 기존 conditional UPDATE 단위 검사에서 bind 배열 기대값이 새 createdAt/updatedAt 조건을 포함하지 않아 실패했다.
- 처리: 조건과 bind 순서를 함께 갱신하고 실제 SQLite의 createdAt 변경·updatedAt 역행 거부 회귀로 의미를 확인한다. SQL 비교 조건을 제거해 옛 테스트에 맞추지 않는다.
- 상태: verified (실제 SQLite/메모리 시간 불변식 및 전체201개·브라우저8개). M053 참조.

## E061 — 폰트 실제 로드 검사에서 Chromium family 표시 문자열 가정

- 발견: R13 CDP 결과가 실제 custom font를 보고했지만 familyName 뒤에 '(Fontations)'를 붙여 문자열 동일성 assertion이 실패했다.
- 처리: 생성된 font의 고정 PostScript name을 manifest에 기록하고 CDP isCustomFont/postScriptName/glyphCount를 함께 확인한다. 플랫폼 표시용 family 문자열의 장식을 데이터 유실로 오인하지 않는다.
- 상태: verified (custom PostScript/glyph 및 원본 비교, 전체 회귀). M054 참조.

## E062 — hmtx advance 합을 브라우저 폭과 동일하다고 가정

- 발견: R13에서 hmtx 합×font-size 기대값 834.624px와 실제 Fontations 폭 828px가 달라 assertion 실패. subset의 hmtx 자체는 원본과 일치했다.
- 확인: 동일 CSS·브라우저에서 고정 Adobe 원본 OTF와 WOFF2를 직접 비교했으며 8개 샘플의 실제 폭/높이가 일치했다. 따라서 이 실패는 subset 데이터 유실의 증거가 아니다. shaping/렌더 backend 세부 원인은 단정하지 않는다.
- 처리: 테이블 메트릭 보존과 실제 브라우저 원본 비교를 분리한다. 원본 직접 비교로 metric fixture를 명시적으로 생성하고 일반 회귀에서는 필수 fixture를 사용한다.
- 상태: verified (8개 샘플+6개 의미 위치 원본 비교 및 필수 metric fixture 회귀). M055 참조.

## E063 — 혼합 문자 폰트 비교의 원본/서브셋 fallback 정책 불일치

- 발견: R13 노트·캡션·표의 원본 비교에서 폭 차이 발생. 원본 @font-face가 ASCII 공백까지 덮고, subset 쪽은 비라틴 범위만 적용해 서로 다른 Latin/fallback을 비교했다.
- 처리: 원본 비교에도 동일한 unicode-range 및 serif/sans fallback을 적용했다. 같은 브라우저·내용·CSS 정책에서 8개 문자 샘플과 6개 의미 위치의 폭/높이가 일치함을 확인했다.
- 상태: verified (원본 비교와 재생성 byte 일치). M056 참조.

## E064 — 폰트 실패 시 DOM 가시성만으로 한글 가독성을 추정할 위험

- 발견: R13 검토에서 기본 환경에 한국어 시스템 폰트가 없고 fc-match :lang=ko가 DejaVu를 반환했다. 글자 박스가 보인다는 검사만으로 한글 글리프 가독성을 보장할 수 없다.
- 처리: CDP의 실제 fallback font를 결과에 포함한다. 전역 환경을 바꾸지 않고 별도 fontconfig를 쓰는 검증에서 Adobe 한글 폰트를 제공한 뒤, webfont 차단 시 SourceHanSansKR-Regular의 실제 시스템 glyph 사용을 확인했다.
- 상태: 기본 환경의 한국어 fallback 부재는 제한으로 유지. 별도 한글 폰트 환경의 실패 fallback은 verified. P4/P6에서 실제 배포 OS별 가독성·font loading 실패를 검증한다. M057 참조.

## E065 — fonts.ready와 실제 교체 paint를 같은 시점으로 가정

- 발견: 별도 한국어 fallback 환경의 150ms 지연 검사에서 fonts.ready 직후 CDP가 이전 fallback을 보고해 custom font assertion이 실패했다.
- 처리: 폰트 전달을 해제하고 fonts.ready 후 두 animation frame을 기다린 다음 실제 glyph 사용을 검사한다. 지연 전 fallback → 지연 후 custom font 전환을 확인했다.
- 상태: verified (기본 환경과 별도 한글 fallback 환경 모두 통과). M058 참조.


## E066 — 외부 검색 서비스의 GitHub 페이지 fetch 차단

- 발견: 폰트 공식 GitHub tree 페이지 open이 DisabledError로 실패했다.
- 처리: 동일 요청 반복 대신 연결된 GitHub API로 공식 repository/ref/파일 목록/라이선스를 읽고 고정 raw URL에서 원본 OTF를 확보했다. commit/blob와 SHA-256을 확인했다.
- 상태: 자료 확보 경로 verified. 검색 서비스 차단 자체를 해제했다고 주장하지 않는다. 제품 테스트와 분리한다. M059 참조.

## E067 — P2.2.a 테스트 fixture의 중첩 생성 괄호 오류

- 발견: 신규 section command 테스트 파일의 한 fixture에 닫는 괄호가 하나 더 있어 Node parser가 실패했다. 제품 명령 실행 전 실패다.
- 처리: note/paragraph/section을 지역 변수로 분리하고 node --check로 먼저 구문을 검사한다. E002의 복잡한 즉석 중첩 구성 실수가 테스트 파일에서도 재발했다.
- 상태: verified (구문 검사 및 전체214개·browser10개). M060 참조.

## E068 — 진단 상태 확인 전에 검사 버튼이 상태를 갱신

- 발견: P2.2.a UI의 거부 원자성 검증은 통과했지만 snapshot helper가 JSON·HTML 버튼을 눌러 status를 바꾼 뒤 이전 주석 진단을 기대해 실패했다.
- 처리: 거부 직후 상태 문구를 확인하고 그 다음 snapshot으로 내용 불변성을 검사한다. 제품 거부 로직과 검사 도구의 부수 효과를 구분한다.
- 상태: verified (실제 UI 진단/원자성 및 전체 회귀). M061 참조.

## E069 — 그림 주석 ID 재발급 테스트가 동일 ID를 반복 생성

- 발견: 연결된 그림 두 개의 중복 noteId를 재발급하는 신규 테스트가 고정 ID 생성기 `()=> 'renewed-copy'`를 사용했다. 두 번째 호출은 첫 번째가 점유한 ID와 충돌해 100회 제한 후 예외가 발생할 수 있었다.
- 처리: 호출마다 고유 ID를 생성하도록 fixture를 수정하고 두 결과의 고유성을 각각 확인한다. 연결된 노드와 실제 분리된 clipboard payload를 구분한다.
- 상태: 코드 수정, Work 실행 검증 대기. M062 참조.

## E070 — 그림 주석 수정에서 E059의 빈 NoteNode 중간 상태 재도입

- 발견: UPDATE_TUFTE_FIGURE_MARGINNOTE_COMMAND가 `note.clear()` 후 새 텍스트를 추가하여, 빈 컨테이너 불허·selection 유실 위험을 다시 도입했다.
- 처리: 새 텍스트 append → 새 텍스트 끝 선택 → 이전 자식 제거로 순서를 변경하고 선택 유지 회귀를 추가했다.
- 상태: 코드 수정, Work 실행 검증 대기. E059/M052 및 M063 참조.

## E071 — cut 이후 copy에서 이전 주석 ID 출처 상태 잔류

- 발견: 예제 편집기의 cutIds는 cut 또는 paste 때만 초기화되어 cut→copy→paste에서 오래된 cut ID를 새 클립보드 내용에 적용할 수 있었다.
- 처리: COPY_COMMAND에 초기화 핸들러를 추가하고 Work 검증에 cut→copy→paste 시나리오를 등록했다.
- 상태: 코드 수정, Work 실행 검증 대기. 외부 앱의 clipboard 변경과 취소된 cut/copy는 미해결. M064 참조.

## 2026-10-31 C1.b 검증 절차 점검

신규 epigraph 거부 회귀13개 중 group element 선택1개가 내부 RangeSelection.dirty flag 비교로 실패했다. anchor/focus/format/style은 동일했고 제품 변경은 없었다. E133/M123에서 정한 의미 선택 비교 .is를 적용해 집중45개와 실제 UI1440/375px 통과. 첫 전체 검사 실패와 수정 후 결과를 구분한다. 실제 구조·내용·진단 검사는 완화하지 않았다.

## E134 — 발행 보조 harness가 주 편집기 DOM을 제거 (테스트 격리 수정)

2026-10-31 C2: 새 DOM 재열기 비교 자체는 통과했으나 후속 epigraph locator가8초 timeout했다. mountPublicationHarness가 document.body.replaceChildren(host)를 호출해 기존 React UI를 제거한 것이 원인이다. 제품 데이터 삭제 오류가 아니다. 별도 탭에서 harness를 실행·종료하고 주 편집기에서 후속 삭제 검사를 유지했다.1440/375px 재실행 통과. M124.

## E135 — root presentation 속성의 침묵 발행 손실

P2.2.d.1 대조에서 schema-valid root.direction(ltr/rtl), root.format(center/right)이 render의 root→inner 경로에서 사라졌다. 새4개 회귀 모두 최초 실패로 재현했다. profile에서 nondefault root 방향/정렬을 정확한 속성 경로의 UNSUPPORTED_RENDER_PROPERTY와 html:null로 거부한다. 기본값은 유지하고 editor 저장 경계에서는 원래 속성을 보존한다. 새6개 포함 check594 통과. M125.

## E137 — 누적 미실행 테스트의 구문·fixture·의존성·History 준비 오류

2026-10-31 전체 검증 기준 원격79d7553 + 목록 reset 수정. official-attributes 정규식의 이중 escaping으로 파일 파싱이 실패했다. semantic DOM 검사는 루트 package에 없는 @lexical/headless를 직접 import했다. bridge의 hand-built list/quote fixture는 실제 Lexical 기본 필드와 불일치해 LEXICAL_IMPORT_LOSSY로 거부됐으며, load 후 History 등록 테스트는 초기 current entry가 없어 첫 Undo를 검사하지 못했다. 정규식 수정, lexical package 경유 의존성 해석, 실제 factory/export fixture와 공개 HistoryState 초기값으로 보완했다. 기대 내용/HTML/거부 원자성 검사는 유지했다.

inline UI의 paragraph 클릭/End가 주석 anchor 또는 inspector focus를 선택하는 경계를 실제 paragraph Text DOM range로 고정했다. epigraph 이동 거부는 변경/포커스 이동을 하지 않는 명령이므로 성공 명령의 editor focus 복귀 기대와 분리해 거부 버튼 focus 유지·문서 불변성을 검사한다. 재실행 결과는 전체 보고서 참조. M127.

## E138 — 노트 삽입 Undo 경계 누락과 정상 bullet 파생값 발행 거부

새 inline UI 전체 실행에서 note insert 후 Undo/Redo의 문서/노트 ID가 복원되지 않았다. insertNote의 update에 HISTORY_PUSH_TAG/discrete가 없어 인접 이력과 합쳐지는 경계를 확인했다. 태그와 동기 commit 후 focus를 적용해 두 폭 회귀 통과.

누적 renderer profile은 ul의 value!=1을 모두 거부했지만 Lexical은 정상 ul에서도1,2,…의 파생값을 저장한다. 실제 목록 깊이/컨테이너 규칙에 따른 순번만 허용하고 임의 value와 비기본 ul.start는 계속 진단 거부한다. 순수 ol의 명시 value1 reset도 이번 미반영 수정을 포함했다. M127. 최초 실패와 수정 후 결과는 전체 보고서에 분리한다.

## E139 — 자산 UI 의존성 lockfile 누락 및 React 상태 TDZ

2026-10-31 자산 누적 검증(f8ed41b): editor-prototype가 editor-ports를 import/package.json에 추가했지만 pnpm-lock에는 없어 frozen install이 실패했다. lockfile을 갱신하고 frozen install을 재통과했다. 다음 build는 effect dependency array에서 assetChooserOpen/assetQuery를 선언 전에 읽어 TS2448/TS2454로 실패했다. 두 상태를 effects 앞에 선언해 build/typecheck/unit629/package5를 재통과했다. 실패한 산출물로 browser를 실행하지 않았다. M128.

## E140 — 외부 자산만 가진 문서의 저장/검사 envelope 누락

host-asset-provider-browser는 연결 후 managed 저장 슬롯이 null임을 재현했다. save가 로컬 assets0개만 보고 raw 저장을 택해 hostAsset locator 문서의 envelope를 저장하지 않았다. 실제 InlineImageNode의 hostAsset 존재를 검사해 관리 문서 저장 경로로 보내도록 수정했다. catalog가 없는 host-only 문서도 locator/revision/alt를 함께 보존한다.

managed-note-assets-browser는 관리 문서 JSON 검사 출력이 없어 timeout했다. 기존 validated exporter의 envelope를 검사 패널에 추가해 저장본과 동일한지 확인한다. 실패 문구와 menu 다음 focus 대상이 자산 UI 추가로 달라진 기존 테스트도 새 명명 계약에 맞춰 수정했다. 문서 불변성/거부/포커스 assertion은 유지했다. M128.

## E141 — chooser 성공/취소 후 resolving 상태 잔류 및 timer fixture 부정확

두 번째 외부 이미지 연결에서 버튼이 로딩 이름/disabled 상태로 남아 timeout했다. closeAssetChooser가 generation을 증가시키므로 요청 finally가 새 generation과 달라 resolving=false를 실행하지 못했다. 닫을 때 명시적으로 로딩 상태를 해제해 재열기/두 번째 연결을 검증했다.

clock.install만 사용한1ms 경계 검사에 실제 경과 시간이 섞여 조기 만료 assertion이 실패했다. Playwright 고정 버전 타입 문서의 권장 순서대로 load 이후 pauseAt을 사용하고 restore rAF는 runFor16으로 진행한다. 선택 재시도 fixture는 실제 노트 안에 두 번째 이미지를 삽입·대상 radio를 명시 선택하며 partial mock은 rev1만 실패하게 하여 rev2 성공 요청을 재시도하지 않는지 검사한다. 기대1ms/5초/60초 경계·정확한 locator call 비교는 완화하지 않았다. M128.

E140 후속 회귀: 관리 문서 JSON textarea 추가 뒤 기존 이미지 chooser/dimensions의 부분 이름 검색이 두 textbox에 일치했다. 두 테스트를 기존 문서 JSON의 exact accessible name으로 이관했고 내용·크기·보존 assertion은 유지한다. 최초 실패와 재실행을 보고서에서 분리한다.

## E142 — 수동 host 갱신 supersession 경로가 UI에서 차단

2026-11-01 e0efb2c 집중 검증: deferred resolve 도중 두 번째 수동 갱신을 실행하려 했으나 버튼이 disabled이고 이름도 바뀌어30초 timeout했다. 처리 함수는 manual generation supersession을 지원하지만 UI가 이를 막고 있었다. 버튼을 활성 상태/안정된 이름으로 유지하고 aria-busy로 진행 상태를 표시했다. 자동 중복 요청 coalescing은 유지하며 집중 host 회귀로 수동 대체·stale 응답 차단을 확인했다. M129.

## E143 — revision 교체 저장 checkpoint의 확인창/fixture 기대 오류

버튼 수정 후 revision 교체 검사가 이전 저장본을 읽어 실패했다. overwrite 확인창의 기본 dismiss로 새 문서가 저장되지 않은 것이 원인이다. 격리된 테스트에서 confirm 종류 확인 후 명시 승인하고 교체 전2개 이미지를 먼저 저장했다. 대상의 실제 이전 revision과 다른 값을 선택해 변경을 확인하며 나머지 이미지 전체 JSON/namespace/assetId를 그대로 비교한다. 기존 ['rev-1','rev-2'] 고정 기대는 한 이미지만 다른 기존 revision으로 바꾼 실제 결과와 양립하지 않아 before/after 기반 보존 검사로 대체했다. M129.

## E144 — inline note image click이 삭제할 Lexical 노드를 선택하지 않음

revision 검증 이후 Backspace의 DOM 이미지 감소 대기에서30초 timeout했다. 노트 inline image의 createDOM은 비편집 img이며 기존 editor에 이미지 클릭→NodeSelection 연결이 없었다. 노트 내부 InlineImageNode 클릭에만 NodeSelection을 설정하고 editor focus를 복귀시켜 기본 RichText Backspace가 실제 노드를 삭제하도록 연결했다. 데이터 삭제를 DOM 조작으로 흉내내지 않았으며 저장한 canonical JSON에서도 이미지 개수가 감소하는지 검사한다.

삭제 중 resolve fixture는 첫 응답을 반환한 뒤 mode를 normal로 바꿔 나머지 유효 이미지 요청도 끝나게 했다. 모든 후속 요청을 deferred로 방치해 완료 상태를 기다리는 fixture 교착을 막는다. stale URL이 삭제 이미지를 되살리지 않는 기존 검사와 페이지 오류 검사는 유지했다. M129.

## E145 — 공통 호스트 자산 예제의 Window 타입 단언으로 빌드 실패

2026-11-03 `558bdcd` 누적 실행의 첫 `pnpm check`에서 `hostAssetDemo.tsx`가 TS2352로 중단됐다. 필수 `__hostAssetHarness` 속성이 없는 Window를 교차 타입으로 직접 단언한 것이 원인이다. `declare global`로 예제 전용 Window 속성을 선언하고 정상 대입하도록 수정했다. 수정 후 전체 build/typecheck·unit629·package6 및 순수 갱신 정책 검사가 통과했다. 런타임 동작 변경 없음. M130.

## E146 — 노트 컨테이너 좌표 클릭이 본문 caret을 선택한 fixture 오류

새 `controlled-host-assets-browser.mjs`의 노트 삽입 검사가 radio 대기에서 실패했다. 독립 브라우저 확인에서 노트 컨테이너 (6,6) 클릭 후 DOM selection은 노트 밖 본문이었다. 실제 노트 TextNode를 클릭하고 selection의 가장 가까운 note ID를 단언하도록 변경했다. 새 이미지의 canonical JSON·host locator 및 다른 편집기 불변성 검사는 유지했고 집중 재실행을 통과했다. M127/M130.

## E147 — 정지한 가상 시계에서 즉시 예약된 갱신 callback 대기

새 `controlled-host-refresh-browser.mjs`가 최초 연결 후 status 대기에서 실패했다. 시계를 pause한 상태라 `setTimeout(0)` 갱신이 아직 실행되지 않았다. 1ms를 진행한 중간 시도는 다음 만료 경계 검사의 기준까지 1ms 이동해 경계 단언에 실패했다. 최초 연결과 remount 뒤 `page.clock.runFor(0)`으로 현재 시각의 예약 callback만 실행해 해결했다. 59,999ms/60,000ms 경계, 실제 URL/locator·onChange, 실패 재시도, 수동 복구, 외부 교체와 unmount의 stale 응답 차단 단언을 유지해 최종 통과했다. 시간 제한을 늘려 우회하지 않았다. M128/M130.

## E149 — 공통 노트 클립보드 fixture의 시각적 End와 자손 선택 오류

2026-11-11 `d4d724f` 누적 실행에서 신규 paste 검사의 linebreak가 0개였고 identity 검사의 cut/paste ID 복원 대기가 실패했다. 독립 진단 JSON에서 CRLF 텍스트는 노트가 아닌 본문 두 문단에 삽입됐고, cut 후 paste에는 중첩 노트 거절 알림이 발생했다. 원인은 `End`가 시각적 줄 끝의 본문으로 caret을 옮긴 것과 paragraph의 마지막 자손 span이 복사한 노트 내부 링크였던 것이다.

노트 TextNode 끝의 DOM Range를 명시하고 본문 목적지는 paragraph의 직접 자식 TextNode로 제한했다. 붙여넣기 직전 실제 note ID/노트 밖 selection 단언을 추가했다. CRLF→linebreak 1개, 링크/이미지/ID 보존, 복사 ID 유일성, 잘라내기 ID 유지, 중첩 거절 시 canonical JSON 무변경 및 형제 편집기 불변성 기대는 유지해 두 파일을 통과했다. 제품 노트 구현 변경 없음. M127/M130/M132.

## E150 — 컨테이너 라틴 fallback 변경으로 폰트 기준 메트릭 불일치

같은 실행의 `font-proof-browser.mjs`가 serif td 폭 기준 비교에서 실패했다. CDP는 CJK custom font가 실제 사용됐고, 공백은 LiberationSerif였음을 보였다(폭 77px, 기존 기준 78.640625px). 별도 DejaVu-only fontconfig에서 기존 8개 문자 샘플/6개 의미 위치 기준을 모두 통과했다(serif td 79px, 기존 허용 오차 0.5px 내). CJK subset 변경 증거는 없었다.

`tests/fixtures/fontconfig-dejavu.conf`를 추가해 Linux에서 DejaVu가 설치돼 있고 사용자가 FONTCONFIG_FILE을 지정하지 않은 경우 이 폰트 검사 browser 프로세스에만 적용한다. 전역 OS 설정·기준값·픽셀 허용 오차·glyph 단언은 변경하지 않았다. 일반 명령 재실행을 통과했다. `knownKoreanFallback:false`는 남으며 실제 배포 OS의 한글 실패 fallback 수락으로 확대하지 않는다. M055/M057/M132.

## E151 — 정의목록 삽입 버튼 클릭의 간헐 timeout (원인 미확정)

2026-11-12 `d3eae84` 전수 실행에서 `definition-pairs-browser.mjs:32`의 정의목록 삽입 버튼 클릭이 6초 제한을 넘었다. locator는 visible/enabled/stable 및 scroll 완료를 확인한 뒤 performing click에서 멈췄다. 파일 전체는 44.02초 후 실패했다. 다른 45개 브라우저 파일은 통과했다.

전체 실행 종료 후 동일 소스·동일 6초 제한으로 단독 실행해 4.86초에 파일 전체를 통과했다. 정의 쌍 이동·단일 Undo/Redo·저장/재열기·삭제 거절·DOM 재열기 등의 기존 단언은 바꾸지 않았다. 환경/스케줄링 지연 가능성은 추정이며 근본 원인을 확정하지 않는다. 제품 수정이나 timeout 완화 없이 재현되지 않았다는 결과만 기록하고 간헐 실패 자체는 해결 처리하지 않는다. [첫 실패·단독 재실행 증거](verification/deferred-20261112.json). M133.

## E152 — Playground의 YouTube 공유 링크 거부 및 편집 화면 재생 불가

2026-11-20 브라우저에서 일반 시청 URL과 공유 URL을 넣으면 삽입 버튼이 비활성화됐다. 입력 폼이 저장용 임베드 URL만 받았고, `EmbedNode.createDOM`은 제목만 표시했다. 수정 후 포트 5196에서 일반 시청·공유·Shorts·임베드 URL의 버튼 활성화와 유사 도메인·상대 경로 거부를 확인했다. 일반 시청 URL로 제목 없이 삽입한 예제에서 iframe과 원본 링크가 표시됐고, 재생 후 동영상 시간이 8초 이상 진행됐다. M134.

## E153 — Playground 예제와 새 표의 발행 차단

2026-12-11 Playground의 정본 문서 JSON 및 순수 HTML 발행 경로를 검증했다. 예제의 `#fffff8`과 코드 안 URL이 기본 Lexical 확장에 의해 `hashtag`과 `autolink`로 변환돼 문서 검증에서 거부됐다. 새 스크롤 표도 리사이저가 자동으로 `colWidths`를 채워 발행 프로파일에서 거부됐다.

Tufte 편집 모드에서 두 자동 변환을 끄고 Tufte 표의 초기 크기를 CSS에 맡겼다. 사용자가 지정한 열 너비는 JSON에서 보존되며, 현행 발행 프로파일은 명시적 너비에 진단을 반환한다. WebKit 왕복 회귀에서 예제·새 표 발행, 오류 JSON 열기 거부, 명시적 너비의 보존 및 발행 차단을 확인했다. M135 참조.

## E154 — 블록 삽입 취소 및 드래그 좌표·이력 경계

`+` 검색 결과가 0개면 키 처리기가 Escape 전에 반환해 메뉴를 닫을 수 없었다. 드래그 배치 코드는 페이지 좌표와 뷰포트 좌표를 비교했고 대상 시작점을 기준으로 하므로 대상 안의 위쪽에서도 앞 삽입을 선택할 수 없었다. 드래그 이동의 독립 이력도 명시되지 않았다. Escape 처리와 편집기 포커스 복귀, 대상 중앙 기준의 일관된 배치, 실제 이동의 이력 경계를 반영하고 WebKit에서 검사했다. M136 참조.

## E155 — 노트 이미지를 클릭했을 때 Edit Note Image 비활성화

Playground WebKit에서 노트 이미지를 클릭하면 Lexical이 이미지에 NodeSelection을 설정한다. 메뉴는 RangeSelection만 확인해 편집을 비활성화했다. 단일 이미지의 노트 조상을 찾아 메뉴를 활성화하고, 속성 편집 명령에는 노트 내부 범위 선택을 전달한다. 클릭→alt 수정→JSON 재열기→HTML의 alt 확인으로 재검증했다. M137 참조.

## E156 — 인용문 직접 텍스트에 노트 삽입 차단

문서 스키마는 quote의 직접 자식으로 사이드노트와 마진노트를 허용했지만 삽입 명령과 우클릭 메뉴의 부모 목록이 paragraph/listitem으로 한정돼 있었다. 동일한 선택 조건을 공유하고 quote 직접 텍스트를 추가했다. 인용문의 출처가 마지막 자식으로 남고 노트의 토글과 payload가 연결되는 것을 JSON 저장·재열기 및 HTML 발행에서 확인했다. M138 참조.

## E157 — 전체 폭 그림의 마진노트가 뷰포트 밖으로 넘침 (F14)

761px WebKit 발행 페이지에서 전체 폭 그림의 직접 마진노트 오른쪽 끝이 1054px까지 밀렸다. 본문 폭을 전제로 한 공식 CSS의 `margin-right: -60%`가 전체 폭 그림에도 적용됐다. 데스크톱 전체 폭 그림 안에서 마진노트를 배치하고 float를 그림 안에 포함하도록 편집·발행 CSS를 수정했다. M139 참조.

## E158 — 표 치수 발행 차단과 좁은 화면의 표 너비 축소 (F15–F16)

발행 프로파일이 스키마에서 허용하는 열 너비·행 높이·셀 너비를 거부했다. 치수를 HTML에 출력한 뒤에도 375px WebKit에서는 공식 모바일 CSS의 고정 비율 너비가 스크롤 표에 그대로 적용돼 표가 축소됐다. 외곽 스크롤 영역의 폭과 내부 표의 콘텐츠 폭을 분리했다. 크기가 지정된 본문·전체 폭 표의 발행에도 같은 스크롤 영역을 적용한다. 헤더 행의 판정은 행 헤더와 열 헤더를 함께 가진 셀도 수용한다. M140 참조.

## E159 — 열린 코드 블록의 강조 토큰 손실 (F17)

강조 토큰이 든 JSON이 열렸으나 첫 HTML 내보내기에서 `data-highlight`가 없었다. Lexical Playground의 기본 강조 변환이 부모가 일반 Lexical CodeNode가 아닌 토큰을 일반 텍스트로 교체했다. Tufte 편집기에서 이 변환을 분리하고 발행 프로파일과 렌더러에 언어·토큰 출력을 연결했다. M141 참조.

## E160 — 비디오의 폭과 공식 래퍼의 종횡비 계산 기준 불일치 (F18)

공식 스타일의 백분율 패딩은 부모 너비를 기준으로 하므로 너비가 55% 또는 90%인 래퍼에 그대로 적용하면 iframe의 실제 비율이 16:9와 달라진다. 공식 래퍼는 자체 너비로 비율을 계산하고, 사용자 지정 래퍼는 기존 SVG의 고유 비율을 사용한다. 재열린 임베드의 속성 편집 경로도 추가했다. M142 참조.

## E161 — WebKit 자동화에서 표의 방향키 스크롤 미확인 (F16)

발행 표 영역이 포커스를 받은 것은 확인했다. 두 차례 WebKit 자동화에서 ArrowRight로 `scrollLeft`가 증가하지 않았다. 자동화 환경과 실제 브라우저·OS 키보드 동작의 차이는 확인되지 않았다. 키보드 가로 스크롤과 실제 스크린리더 표 탐색은 수락을 보류한다. M140 참조.

## E162 — 기존 ImageQuilt의 속성 편집 경로 누락 (F19)

그림 속성 메뉴와 양식이 일반 이미지 노드만 검사했고 ImageQuilt의 삽입 양식은 캡션 입력을 노출하지 않았다. 전용 편집 항목과 우클릭 경로를 연결하고, 관리 자산의 URL·크기를 보호하면서 대체 텍스트를 수정하도록 했다. 일반/관리 ImageQuilt 편집 후 캡션 및 픽셀 크기의 왕복을 확인했다. M143 참조.

## E163 — 긴 목록 항목으로 인한 모바일 발행 페이지 가로 넘침 (F20)

375px WebKit에서 고정 upstream CSS와 240자의 무공백 목록 항목을 조합하면 문서 스크롤 폭이 2852px이 됐다. article에 긴 단어의 줄바꿈을 적용한 뒤 동일 입력의 문서 폭은 375px이었다. 코드와 큰 표에는 해당 요소의 스크롤이 유지된다. M144 참조.

## E164 — 편집기 테마 및 서체 로딩 실패 수락 경로 누락 (F21)

발행의 공식 CSS와 달리 편집 본문 및 Tufte 메뉴의 배경이 밝은 값으로 고정돼 있었다. 편집기 다크 색상과 발행의 한글 글꼴 후보를 연결했다. 폰트 요청을 차단한 뒤에도 밝은/어두운 편집·발행 화면에서 글자와 레이아웃을 확인했다. M145 참조.

## E165 — 복수 글의 제목 앵커 충돌 및 미리보기 링크 이탈 (F22)

기존 단독 발행을 두 번 이어 붙이면 같은 문서/제목 ID가 중복됐다. 글마다 article·노트·제목에 별도 ID 범위를 적용하고 해당 글을 가리키는 내부 링크를 같이 변환했다. 미리보기에 처음에는 합본의 `#fragment`를 그대로 사용해 WebKit에서 클릭 후 iframe이 부모 문서 주소로 향했다. `srcdoc`용 링크 기준을 명시하고 같은 글의 두 번째 미리보기에서 목표 앵커로 이동하는 것을 확인했다. M146 참조.

## E166 — Chromium에서 포인터로 연 상단 메뉴가 Escape로 닫히지 않음

Brave에서 **Document Elements**를 포인터로 열고 Escape를 누르면 메뉴가 남아 아래 블록을 가렸다. 편집 선택을 보존한 경우 포커스가 메뉴 바깥에 있어 팝업의 keydown 처리만으로 Escape를 받지 못했다. 열린 동안 문서의 Escape를 처리하고 메뉴 버튼으로 포커스를 돌리며 aria-expanded를 갱신한다. Brave와 WebKit에서 회귀를 확인했다. M147 참조.

## E167 — 로컬 Playground 첫 실행에서 기본 예제가 비어 저장 불가 (F01)

새 Chromium 브라우저에서 첫 **Save JSON**이 문서 맨 앞에 제목이 필요하다고 진단했다. upstream 개발 호스트 기본값이 emptyEditor로 설정돼 제목을 포함한 예제가 초기화되지 않았다. 기본값을 공식 예제로 맞추고 첫 로드·첫 저장·재열기·발행 경로를 검증했다. M148 참조.

## E168 — Chromium 합성 클립보드 회귀에서 선택 반영 전 복사 (F12)

DOM Range를 추가한 즉시 복사 이벤트를 보내면 Chromium의 Lexical 선택 처리보다 앞서 구조 데이터가 비어 있었다. 테스트가 브라우저의 selectionchange 반영을 기다리도록 보완했다. Brave와 WebKit에서 복사 후 새 note ID, 이미지, 치수 및 이동이 보존됨을 확인했다. 실제 운영체제 클립보드 수락은 열린 상태다. M149 참조.

## E169 — 실기기와 보조기술 수락 환경 및 폰트 확인 (F04/F16/F20)

- 2026-12-26 P3.2. macOS 키 전송과 접근성 사전 확인은 모두 허용이었고 두벌식 소스를 확인했다. `node playground/test-macos-korean-ime.mjs`에서 편집 DOM의 포커스는 true였지만 운영체제의 Brave 전경 PID 검사에서 중단됐다. `CGSessionCopyCurrentDictionary`의 화면 잠금 값이 true였다. 잠금·콘솔 상태를 창 실행 전에 검사하도록 추가했다. 같은 조건에서 코드 7로 중단됐고 한글 입력 수락은 대기다. M150.

Mac mini에서 Brave/WebKit 실행을 확인했다. Firefox Playwright는 세션 시작 중 macOS sandbox extension과 SWGL 오류를 보고했다. Safari WebDriver는 원격 자동화 설정이 꺼져 있음을 반환했다. VoiceOver AppleScript는 결과를 회수하지 못했고, 모바일 기기는 연결되지 않았다. Brave의 실제 한글 글리프는 AppleSDGothicNeo였으며 생산용 Source Han 웹 폰트는 검증하지 않았다. 결과를 지원·부분 검증·수락 대기로 구분한다. M150 참조.

- P6 재발. 설치된 Firefox와 공식 Firefox 135 배포본을 각각 실행했다. 설치기의 압축 해제가 중단돼 공식 ZIP 무결성을 검사하고 작업용 디렉터리에 다시 풀었다. 완전한 바이너리도 창 표시와 headless에서 macOS sandbox extension 오류를 내고 정적 데이터 페이지 전 단계에서 타임아웃됐다. 제품의 Firefox 지원 결과는 미검증으로 유지한다.

- 2026-12-26 P3.2 · 잠금 해제 후 `pnpm test:macos-korean-ime` 최초 실패는 `Missing native compositionstart`였다. DOM 포커스와 입력 소스 검사를 통과했으나 문서 키 이벤트 0건, 본문 불변이었다. 전경 요청과 macOS 접근성 포커스 확인을 추가한 뒤 키가 도착했다. 최초 키 누락의 정확한 원인은 미확정이다.
- 이어서 `Missing native compositionend`가 발생했다. 종료 이벤트 자체는 ‘한’, ‘글 ’로 도착했으나 isTrusted=false였다. 편집기 없는 동일 Brave의 빈 contenteditable에서도 두 종료가 false였다. 모든 이벤트에 true를 요구한 검사 오류다. M150의 복합 판정으로 두 경로를 각각 2회 통과했다. 편집기 동작 수정은 없었다.

- 2026-12-26 P6.8 · 첫 검사에서 조합 중 KeyF 대기 8초 초과. 별도 실행에서 영문 gksrmf만 수신하거나 조합이 ‘그’에서 종료됐고, 포커스 또는 입력 소스 변경으로 Swift 코드 3도 발생했다. 정확한 외부 원인은 미확정이다. M150에 따라 블록 전용 검사는 실제 조합과 확정 경계를 확인한 실행만 통과 처리했다. 기존 기본 IME 두 경로의 이번 연속 재검증은 미완료다.

- 2026-12-26 P3.2. main e35091b 기본 검사 최초 1회는 통과했다. 별도 Swift 프로세스로 KeyM 직후 ABC를 선택하자 기존 도구는 전환 성공 후에도 두벌식 ID를 읽고 KeyF와 공백을 보냈다. Brave에서 영문 f와 세 번째 조합이 기록됐다. 같은 조건에서 실행 루프를 처리한 후에는 ABC가 감지되어 코드 3으로 중단됐다. 마지막 키는 KeyM이었다.
- 별도 실행에서는 DOM 포커스가 true이고 KeyR을 받은 뒤 compositionend가 발생했다. 다음 KeyM 전 macOS 전경 이탈을 확인했다(코드 6). 이탈 주체와 과거 실패 전체의 원인은 미확정이다. 최종 기본 검사 3회 연속과 블록 검사 1회 통과. M150.

## E170 — 한글 글꼴 지정과 실제 다운로드 사이의 차이 (F04)

이전 Brave 수락 검증에서 한국어 글자가 본명조·본고딕 웹폰트 대신 AppleSDGothicNeo로 그려졌다. 프로덕션 화면에 Source Han 폰트 이름과 대체 글꼴만 선언되어 있었고 해당 WOFF2를 제공하는 폰트 정의가 없었다. 고정 OTF에서 OFL 이름을 준수하는 두 계열의 서브셋을 빌드하고, 편집기와 미리보기·발행이 패키지의 같은 서브셋을 요청하도록 연결했다. M151 참조.

## E171 — 한글 폰트 요청 검사에서 언어와 로딩 시점 혼동 (F04)

기존 영어 예제 문서에도 영상의 한국어 보조 링크가 편집 UI에 삽입되어 정상적으로 한글 폰트 요청이 발생했다. 라틴 전용 검증은 보조 요소가 없는 문서를 사용한다. 스타일시트 적용 전의 `document.fonts.ready`는 미리보기 글꼴 로딩 증거로 사용하지 않는다. M152 참조.

## E172 — Brave의 샌드박스 미리보기에서 외부 CSS 불적용 (F04)

Brave에서 발행 스타일시트 요청은 HTTP 200이었지만 `srcdoc` 미리보기의 `styleSheets`와 `document.fonts`에는 해당 스타일시트와 한글 폰트 정의가 없었다. 같은 외부 CSS는 일반 발행 페이지에 적용됐다. 미리보기에는 동일한 발행 규칙과 폰트 정의를 직접 넣고 자산 URL을 Playground 경로에 연결했다. 원격 코드 실행 없이 Brave와 WebKit의 미리보기에서 글꼴 로딩 및 실패를 다시 확인했다. 브라우저가 해당 응답을 스타일시트로 채택하지 않은 내부 원인은 확인하지 않았다. M153 참조.

## E173 — WebKit의 포커스된 표 영역에서 가로 방향키가 동작하지 않음 (F16)

Playwright WebKit의 창 표시/헤드리스 모두에서 포커스된 스크롤 요소의 ArrowRight 뒤 scrollLeft가 0이었다. CSS overflow 값을 바꾼 축소 재현에서도 동일했다. 첫 행 셀에 Tab으로 접근하는 경로를 추가하고 발행 호스트가 선택적으로 로드할 수 있는 `table-scroll.js`에서 표 영역의 방향키를 처리했다. 양쪽 경로를 Brave·WebKit에서 확인했다. M154 참조.

## E174 — 입력 조합 중 Escape가 노트 편집기를 blur함 (F06)

Mac Chromium 회귀에서 먼저 플랫폼 전용 Control+Home에 의존하던 초기 캐럿을 fixture의 시작점으로 바꿨다. 이후 합성 조합 Escape가 노트 포커스를 잃는 것을 재현했다. 노트 플러그인이 조합 Escape의 처리를 양보하면 Lexical rich text 기본 Escape가 editor.blur()를 호출했다. 노트 플러그인이 조합 Escape의 명령을 처리하되 브라우저 기본 입력을 취소하지 않도록 수정했다. M155 참조.

## E175 — 자산 및 스냅샷 회귀의 테스트 전제 불일치

호스트 자산 회귀가 Mac에서 본문/노트의 초기 캐럿을 Control+Home·End에 맡겨 잘못된 노트 상태에서 연결을 시도했다. 초기 위치를 fixture DOM에서 명시하고 가짜 시계의 반영을 기다렸다. 문서 자산 Undo 테스트에는 사전 편집 상태의 이력 기준값을 등록했고, R11 발행 거부 테스트는 이제 발행 가능한 코드 언어 대신 지원하지 않는 들여쓰기를 사용했다. M156 참조.

## E176 — 실기기·네이티브 Safari·외부 서비스 수락 제한

Mac에 모바일 시험 기기가 연결되지 않았고 Safari UI 도구는 시간 초과됐다. Safari에서 시험 탭 제목을 확인했으며 화면 캡처 권한 확인은 false였다. 실제 문서의 Vimeo 샌드박스 구성에서 창 표시 WebKit으로 재생 시각이 1초를 넘었다. YouTube 플레이어 표시는 확인했으나 영상 시각은 0에 머물렀다. Brave 후속 확인에서 YouTube embed 요청의 루프백 origin Referer를 확인했다. 재생 버튼을 눌러도 시각은 0이었고 플레이어 오류 코드는 확인되지 않았다. 공급자/네트워크/브라우저 원인은 확정하지 않았다. M157 참조.


## E177 — 호스트 선택기에서 일반 그림 교체 누락

일반 그림을 선택해도 기존 선택기는 사이드노트와 마진노트만 교체 대상으로 제공했다. 같은 대체 텍스트의 그림 둘은 이름만으로 구분할 수 없었다. 그림 순번과 캡션을 표시하고 커서나 선택 노드로 현재 그림을 찾는다. 공급자 응답이 도착하기 전 그림이 다른 figure로 이동하거나 이미지가 바뀌면 응답을 폐기한다. Brave와 테스트 어댑터에서 저장·재열기·HTML 발행을 검증했다. 실제 운영 공급자 연결은 확인 대기다. M158 참조.


- 2026-12-12 후속 검증. `pnpm review:regression E177`에서 빌드, 자산 연결 단위 테스트 8개, Brave 브라우저와 테스트 어댑터를 통과했다. 운영 호스트 검증은 별도다. M158.

## E178 — 코드 블록 발행에서 인라인 서식 누락

스키마가 허용하는 코드 자식의 비기본 `format`을 코드 HTML 변환이 버렸다. renderer에서 자식의 정확한 속성 경로와 `UNSUPPORTED_RENDER_PROPERTY`를 반환하고 발행을 차단하도록 수정했다. JSON은 보존한다. 렌더러 단위 회귀와 F14–F18 브라우저 왕복을 통과했다. M159 참조.

- 2026-12-12 효과 검증. 격리된 렌더러 복사본에서 서식 거부 조건을 제거하면 HTML이 생성되어 해당 F17 단언이 종료 코드 1로 실패했다. 같은 복사본에 보호 조건을 복원하면 통과했다. `pnpm review:regression E178`의 렌더러 회귀 74개도 통과했다. M159.

## E179 — 호스트 자산 회귀 실행 환경 가정

브라우저 회귀의 Control+Z가 macOS의 실행 취소에 도달하지 않았다. 전체 브라우저 회귀에서도 Control+Home/End와 고정 Control 단축키로 노트의 시작 위치·복사·붙여넣기가 어긋났고, 표 셀에서 End가 기대한 삽입 위치를 만들지 않았다. 노트 이미지 시험에서 취소 버튼의 부분 이름이 닫기 버튼의 접근성 이름에도 일치했고, 자산 선택기 시험은 UI가 표시되기 전에 버튼 수를 확인했다. Node 단위 회귀의 루트 `lexical` 직접 import도 저장소의 패키지 의존성 배치와 맞지 않았다. ControlOrMeta 단축키, 명시적인 테스트 캐럿, 정확한 접근성 이름과 표시 대기, Lexical 패키지 기준 해석을 적용했다. Brave에서 노트 기본 편집, 편집 시나리오 17개, 그림·표 레이아웃 회귀와 호스트 자산 단위 회귀를 통과했다. M160 참조.

## E180 — 발행과 편집기 HTML의 비교 스타일 범위 불일치

서버 발행에는 `tufte-article` 클래스가 있지만 브라우저 보조 HTML에 씌운 비교용 article에는 없었다. 이 때문에 1440px에서 스크롤 표 외곽이 각각 섹션 폭의 90%와 100%로 측정됐다. 같은 scoped CSS를 적용해 1440·761·760·759·375px의 의미 구조·폭 및 JS 없는 노트 토글을 확인했다. M161 참조.

## E181 — Linux 글꼴 폭 기준값을 macOS Chromium에 적용

글꼴 proof의 본명조 한글 표본이 Linux 기준 828px과 달리 macOS Chromium에서 834.625px이어서 전체 회귀가 멈췄다. 해시가 일치하는 원본 OTF를 같은 macOS Chromium에서 렌더링하고 WOFF2의 글리프 및 폭·높이를 비교해 통과했다. 지연 로딩·강제 실패 시 AppleMyungjo 폴백도 확인했다. M162 참조.

## E182 — 우클릭 직후 Escape의 포커스 전달 경합

블록 메뉴의 표시 직후 첫 항목이 포커스를 받기 전에 Escape를 누르면 편집기가 해당 키를 받아 메뉴가 열린 채 남았다. 재사용 편집기에서 메뉴가 열린 동안 본문에 도착한 Escape를 캡처하여 메뉴를 닫고 기존 대상 선택을 복원한다. 명시적인 선택 범위를 사용한 브라우저 회귀에서 우클릭한 대상, Escape·Tab 포커스 복귀와 375px 메뉴 경계를 확인했다. M163 참조.

## E183 — 공식 영상 높이와 발행 높이의 비교 전제 불일치

공식 9개 섹션의 DOM은 일치했으나 375px에서 iframe 래퍼 높이 동일성 검사가 실패했다. 원본은 부모 기준 56.25%와 위 여백 25px을 사용하고 실제 발행은 래퍼 자체 폭 기준 16:9를 사용한다. 각 규칙을 6개 폭에서 독립적으로 단언하고, 픽셀 비교 기준의 해당 영상에만 발행 높이를 반영했다. M164 참조.

## E184 — 공식 예제 시각 시험 서버의 폰트 CSS와 원본 제어부 공백

발행 CSS가 참조하는 `fonts/fonts.css`에 로컬 시험 서버가 404를 반환했다. 제공 경로를 추가하자 759px에서 본문 픽셀 56개가 달랐다. 두 노트 제어부 공백을 원본의 실시간 비교 DOM에서 제거한 뒤 6개 폭 모두 iframe 바깥 차이가 0이 됐다. 고정 HTML 파일은 그대로이며 픽셀 마스크는 영상 영역에 한정된다. M165 참조.

## E185 — 편집 중인 노트에서 종류 변경 명령 누락

본문의 사이드노트와 마진노트를 삽입할 수 있었으나 ID와 링크·이미지를 유지하며 종류를 바꾸는 명령과 메뉴가 없었다. 부모 스키마를 검사하는 공용 명령과 영문 메뉴를 연결했다. 그림 내부의 마진노트에서 사이드노트로의 변환은 거부한다. 브라우저 시험은 전환 직후의 선택에 의존하는 별개 블록 삽입을 앞에 두고, 실제 메뉴로 전환·Undo/Redo·JSON 재열기·HTML 발행을 확인한다. M166 참조.

## E186 — 문서 자산 선택기가 그림과 ImageQuilt 교체를 지원하지 않음

P2.3.b. 기존 자산 명령은 noteId만 받았다. 새 ImageQuilt 회귀의 최초 실행에서 일반 요청 진단이 반환되어 빠진 치수와 미지원 대상을 구분하지 못했다. figure와 이미지 스냅샷을 확인하는 경로를 추가하고 ImageQuilt는 원본 너비·높이가 모두 있는 자산만 받도록 했다. 선택한 자산이 이미 삭제됐거나 대상이 바뀌면 기존 문서를 보존한다. M167 참조.

- 검증. E186 등록 회귀와 WebKit·Brave 브라우저의 치수 누락 진단, 정상 교체, Undo/Redo, 자산 ID가 제거된 JSON의 재열기 거부가 통과했다.

## E187 — 발행 표에 구별 가능한 캡션이 없음

P2.3.c. F16 재현에서 정본의 표 캡션은 미지원 필드로 거부됐다. 스키마에 연결한 뒤에는 렌더 트리의 태그 목록에 caption이 없어 예외가 발생했다. 선택 캡션을 검증하고 HTML의 table 직계 caption 및 스크롤 영역 이름으로 발행한다. 읽기 화면의 기존 표 헤더 의미와 캡션 없는 문서의 출력은 유지한다. M168 참조.

- 검증. 첫 브라우저 실행은 이전 캐시에서 캡션 항목을 찾지 못했다. 현재 overlay를 복사하는 실행기로 같은 포트에서 재시작한 뒤 등록 회귀와 두 브라우저의 캡션·의미·반응형 검증이 통과했다.

## E188 — Playground의 노트 전환 메뉴가 TypeScript에서 종류를 잃음

P2.3.c 후속 검사. 루트 워크스페이스 타입 검사는 통과했으나 별도 Playground 진입점에서 noteConversion이 string으로 넓어져 명령 인자에서 TS2345가 발생했다. 노트 종류를 리터럴로 유지하고, Vite 및 Node 타입을 갖춘 진입점 검사를 별도 재현 명령으로 제공한다. M169 참조.

- 검증. 명령 `pnpm review:regression E188`에서 실제 Playground 진입점의 타입 검사가 통과했다.

## E189 — 외부 코드와 영상 HTML의 검증·가져오기 경로 누락

P2.3.d. 최초 순수 테스트에서 변환 함수가 없어 지원 구조를 가져올 수 없고 미지원 입력에 위치 진단을 반환할 수 없었다. HTML 조각 파서의 읽기 결과를 구조·속성·소스 경계와 대조한 뒤 정본 노드를 만든다. 동시에 허용된 영상 URL과 iframe 정책을 공용화했다. M170 참조.

- 수정 후 E189 등록 단위 회귀 3개와 제품 왕복에서 지원 조각 및 위치별 거부를 확인했다.

## E190 — HTML 왕복 검증이 속성 순서와 다운로드 횟수에 의존

첫 Playground 시험은 재발행한 코드의 속성 순서가 달라 문자열 비교에서 실패했다. 다음 단계에서 Brave의 반복 JSON 다운로드 대기가 시간 초과됐다. 시간 초과 원인은 확정하지 않았다. 코드 의미는 DOM에서 직접 비교하고, 거부별 편집 DOM의 무변경과 거부 시퀀스 전후의 저장 JSON·발행 HTML 동일성을 검사한다. M171 참조.

- 수정 후 E190 등록 회귀와 Brave/WebKit에서 코드 의미, 거부 직후 DOM, 시퀀스 전후 JSON·HTML 동일성을 확인했다.

## E191 — Lexical 보조 HTML의 코드 언어와 강조 토큰 누락

P2.3.e/P2.4.b. 같은 편집기 스냅샷을 두 경로로 출력했을 때 순수 렌더러에는 언어와 강조 토큰이 포함됐지만 Lexical의 보조 HTML에는 언어가 null이고 토큰이 빈 배열이었다. 코드의 공백과 방향·정렬은 일치했다. Lexical CodeBlock의 보조 내보내기에서 언어와 코드 토큰의 의미 요소를 보존하도록 변경했다. M172 참조.
- 검증. 수정 전 단언은 language=null, tokens=[]로 실패했다. 수정 후 등록 E191 및 WebKit·Brave 통합 묶음에서 같은 의미 비교가 통과했다.

## E192 — 공식 HTML 문단 끝 생략과 문서 끝 공백을 파서 변경으로 오인

- 2026-12-12, P2.4.a. `parseTufteHTMLDocument`에 고정 예제를 넣었을 때, 레거시 영상까지 도달하기 전에 `An explicit closing tag is required`가 발생했다. 해당 p의 parse5 위치에는 startTag만 있었고 다음 p의 시작 위치에서 종료됐다. 문단 처리를 보완한 뒤에는 마지막 body 공백 노드의 범위가 `</body>\n</html>\n`을 포함해 소스 범위 검사에서 거부됐다.
- 원인 확인과 수정. 공식 원본의 문단 닫기 생략은 HTML 문법에 맞고, 마지막 공백은 문서 파서가 body로 합친다. 지원되는 문단 종료 조건과 닫는 태그 두 개 사이의 공백만 수용했다. 실제 파서 삽입·이동·유실은 계속 거부한다. M173.
- `packages/document/test/html-document.test.mjs`에서 원본은 iframe의 `frameborder` 위치로 거부되고, 활성 iframe만 허용 정책에 맞춘 입력은 9개 섹션·60개 블록·7개 노트를 가져오는 것을 확인했다. 문자로 표시하는 원본 iframe 코드는 동일하다.

## E193 — 표 회귀 fixture가 1440px에서 스크롤을 만들지 못함

- 2026-12-12, P2.4.a. `node playground/test-html-document-import.mjs`의 WebKit 최초 실행에서 모든 폭에 스크롤이 있어야 한다는 단언이 실패했다. 두 열을 500px로 되돌린 진단 실행에서 1440px의 `scrollWidth`와 `clientWidth`가 각각 1134px였다.
- 원인은 fixture의 열 너비가 넓은 화면의 스크롤 영역 안에 들어가는 것이었다. 각 열을 800px로 지정하고 실패 메시지에 화면과 실측 너비를 추가했다. 테스트는 문서 자체의 수평 오버플로가 없는지 계속 검사한다. WebKit·Brave에서 5개 폭이 통과했다. M174.

## E194 — 편집 시 순번이 달라지는 HTML 목록이 열림

- 2026-12-12, P2.4.a. 제품 테스트에서 두 번째 li가 `value="9"`인 목록을 열었다. 예상은 위치 진단과 현재 상태 유지였으나 수정 전에는 **HTML document opened.**가 표시됐다.
- Lexical의 목록 transform은 편집 과정에서 목록 시작 번호를 기준으로 각 항목 값을 계산하며 인접한 같은 종류 목록을 합친다. 열기 직후의 발행 비교만으로는 이후 편집에서 달라질 조건을 검출하지 못했다. HTML 변환에서 점프하는 항목 값과 인접한 같은 종류 목록을 진단으로 거부한다. M175.
- 수정 후 순수 파서와 WebKit·Brave 제품 테스트에서 거부를 확인했다. 거부 전후의 편집 DOM·JSON과 이후 Undo/Redo 결과를 비교했다. 시작 번호가 2인 목록의 정상 저장·재열기·재발행도 통과했다.

## E195 — HTML 변환 진입점의 TypeScript 선언과 회귀 등록 순서

- 2026-12-12, P2.4.a. 첫 문서 패키지 빌드에서 parse5 타입 가드의 추론된 선언이 설치 경로 내부 타입에 의존해 TS2883이 발생했다. 변환 노드를 만드는 제네릭이 노드별 필드를 잃으면서 TS2353·TS2345도 발생했다. 타입 가드의 공개 타입을 명시하고 노드별 리터럴이 유지되는 생성자 타입을 적용했다.
- 회귀 사례 JSON을 문서 ID보다 먼저 저장한 상태에서 `--list`가 `Missing error E192`를 반환했다. E/M 기록과 사례를 함께 등록하고 최종 등록 검사를 다시 실행했다. 타입 검사와 설치된 패키지의 JS·선언 import, 검증 등록의 연결 확인을 각각 반복한다. M176.

## E196 — 깊은 저장 입력에서 마이그레이션 진단 대신 스택 초과

- 2026-12-13, P2.5.a. `node --test packages/document/test/concrete-note-migration.test.mjs`에 5000단계 중첩 객체를 전달했을 때 `LIMIT_EXCEEDED` 대신 `RangeError: Maximum call stack size exceeded`가 발생했다. 진단 없이 던진 위치는 정본 검사 전에 실행되는 descriptor 순회였다.
- 순회를 정본 노드 깊이에 대응하는 입력 상한 안에서 수행하고 복제 실패도 진단으로 반환한다. 노드와 그 children 배열을 각각 세며, 접근자 배열의 재발은 E036에 기록했다. M177.

## E197 — Playground JSON 열기가 유효한 저장 스키마 v2를 거부

- 2026-12-13, P2.5.a. WebKit의 `node playground/test-json-migration.mjs`에서 스키마 v2와 Lexical format 1이 담긴 파일을 열었으나 `$.editorFormat · Unrecognized field`가 표시됐다. 제품 열기와 합본 미리보기는 기존 v1 parser에 직접 의존했다.
- 두 진입점이 공통 저장 형식 마이그레이션을 사용하도록 변경했다. 편집·발행 projection과 저장 스키마를 분리하고, 성공한 마지막 JSON의 버전을 후속 다운로드에서 보존한다. 버전 거부는 진단과 함께 현재 문서·이력·선택 파일 바이트를 보존한다. M178.

E196·E197 수정 후 관련 단위·SQLite·Playground 회귀와 등록 사례가 모두 통과했다. 작업 기록의 첫 실행 시간은 동일 환경에서 후속 점검할 때의 비교 기준이다.

## E198 — 잘못된 UTF-8이 열린 JSON과 복원 가능한 백업으로 처리됨

- 2026-12-13, P2.5.b. 알려진 제목 한 글자를 0xff로 바꾼 입력에서 WebKit은 **JSON document opened.** 상태를 표시했고 파일 백업 reader도 ok:true를 반환했다. JSON 구문은 UTF-8 디코더가 잘못된 바이트를 대체 문자로 바꾼 뒤 통과했다.
- JSON 열기·합본 미리보기와 백업 reader에서 UTF-8의 오류를 진단으로 처리한다. Playground는 읽기 전 바이트 한도, 디코딩 뒤 문자 한도를 적용하고, 백업 reader는 파일이 열려 있는 동안 늘어나는 경우에도 읽을 바이트 수를 제한한다. 집중 unit과 WebKit·Brave에서 잘못된 바이트·잘린 JSON·원본 바이트와 기존 편집 상태 보존을 확인했다. M179.

## E199 — 파일 선택을 취소한 뒤 이전 읽기 요청이 편집 문서를 교체

- 2026-12-13, P2.5.b. WebKit에서 첫 파일의 읽기를 보류하고 두 번째 선택을 취소한 뒤 첫 읽기를 해제하면 기존 제목 대신 `Stale title`이 나타났다. 파일을 선택할 때만 요청 번호를 갱신하여 두 번째 선택 창에서 취소하면 첫 작업이 계속 유효했다.
- 선택 창을 열 때 이전 요청을 무효화한다. WebKit·Brave에서 보류된 읽기가 뒤늦게 끝나도 편집 DOM·저장 JSON·발행 HTML·Undo/Redo가 유지되는지 확인했다. 취소는 Playwright의 빈 파일 선택으로 검증했다. M180.

## E200 — 백업 파일 닫기 실패 후 임시 파일이 남음

- 2026-12-13, P2.5.b. `node --test packages/document/test/backup-file.test.mjs`의 주입된 close 실패에서 이전 백업은 유지됐으나 `.post.json.*.tmp`가 남았다. cleanup에서 close가 다시 실패하면서 임시 파일 삭제까지 도달하지 못했다.
- 현재 호출에서 실제로 생성한 임시 파일에 한해 close 결과와 관계없이 삭제를 시도한다. 닫기·부분 쓰기·동기화·교체 실패에서 기존 바이트와 디렉터리 목록이 모두 보존되는지 로컬에서 확인했다. M181.

## E201 — 백업 쓰기와 읽기의 크기 상한이 불일치

- 2026-12-13, P2.5.b. 직전 백업의 파일 크기를 한도로 지정하고 그보다 큰 후보를 제출했으나 writer가 ok:true를 반환해 기존 파일을 교체했다. 백업 reader에만 크기 상한이 있었다.
- writer와 reader에 동일한 기본 한도를 적용한다. JSON의 실제 UTF-8 바이트 수를 쓰기 전에 검사하며 한도 초과는 `BACKUP_TOO_LARGE`를 반환한다. 경계에 있는 기존 백업을 그대로 다시 읽을 수 있음을 확인했다. M182.

## E202 — 전체 브라우저 회귀 중 같은 작업 트리에서 빌드가 겹침

- 2026-12-13, P2.5.b. `pnpm test:browser`의 `controlled-editor-remount-stress-browser.mjs`에서 Atlas 라디오가 보인 뒤 DOM에서 분리되고 같은 `host-assets.html`로 탐색하며 10초가 지나 중단됐다. 대기 시작 시점에는 다른 등록 오류의 `pnpm build`가 같은 작업 트리에서 실행 중이었다.
- 개발 서버가 읽는 산출물을 동시에 다시 쓴 실행 순서를 수정했다. 빌드와 제품 검사는 같은 작업 트리에서 겹치지 않도록 순서를 지정했다. 탐색을 일으킨 구체적인 파일이나 Vite 이벤트는 원래 서버 로그로 확인하지 못했다. M183.
- 등록 검증의 빌드를 모두 회수한 뒤 `pnpm test:browser`를 단독으로 실행해 34개 스크립트가 통과했다. 같은 라디오 선택 및 재마운트 10회 검사도 통과했다. 타임아웃 상한과 제품 검사는 그대로 유지했다.

## E203 — Tufte 메뉴에서 빠진 Playground 동작을 키보드로 실행할 수 있음

- P3.1.a. 수정 전 WebKit의 `node playground/test-tufte-shortcuts.mjs`에서 본문 선택 후 macOS용 Cmd+Alt+1 이벤트의 `defaultPrevented`가 true였다. Tufte에서 지원하지 않는 upstream H1 명령이 등록돼 있었다. 같은 확장에 체크리스트, upstream 코드 블록과 브라우저에 사용되는 일부 서식 조합도 등록되어 있음을 확인했다.
- Tufte 모드에 공용 action registry를 연결하고 Lexical 기본 서식·이력 키와 지원하는 링크·취소선·서식 지우기만 남겼다. 숨긴 기능의 키 입력은 기본 브라우저 동작에 맡기고 선택/DOM을 유지한다. 협업 Playground의 키는 기존 경로를 유지한다. M184.

## E204 — Tufte 단축키 설정 분기에서 Lexical 정리 함수 반환 누락

- `pnpm typecheck:playground` 최초 실행의 TS2322. Tufte 분기를 비워 두었을 때 확장 register가 undefined를 반환했다. Lexical 확장의 register 계약은 정리 함수 반환을 요구한다.
- Tufte와 협업 경로 모두 실제 등록을 묶은 정리 함수를 반환한다. Playground 타입 검사와 기능 검사를 순서대로 실행한다. M185.

## E205 — Brave에서 DOM 선택 직후 키를 보내면 서식 검사가 간헐적으로 실패

- `playground/test-tufte-shortcuts.mjs` 첫 Brave 실행에서 DOM 범위를 지정하고 바로 굵게 키를 보낸 뒤 strong 표시가 6.5초 내 나타나지 않았다. WebKit은 같은 코드를 통과했다. 초기 로그에서는 Lexical의 선택 반영 여부를 별도로 읽지 않았다.
- DOM에 범위를 준 뒤 두 프레임을 기다리고 선택 문자열 길이 5를 확인한 다음 실제 키를 입력하도록 보완했다. 같은 Brave에서 강한 강조·취소선·Undo/Redo 결과를 확인했다. 초기 실패의 세부 이벤트 순서는 미확인이다. M186.

E203 수정 후 WebKit·Brave에서 등록 회귀가 통과했다. E204의 Playground 타입 검사와 E205의 선택 안정화 조건을 포함한 브라우저 재실행도 각각 통과했다.

## E206 — 메뉴 그룹 아이콘과 메뉴 안의 단축키 안내 누락

- P3.1.a 사용자 피드백. 수정 전 WebKit에서 **Document Elements** 버튼의 SVG 개수는 0이었다. 명령의 단축키는 툴팁과 접근성 속성에 있었고, 펼친 메뉴 안에는 키 표시가 없었다.
- 툴바의 세 그룹 버튼과 대응 우클릭 그룹에 아이콘을 연결했다. 단축키가 있는 항목은 공용 매핑을 사용해 메뉴 줄에도 키를 표시한다. 단축키 표기가 접근성 동작 이름에 중복 포함되지 않도록 했다. 이전에 빠진 문맥 명령에도 동작별 아이콘을 연결했다. M187.
- 수정 후 WebKit·Brave의 등록 E206과 Playground 타입 검사에서 통과했다.

## E207 — Tufte 선택 툴바의 아이콘·강조·노트 동작과 좁은 폭 지원 누락

- P3.1.b. 수정 전 `node playground/test-floating-toolbar.mjs`에서 WebKit 1440px **Bold**의 영문 접근성 이름과 SVG를 검증하는 첫 단언이 실패했다. 기존 upstream 팝업은 데스크톱에만 연결됐고 Tufte 강조와 노트 삽입을 포함하지 않았다.
- Tufte 전용 선택 툴바가 공용 명령과 아이콘을 사용하도록 연결했다. 같은 블록의 비어 있지 않은 선택에서 서식을 제공하며, 노트는 선택 방향과 관계없이 범위 끝에 추가한다. 노트·코드 블록 및 IME 중에는 숨기며 문서 제목은 인라인 코드만 제공한다. M188.

## E208 — 플로팅 툴바에서 포커스 이동 및 Escape 후 복귀 실패

- 초기 구현의 WebKit 검사에서 포커스 이동 직후 단언이 실패했다. 재현 중 Bold가 순간적으로 포커스를 받은 것을 확인했다. DOM ref를 안정된 콜백으로 연결하고, 테스트는 실제 포커스가 도착할 때까지 기다리도록 했다.
- 별도 재현에서 키보드로 서식 적용한 뒤 Escape가 편집기를 blur했다. 플로팅 툴바만 닫는 동작이 Lexical 기본 Escape로 전파된 경로를 캡처 단계에서 중단했다. 키보드 진입, 방향키, 실행, Escape와 편집기 포커스 복귀를 검사한다. M189.

## E209 — Safari의 합성 조합 검사가 후속 링크 검사를 간섭

- 1440px WebKit에서 합성 compositionstart/end를 보낸 뒤 다음 선택의 Link 버튼 대기가 시간 초과됐다. 고정 Lexical 코드는 Safari의 조합 종료를 후속 이벤트까지 유예한다. 최초 실패 시점의 내부 조합 상태는 별도로 측정하지 않았다.
- 합성 조합 검사를 인터랙션·발행·JSON 왕복을 마친 뒤 별도로 실행한다. 합성 이벤트로 툴바가 숨는 것을 검사하며 실제 키보드 IME의 종료 상태를 대체 수락하지 않는다. M190.
- P6.8 재발. WebKit에서 합성 조합과 드롭 직후 JSON 열기가 완료되지 않았다. 정상 드래그·저장·재열기를 먼저 검증하고 합성 조합 중 무변경만 마지막에 검사했다. Brave와 WebKit에서 같은 순서로 통과했다.

## E210 — 블록 유형 변환 시 제목 앵커가 사라짐

- P3.1.c. 앵커를 가진 h2에서 문단 변환을 실행하자 앵커와 heading 타입이 사라졌다. 같은 변환 경계에서 문단의 sans 서식도 보존할 목적지가 없었다. 공용 명령과 컨텍스트 메뉴가 같은 손실 검사를 사용한다. 첫 빌드의 잘못된 문단 노드 모듈 경로는 실제 등록 파일로 수정했다. 단위 14개 및 WebKit 클릭·h2↔h3 앵커 보존 검사를 통과했다. M191.

## E211 — Playground 컨텍스트 메뉴가 Shift+F10으로 열리지 않음

- P3.1.d. WebKit에서 본문을 클릭한 뒤 Shift+F10을 눌러도 메뉴가 나타나지 않았다. 기존 이벤트 등록은 포인터의 contextmenu만 처리했다. 키보드는 현재 커서의 DOM 위치에서 같은 메뉴를 열고 같은 대상 조건을 적용한다. Escape로 편집기 포커스가 돌아오는 것을 확인했다. M192.

## E212 — 블록 삽입·드래그·업로드 overlay의 초기 타입 오류

- P3.1.g.2/g.4 및 P3.4. `pnpm typecheck:playground`가 슬래시 삽입 옵션의 중복 닫기 토큰(TS1135), 드래그 정책 분기의 잘못된 모드 식별자(TS2304), React ref 초깃값 누락(TS2554/TS2322)으로 각각 실패했다. 잘못된 토큰을 제거하고 기존 `tufteMode`와 초기값이 명시된 ref를 사용했다. 브라우저 검증은 타입 검사 성공 뒤 실행했다. M193.

## E213 — WebKit 터치에서 Block Actions가 열리지 않음

- P3.1.g.6. 375px WebKit에서 본문과 Block Actions를 차례로 `tap()`했으나 Editing 메뉴가 나타나지 않았다. 첫 시도는 touch에서 보존되지 않는 DOM selection과 pointerdown 취소에 의존했다. 편집기에서 마지막 터치 대상을 저장하고 현재 루트 소속을 다시 확인하며, 버튼에서 마우스의 포커스 이동만 막았다. 같은 터치 시험에서 이동·복제와 라이브 알림을 확인했다. M194.

## E214 — 브라우저의 복구본 저장 실패

- P3.3.b. 복구 파일 쓰기에 `QuotaExceededError`를 주입했다. 후속 수정은 저장되지 않았고 마지막 정상 복구본이 남았다. 저장 오류 표시에 원인을 전달하고, 아직 내보내지 않은 문서의 나가기 보호를 유지했다. WebKit 375px 재로딩 후 두 문서의 비교와 복원 취소·확인에서 정상본을 검사했다. M195.

## E215 — 이미지 업로드 응답 실패 및 캡션 검증 대상 오인

- P3.4. 실제 업로드를 브라우저에서 취소하고 한 번의 HTTP 503을 주입했다. 취소와 실패를 표시하고 같은 파일 재시도를 허용했다. 실제 업로드 뒤 첫 캡션 검사도 locator 제한으로 실패했다. figure의 내부에 있는 이미지 역할과 이름으로 대상을 좁힌 뒤 캡션 수정·삭제와 내보내기를 확인했다. M196.

## E216 — 두 블록을 선택한 상태에서 단일 블록 변환 메뉴가 나타남

- P3.1.g.4. WebKit에서 서로 다른 문단 텍스트를 범위 선택한 뒤 Shift+F10과 Editing을 실행하면 Paragraph 그룹이 하나 나타났다. 컨텍스트 메뉴가 커서의 단일 대상으로 바꾸기 전에 전체 선택 범위를 확인하지 않는 경로였다. 범위/노드 선택의 블록 수를 메뉴를 열 때 확인하고 변환·이동·복제·삭제 메뉴를 제한한다. 원문과 제한 안내를 자동 검사한다. M197.

## E217 — 모바일 노트 회귀가 강조 텍스트를 찾지 못함

- P3.5. WebKit 375px에서 첫 사이드노트에 탭하기 전 시험이 시간 초과됐다. 첫 노트의 Lexical 텍스트는 단순 span이 아니라 링크 속 em으로 렌더링됐다. 태그와 무관한 Lexical 텍스트 표식을 사용한 뒤 직접 탭과 편집, 저장·재열기·발행 및 모바일 미리보기 토글을 확인했다. M198.

## E218 — 초안 차이 비교 테스트가 이전 overlay를 실행함

- P3.3.b. Brave에서 변경 경로 목록을 확인하는 테스트가 Changed Fields 헤딩을 기다리다 시간 초과됐다. 테스트 파일을 변경한 뒤 동일 서버에 복사된 overlay를 갱신하지 않은 검사였다. 기존 실행을 닫고 `pnpm typecheck:playground`를 성공시킨 뒤 WebKit과 Brave에서 같은 비교·복원 검사를 통과했다. M199 및 공용 산출물과 브라우저를 분리하는 M183 참조.

## E219 — 넓은 화면 노트에 보이지 않는 포커스 지점

- P4.4. `tests/theme-modes-browser.mjs`에서 읽기용 노트가 이미 보이는 1440px 폭에도 체크박스가 `display:block`이었다. 공용 CSS가 폭 조건 없이 완전히 투명한 컨트롤에 포커스를 복원했다. 접힌 노트가 있는 760px 이하에만 이 스타일을 적용했다. Brave와 WebKit에서 넓은 폭의 숨은 컨트롤 제외와 좁은 폭의 라벨·Space·포커스 테두리를 검증했다. 넓은 화면에서 체크박스의 위치를 보존하는 visibility 속성으로 기존 노트 앵커 링크의 스크롤도 검사했다. M200.

## E220 — 빈 편집기 시작 상태가 JSON 열기를 차단

- P4.5. Brave의 `playground/test-korean-fonts.mjs`가 `?emptyEditor=true`에서 첫 JSON을 열 때 “Unsaved changes could not be preserved locally. 문서 맨 앞에 제목이 필요합니다.”를 반환했다. Lexical 초기 문단 생성이 초안 변경으로 인식됐으며 빈 문서 정본을 만들 수 없었다. 복구 기준본과 사용자 변경이 없을 때 빈 루트나 하나의 빈 초기 문단을 건너뛴다. 실제 변경의 복구 보호를 유지한다. 같은 폰트 검사와 초안 회귀에서 정상 JSON 열기를 확인했다. M201.

## E221 — 루트 Playwright의 WebKit 실행 파일 누락

- P4.4. 루트 Playwright가 `webkit-2140/pw_run.sh`를 찾지 못해 브라우저가 시작되지 않았다. 루트 WebKit을 우선 사용하고, 그 실행 파일이 없는 환경에서는 설치된 Playground Playwright의 WebKit으로 동일 조건을 검사한다. Brave와 Playground WebKit 결과를 각각 기록했다. M202.

## E222 — 공용 테마 연결로 편집기의 기존 ET Book 서체명 변경

- P4.6. 공용 테마 연결 직후 WebKit의 `test-responsive-publication.mjs`에서 편집기 서체의 첫 이름이 `ET Book` 대신 `et-book`으로 바뀌었다. 동일 글꼴 바이트를 쓰더라도 편집 테마가 발행용 CSS의 서체명을 직접 가져오면 기존 편집기 계약이 달라졌다. 한 글꼴 소스에서 편집기 이름과 발행 이름을 각각 생성하게 하고 기존 Playground 중복 선언을 제거했다. 서체명 검사와 실제 WOFF 로딩·실패 경로를 함께 재검증했다. M203.

## E223 — 블로그 관리자 빌드가 호스트의 테마 URL을 파일로 해석

- P5.8. `pnpm --filter @lexical-tufte/blog-example... build`에서 Vite의 CSS 변환이 설계상 HTTP 경로인 `/theme/editor.css`를 빌드 파일로 열다가 ENOENT로 실패했다. 관리자 문서에서 링크로 로드하도록 변경했다. 이후 빌드와 실제 관리자 브라우저 경로에서 공유 스타일을 확인했다. M204.

## E224 — 새 블로그 초안의 Lexical 기본 필드 누락

- P5.8. Brave에서 새 초안을 저장한 뒤 편집기를 열자 `LEXICAL_IMPORT_LOSSY`로 거부됐다. 스키마에는 허용되는 축약 JSON이었지만 Lexical 재직렬화가 기본 방향·정렬·들여쓰기와 문단 텍스트 필드를 추가했다. 생성 시 Lexical이 쓰는 정본 필드를 명시하고 새 Figure에도 같은 원칙을 적용했다. UI 생성→편집→저장·재열기에서 확인했다. M205.

## E225 — 복구 목록의 입력을 정확한 이름으로 찾지 못함

- P5.8. Brave에서 복구본을 저장하고 목록을 읽은 뒤 자동 테스트가 선택 입력을 `Recovery copy` 이름으로 찾지 못했다. 해당 동적 select에 고정 접근성 이름을 부여하고 역순 목록에서 복구본의 리비전을 기준으로 선택했다. Brave·WebKit에서 복구본이 편집 화면에만 반영되고 서버 초안과 기존 공개본이 유지되는 것을 확인했다. M206.


## E226 — 편집 표면 접근성 이름과 스크롤 영역 누락

- P6.2. Brave의 axe에서 문서 입력에 `aria-input-field-name`, 모바일 편집 코드와 디버그 출력에 `scrollable-region-focusable` 위반이 검출됐다. 문서 입력에 이름을 지정하고 편집 전용 코드와 디버그 출력은 줄바꿈과 페이지 스크롤을 사용하도록 변경했다. 발행 코드의 공백과 레이아웃은 기존 HTML 왕복으로 보존을 검사했다. 재실행에서 대상 상태의 위반 0건 및 노트 키보드 동작을 확인했다. M207.

## E227 — 시각 검증의 HTTP fixture에서 한글 제목 깨짐

- P6.1. 반응형 테스트가 발행 HTML을 `text/html`로 제공해 브라우저가 UTF-8 한글 제목을 레거시 문자로 해석했다. 시각 증거에서 발견했다. 응답 헤더와 문서의 UTF-8 표시를 추가하고 실제 한국어 제목을 단언한다. 시각 캡처는 같은 시작 스크롤 위치에서 실행한다. M208.

## E228 — 어두운 편집기의 인라인 코드와 메뉴 대비 부족

- P6.2. 375px의 Brave에서 axe가 수동 확인으로 남긴 인라인 코드 46개는 밝은 배경 `#f0f2f5`에 밝은 글자 `#ddd`를 표시했다. 펼친 **Document Elements**에서도 상위 테마의 흰 버튼 배경이 남아 제목·코드·단축키 등 6개 대상에서 axe 위반이 발생했다. 어두운 테마의 인라인 코드와 메뉴 버튼 배경을 테마 색으로 지정하고 강조 표시 견본의 글자색을 조정했다. M209.
- 같은 Brave와 폭에서 재실행해 어두운 인라인 코드 대비 1.21:1 → 10.95:1, 밝은 대비 16.84:1과 메뉴 3개의 axe 위반 0건을 확인했다. 전체 수동 접근성 수락은 별도다.

## E229 — 브라우저의 ResizeObserver 알림 처리 중 Vite 오류 표시기 예외

- P6.1. Brave에서 `node playground/test-document-roundtrip.mjs` 실행 시 브라우저가 전달을 미룬 ResizeObserver 알림 뒤 Vite의 `ErrorOverlay.text`에서 `Cannot read properties of undefined (reading 'length')`가 발생했다. 오류의 스택을 수집해 upstream 진입점이 스택을 제공하지 않는 이벤트를 그대로 표시기에 넘긴 것을 확인했다. 표시기 입력의 메시지와 스택을 정규화하고 실제 예외 객체가 없는 해당 브라우저 알림을 표시기 경로에서 제외했다. 알림을 발생시킨 observer 자체는 특정하지 않았다. M210.
- 같은 Brave 왕복에서 해당 알림을 추가로 생성해 표시기와 페이지 예외가 생기지 않음을 확인했다. 별도 브라우저 검사에서 예외 객체가 있는 오류의 원본 메시지는 표시기에 표시됐다.

## E230 — 도구 모음 렌더 중 Lexical 갱신 커밋

- P6.1. Brave의 문서 왕복 진단에서 React가 `TufteToolbarMenus`를 렌더링하는 동안 `ToolbarContext`가 갱신된다고 보고했다. 렌더에서 호출한 기본 `editor.read`가 대기 중인 상태를 커밋하는 동작을 확인했다. 메뉴의 선택 조건을 계산할 때 커밋된 상태를 읽도록 변경했다. M211.
- Brave에서 메뉴 선택·편집·JSON 저장과 재열기·HTML 동일성 검사가 해당 React 경고 없이 통과했다.

## E231 — Playground 본문에서 Tab 탐색이 멈춤

- P6.2. Brave 375px에서 자동 포커스된 본문에서 Tab을 반복해도 `Tufte document`에 머물렀다. 기존 공용 목록 검사와 메뉴를 클릭해서 여는 axe 검사는 Playground 진입점의 포커스 경로를 거치지 않았다. 기본 Lexical `TabIndentationExtension`이 본문의 범위 선택에서도 Tab 기본 동작을 취소했다. 이 확장은 협업 편집기에서만 사용하고 Tufte 편집기는 기존 구조화 목록 명령으로 들여쓴다. M212.
- 같은 Brave에서 본문을 벗어나 메뉴에 도달했고 방향키 탐색과 Escape 복귀에 성공했다. 기존 목록 깊이·정본 검사는 375/1440px 모두 통과했다.

## E232 — 어두운 툴바의 펼치기 화살표가 검게 표시됨

- P6.2. 키보드로 펼친 메뉴의 Brave 캡처에서 어두운 툴바의 펼치기 화살표가 배경에 묻혔다. 아이콘의 `CanvasText` 색이 어두운 테마에서 밝게 바뀌고 기존 `invert(1)`이 이를 다시 검게 만들었다. 아이콘에 메뉴 글자색을 적용하고 중복 반전을 제거했다. M213.
- 수정 후 두 테마에서 화살표 대비 3:1 이상을 확인했고 어두운 메뉴 캡처의 화살표가 표시됐다.

## E233 — 좁은 메뉴에서 줄이 바뀌는 제목 견본의 줄 간격 부족

- P6.2. Brave 375px 캡처에서 **Section Heading (H2)**가 두 줄로 나뉠 때 고정된 항목 줄 높이가 Tufte 글자 크기보다 작았다. 부제목·섹션·하위 제목 견본의 줄 높이를 글자 크기에 맞춘 상대값으로 변경했다. M214.
- 수정 후 두 테마의 글자 크기와 줄 높이 검사가 통과했고 어두운 메뉴 재캡처에서 제목 두 줄의 간격을 확인했다.

## E234 — 격리한 출시 workspace에 TypeScript 공통 설정 누락

- P7.3. 첫 `pnpm release:dry-run`은 Changesets 버전을 생성했지만 `package:check`의 빌드가 `TS5083`으로 중단됐다. 임시 복사 목록에 루트 `tsconfig.base.json`이 빠져 있었다. 재현 명령의 zsh 래퍼도 예약 변수 `status`를 대입해 오류 출력을 가렸다. 공통 설정을 복사 목록에 추가하고 래퍼는 종료 코드를 별도 변수로 회수했다. 같은 명령에서 후보 tarball 8개를 검증했다. M215.

## E235 — Apple Silicon의 Changesets 터미널 크기 탐지 경고

- P7.3. 출력이 리디렉션된 첫 리허설에서 Changesets 2.29.8의 전이 의존성 `term-size`가 macOS 내장 실행 파일을 호출해 `Bad CPU type in executable`을 출력했다. 후보 버전 산출 자체는 통과했다. 로컬 리허설의 비대화형 출력에 `COLUMNS`와 `LINES` 기본값을 전달했고 동일 조건에서 경고가 재현되지 않았다. M216.

## E236 — 쇼케이스 ImageQuilt의 선언 폭이 원본과 다름

- P7.2. 서예 예제에 1080px를 적었지만 고정 PNG를 읽은 실제 폭은 1138px였다. 두 ImageQuilt의 원본 크기에 맞춰 표본 값을 정리했다. M217.
- Brave의 375/1440px와 두 테마에서 두 그림의 실제 크기가 HTML 속성과 일치했고 JSON 재열기 및 HTML 내보내기가 통과했다.

## E237 — Docker 빌드 컨텍스트에서 테마 목록 누락

- P8.2. 첫 clean build에서 `build-theme-styles.mjs`가 `fixtures/tufte/inventory.json`을 읽지 못해 ENOENT가 발생했다. 허용 목록과 Dockerfile 복사에 파일을 추가했고 관리자 번들에서 사용하는 Vite 경계 플러그인도 포함했다. 캐시 없는 Docker 빌드로 확인했다. M218.

## E238 — 읽기 전용 Compose 서비스의 환경 기반 secret 전달 거부

- P8.3. Compose 5.8.1의 `up --wait`가 읽기 전용 컨테이너에는 파일 기반 secret만 쓸 수 있다고 보고했다. 보호된 호스트 디렉터리의 파일을 마운트하는 방식으로 변경했고 UID 1000의 읽기, 인증, 읽기 전용 root에서의 실제 발행과 복원을 확인했다. M219.

## E239 — 런타임 이미지의 미사용 패키지에 대한 Trivy 검출

- 2026-12-26 P8.4. 갱신한 lockfile로 Colima arm64 이미지를 다시 빌드했다. 최신 로컬 Trivy DB의 최초 결과는 Debian High 54건(고유 17종)이었다. 수정 버전이 표시된 `login.defs`와 `passwd`의 설치 후보를 APT에서 확인하고 1:4.17.5-0+deb13u1로 고정했다. 같은 DB의 최종 검사에서 High 52건(고유 16종), Critical 0건, 전체 수정 버전 표시 0건을 확인했다. 런타임 Node 의존성과 secret 검출은 0건이다. M220·M222.

- 2026-12-26 P8.4. 직전 감사의 High 4건과 Moderate 3건에 대해 Playwright 1.55.1·html-validate 10.17.1 및 headless 경로의 happy-dom 21.0.4를 적용했다. 중간 감사에서 glob 14.0.0에 추가 권고가 나왔고 ws 8.22.0도 유지됐다. 영향 경로에 한정해 glob 14.0.9와 ws 8.23.0을 고정한 뒤 `pnpm audit --json`이 종료 코드 0과 모든 등급 0건을 반환했다. 이 결과의 대상은 현재 workspace다. 기존 Debian 이미지 검출은 별도 재점검한다. M220.

- P8.4 후속. 전체 workspace의 `pnpm audit --json`에서 Critical 1건(Vite 8.3.4, GHSA-p4f5-76q4-ffq7), High 5건 중 parse5 8.0.0(GHSA-wp8c-jm64-5g84)을 확인했다. 두 예제 Vite를 8.3.7, 문서 변환기의 parse5를 8.1.1로 맞추고 lockfile을 갱신했다. 같은 감사에서 두 항목이 사라졌다. High 4건과 Moderate 3건은 후속 확인 대상이다. M220.

- P8.4. 최초 Bookworm 이미지에서 npm 내장 tar와 브라우저 빌드용 의존성을 Trivy가 검출했다. React·편집기를 빌드 의존성으로 옮겼고 런타임 패키지 관리자와 기타 개발 파일을 제외했다. 고정 Trixie 베이스에 제공된 libc 및 libzstd 보안 수정도 반영했다. 최종 이미지의 앱 의존성 검출과 secret 검출은 각각 0건이며, Debian High 46건(고유 CVE 11종), Critical 0건을 기록했다. High의 수정 버전은 사용한 DB에서 확인되지 않았다. M220.
- 전체 workspace의 별도 감사 결과는 High 4건과 Moderate 4건이었다. Playwright·happy-dom·ws의 High는 최종 이미지의 Node 패키지 검사에서는 검출되지 않았다. 워크스페이스 의존성 개선은 추적 범위에 남겼다.

## E240 — 최소 런타임에서 이미지 검증 모듈 누락

- P8.5. 축소 이미지의 healthcheck가 실패했고 서버 로그에 `adapter-fs/dist/assets.js`의 `editor-ports/dist/index.js`를 찾지 못한 오류가 남았다. 서버가 실제 사용하는 이미지 유형 검증 모듈을 런타임에 복사했다. 새 이미지에서 healthcheck와 전체 Compose 복원 회귀가 통과했다. M221.

## E241 — Debian 스냅숏 서버의 인증서 검증 실패

- P8.4. Docker의 APT가 스냅숏 HTTPS 연결의 인증서를 거부했고 지정 버전을 찾지 못했다. 정확한 실패 조건은 Colima 내부 빌드에서 확인했고 인증서 경로의 원인은 특정하지 않았다. 기본 Debian 서명 저장소에서 수정 3개를 정확한 버전으로 설치하고 인덱스 갱신 오류를 빌드에 전파했다. 동일 컨테이너에서 설치·재시작·Trivy 재검사를 완료했다. M222.

## E242 — Docker 복원 안내가 백업 경로와 브라우저 출처를 잘못 상속

- P6.7·P7.4. 가이드 검토에서 백업 명령의 상대 경로는 저장소 루트에 초안·이미지가 든 아카이브를 만들었고, 복원 명령은 포트만 바꿔 기존 운영 출처 환경을 상속할 수 있었다. 실제 운영에서의 유출이나 실패는 확인하지 않았다. 백업을 저장소 밖 소유자 전용 경로에 쓰고 복원용 포트와 출처를 같은 서브셸에 지정했다. M223.

## E243 — Compose 테스트용 관리자 토큰 경로가 VM에 없음

2026-12-26 P8.4. `pnpm test:docker-blog`가 기동 단계에서 `bind source path does not exist`로 실패했다. macOS 기본 임시 경로와 홈 바로 아래의 시험 경로 모두 실패했다. Colima 프로필 설정과 `findmnt -t virtiofs`는 전용 디렉터리 한 곳만 읽기 전용 공유함을 보여 줬다. 홈 기본값 변경을 폐기하고 기존 TUFTE_BLOG_TEST_SECRET_DIR에 해당 경로를 지정했다. 미설정 조건에서 안내 문구와 실패 상태를 재확인하고 설정 후 같은 이미지로 복원까지 통과했다. M224.

## E244 — 조합 중 핸들을 누르면 드래그 시작 전에 한글이 확정되어 블록이 이동함

2026-12-26 P3.1.g/P6.8 · Brave에서 두벌식 ‘글’ 조합 중 아래로 이동 명령은 거부됐지만 첫 문단 핸들을 두 번째 문단 아래로 끌자 첫 문단이 바뀌었다. 수정 전 포인터 기록은 mousedown에서 isComposing=true, dragstart·drop·dragend에서 false였다. compositionend가 발생해 기존 드롭 시점 검사로 막을 수 없었다. 기존 합성 검사는 드래그가 시작된 다음 조합을 주입했다(E209/M190).

Tufte 핸들의 조합 중 mousedown 기본 동작을 차단했다. 같은 조건에서 mousedown만 발생하고 조합을 보존했다. 확정 후 이동·복제·삭제·이력과 JSON·HTML 왕복도 통과했다. M225 참조.

## E245 — Snap Docker 환경의 서비스 기동 실패

2026-12-26 P6.7·P7.4 시범 실행. ARM64 이미지의 Compose 기동이 unhealthy로 끝났다. 로그에 docker-entrypoint.sh 실행 권한 오류, 커널에 snap.docker.dockerd의 AppArmor 거부와 no new privs가 기록됐다. 동일 옵션에서 node 직접 실행도 거부됐다. 같은 이미지의 앱과 Node를 systemd에서 별도 실행해 HTTPS 상태 응답만 확인했다. Docker 실패는 미해결이며 사용자 요청으로 해당 호스트의 테스트 배치를 철거했다. M226.

## E246 — P6.7 Mac mini 비공개 HTTPS 접속

Mac mini Tailscale Serve에서 로컬 Vite가 외부 Host를 거부했다. 사용자 전용 프록시 적용 뒤에도 Brave 390×844에서 모듈 요청 2건이 502였고 편집기 대기가 18초 후 종료됐다. 프록시의 백엔드 연결을 20개로 제한하고 재사용하자 새 창 2회에서 한글 입력을 확인했다. 최초 502의 정확한 시스템 원인은 미확정이다. M227 참조.

## E247 — Playground 정적 빌드의 Lexical dist 누락

2026-12-27 P6.7. Playground의 vite build에서 Missing dist/Lexical.js가 발생했다. 기본 production 해석기가 빌드된 Lexical 패키지를 요구한다. 배치용 임시 설정으로 production 모드에서 고정된 overlay 소스를 직접 해석해 빌드했다. TW 오라클의 HTTPS 주소에서 Brave 편집을 확인했다. 기본 빌드 설정은 별도 과제다. M228.

## E248 — 백업 잔여 파일 검사 시점에 따른 실패

2026-12-27. pnpm check 중 packages/document/test/backup-cleanup.test.mjs의 crash leftovers 사례에서 임시 파일 하나를 기대했지만 빈 배열이 반환됐다. 생성 직후의 mtime과 밀리초 시계의 정밀도 차이가 원인일 수 있으나 최초 두 시각은 수집되지 않았다. 오래된 파일의 시각을 고정하고 최근 파일 사례는 그대로 두었다. 두 사례와 전체 check 통과. 제품 정리 로직은 변경하지 않았다. M229.

## E249 — 모바일 편집 메뉴 이름 숨김과 대비 부족

2026-12-27 P3.1.a·P6.2. Brave 320·375px에서 버튼에는 접근 가능한 이름이 있지만 화면에는 화살표만 남았다. Playground의 1100px 이하 display:none !important 규칙이 우선했다. 이름을 복구한 직후 36px 높이에서 글자가 잘렸고 tests/p6-accessibility-browser.mjs에서 밝은 테마 대비가 4.46으로 실패했다. 툴바 범위에서 표시, 자동 높이, --tufte-ink를 지정했다. 밝고 어두운 테마 검사 통과 후 320px 루트 글자 두 배에서 단어가 잘게 나뉘어 좁은 컨테이너에 한 열 배치를 추가했다. M230.

## E250 — 상단 메뉴 글자 잘림과 빠른 실행 검사 시점

2026-12-27 P3.1.a·P6.2. 1280px에서 상단 메뉴 글자가 20px 고정 높이로 잘렸다. TuftePlayground.css에서 높이를 자동으로 바꾸고 데스크톱 조작 글꼴을 본고딕 계열로 맞췄다. 기존 노트 아이콘 둘의 모양이 비슷해 숫자와 더하기 표시로 구분했다. M231.

Brave의 tests/playground-quick-actions-browser.mjs 초안에서 Link 실행 후 DOM 선택이 빈 문자열이었고 768px에서 첫 노트 삽입 후 문단 중앙을 클릭하자 Margin Note가 비활성 상태였다. URL 입력으로 포커스가 옮겨갈 수 있고 중앙 클릭의 실제 대상은 미확정이다. 배포 직후 원격 검사에서 선택 직후 Sidenote 비활성 단정도 한 차례 실패했다. 링크 대상과 본문 위치를 명시하고 비활성 상태를 기다리도록 수정했다. 로컬 및 TW 오라클 네 폭 통과. M231.

## E251 — 반응형 툴바의 줄 배치와 방향키 이동

2026-12-27 P3.1.a·P6.2. E249/M230·E250/M231 후속 검토. 새 배치 첫 검사에서 320px 화면의 280px 툴바가 288px 너비와 274px 높이를 사용하고 7개만 온전히 표시됐다. flex 줄 끝에 폭 0인 메뉴가 남았다. 모바일에 21열 격자를 적용해 아이콘 7개와 메뉴 3개를 분리했다. 수정 후 280px 내에 10개가 표시됐다. M232.

방향키 검사에서 첫 버튼 Undo에 포커스가 머물렀다. 기존 Lexical 이동기는 직계 자식만 찾아 새 래퍼의 버튼을 인식하지 못한다. 새 영역에서 보이는 활성 버튼의 좌표 순으로 포커스를 이동한다. Tab 검사가 첫 활성 명령과 실제 진입점을 동일시해 실패하여 tabindex 0인 활성 진입점이 한 개이고 Tab으로 도달하는지 확인하도록 수정했다. 로컬 네 폭에서 좌우 이동과 접근성 검사 통과. M232.

## E252 — 메뉴·대화상자 선택자 충돌과 검사 환경

2026-12-27 P3.1.a. Insert 메뉴와 대화상자 버튼이 같은 이름이라 test-document-roundtrip에서 두 요소가 검색됐다. 선택 범위를 대화상자·메뉴·툴바별로 한정했다. test-block-operations에서 제목에서 문단으로 이동한 직후 이전 이름을 읽었고, 컨텍스트 메뉴가 보인 직후 키를 누르면 본문이 포커스를 유지했다. 표시 이름과 포커스가 바뀔 때까지 기다린 뒤 재검사했다. 두 검사 통과. 정적 미리보기의 업로드 POST는 501이었다. 업로드 처리기가 있는 Vite에서 test-asset-upload 통과. 병렬 실행 중 test-json-rejection의 최초 Save JSON 대기가 8초를 초과했다. 단독 실행은 통과했고 최초 지연 원인은 미확정이다. M233.

## E253 — Tufte 전용 서식의 입력 및 발행 범위

2026-12-27 P2.3.d·P3.1.a. 이전 검토에서 Brave의 밑줄 버튼과 ~~abc~~, ==abc== 입력이 각각 u, s, mark로 발행됐다. 일반 Markdown 변환기와 메뉴·단축키·HTML 파서·렌더러가 다른 허용 범위를 사용했다. 기존 JSON 스키마의 읽기 범위를 보존하고 새 입력과 발행의 허용 범위를 분리했다. M234.

첫 빌드에서 format이 없는 JsonNode에 접근해 TS2339가 발생했다. 필드 존재 여부를 먼저 검사한다. pnpm check의 기존 임의 정렬·일반 서식 성공 기대를 새 거부 정책으로 갱신했다. 거부 시 HTML이 null인데 문자열 검사를 호출한 오류는 null과 진단 경로 확인으로 고쳤다. 실제 레거시 사례는 JSON 원본의 textFormat 캐시까지 일치시켰다. format만 바꾼 비일관 입력은 기존 무손실 재열기 검사에서 거부됐다. 호환되지 않는 문서가 무조건 열리는 것은 아니다. pnpm check, HTML 가져오기 검사, test-tufte-policy, test-document-roundtrip 통과.

## E254 — 선택과 자동 복구 검사의 불안정한 대상

2026-12-27 P3.1.b·P6.2. test-floating-toolbar에서 New Thought로 감싼 영역 안에 노트를 삽입하려다 버튼 대기가 종료됐다. 노트 삽입 대상과 새 서식 적용 문단을 분리했다. tests/text-format-browser에서 링크 양쪽 방향키로 이동한 뒤 링크 밖에 문자열이 삽입됐다. 텍스트 노드 내부 위치를 지정해 본문·노트·링크의 허용 서식 조합과 저장을 검사했다. test-draft-recovery의 첫 번째 복구본에서 충돌 문구가 보이지 않았다. 자동 저장으로 정렬이 바뀔 가능성이 있으므로 최초 복구본 키를 명시했다. 최초 선택 항목은 미확인이다. 세 검사 통과. M235.

## E255 — 검색 결과 바꾸기와 모바일 링크 편집

2026-12-27 P3.1.a·P6.2. test-writing-tools에서 마지막 검색 결과를 바꾼 뒤 편집 본문이 포커스를 가져가 Escape로 검색창이 닫히지 않았다. 검색 패널에서 시작한 교체 명령이 본문이나 body로 포커스를 넘기면 열린 패널로 복귀한다. 375px에서 링크 창의 x 30px, 폭 363px로 오른쪽 18px가 벗어났다. Floating UI size로 스크롤 영역의 가용 폭을 적용했다. 기존 개발자 도구 버튼이 모바일 하단 내용과 겹쳐 Tufte 모드에서 제외했다. 네 폭에서 검색·바꾸기·Escape, 링크 수정·해제와 창 경계 검사를 통과했다. M236.

## E256 — 신규 테스트 파일의 끝 빈 줄 누락 검사

2026-12-27 P6.2. 기존 git diff --check 통과 후 새 파일을 추가하자 git diff --cached --check에서 playground/test-writing-tools.mjs:69와 tests/playground-quick-actions-browser.mjs:140에 new blank line at EOF가 나왔다. 추적 전 파일은 기존 검사 범위 밖이었다. 끝 개행 하나만 남긴 뒤 두 파일의 node --check와 스테이징 검사 통과. M237.

## E257 — 보호된 서버 디렉터리의 용량 확인

2026-12-27 P6.7. 일반 사용자 셸에서 sudo du -sh /var/lib/lexical-tufte/* 실행 시 별표가 그대로 전달되어 No such file or directory가 출력됐다. 상위 경로는 0700으로 정상 보호되고 있었다. sudo find와 명시적인 blog, uploads 경로의 du에서 각각 12K, 520K를 확인했다. 서비스 권한은 유지했다. M238.

## E258 — P7.4 발행본 선택의 레이블 일치 실패

2026-12-27. TW 오라클에서 `node tests/p74-hosted-blog-browser.mjs` 첫 실행 중 리비전 3·세대 3의 비공개 전환까지 통과했다. 이어서 `getByLabel('Publication snapshot', {exact:true}).selectOption(...)`이 30초 후 TimeoutError로 중단됐다. 첫 발행본을 선택할 것으로 기대했으나 복원 요청은 발생하지 않았다. 같은 글을 다시 열어 옵션이 두 개 있는 선택 목록에서 정확한 레이블 검색은 0개, combobox 역할과 접근 가능한 이름 검색은 1개로 확인했다. M239로 선택기를 수정해 해당 글 복원과 정리를 마치고 새 글로 전 과정 통과. 제품의 복원 오류는 관찰되지 않았다.

## E272 — Portable release regression checks

P5 · M253. The library rename left an old type import in BlogWriter. The reference picker inferred Element instead of HTMLButtonElement. Both failed compilation and were fixed before browser checks. The file control test raced the initial catalog load. It now waits for an actionable input. The backup compatibility test chose the first filename when two snapshots shared a timestamp. It now checks the newly created archive. Rechecked with pnpm check, the writer build, media and image browser tests, and five legacy backup tests.

## E273 — Inconsistent menu surfaces and selection actions

P3 · M254. A white item background and article-scale title previews broke the paper menu. A short viewport clipped Insert. Link selections hid text formatting and an existing span could not be restyled in part. Use toolbar sizing, viewport-aware menus and a range toolbar that preserves the link and neighboring text. The asset collection select also needed the same sizing as search.

## E274 — Stale packaging and browser checks

P6 · M255. The consumer expected six inline actions after the registry changed to four. Alignment is retained by native HTML but deliberately rejected in publication. List and quotation keyboard checks could run before the selected text was reconciled. Check exact action IDs, explicit profile diagnostics and settled caret positions. All eight package checks and targeted browser cases passed locally.

## E275 — Completion moved the caret past the following sentence

P3 / P5 · M256. The host completion browser fixture inserted four references at the start of a Korean heading. Typing after the first link appended text after the existing heading. Lexical selects the end of a following text sibling by default. Selecting offset zero explicitly keeps the suffix after the caret. The host test now checks the original suffix and each typed separator. The library test waits for the initial catalog load before testing Escape because closing is disabled during that request.

## E276 — Post navigation and media focus

At phone width the dialog inherited a full-width close action. Scope the mobile rule to the dialog and use the editor focus color. Media checks also matched the link inspector, so they now inspect editable content. Verified at 375 and 1280 pixels and reran media publishing. See M257.

## E277 — Figure credit alignment

The original caption float displaced a 1280px reader fixture by 370px. The simple editor also left the credit inline. New credits use figure margin notes and captions stay in flow. Both variants passed tests/commons-browser.mjs at 375 and 1280px including publication and reopening. See M258.

## E278 — Delayed controlled input

The standalone WebKit typing test sometimes saved only the first two letters of Hello world. Reopening an older React echo can overwrite subsequent input. Track emitted snapshots until acknowledged and test reload without slowing down keystrokes. Two WebKit passes and a Chromium pass succeeded. See M259.

## E280 — Optional AI paragraph editor and focus after rejection

P3.1.e, 2027-01-02. The initial editor-react typecheck reported TS2345 when the shortcut used a translated string for a literal command. The prefix now comes from the literal set. In tests/ai-edit-browser.mjs the 375px WebKit rejection check timed out waiting for focus after 4.5 s. A frame callback could run before the controlled surface became editable. Focus now returns after the editable effect, including native focus on the contenteditable. Retest passed at 1280px and 375px. M260.

## E281 — Local WebKit protocol mismatch

An initial WebKit launch with Playwright 1.55.1 and cached WebKit 2413 stalled during newPage and reported Emulation.setAuthCredentials after cleanup. Matching the Playwright installation to the cached browser revision allowed the page and both browser runs to complete. M261.

## E282 — Offline demo dependency check matched a selector

On 2027-01-02 node scripts/build-ai-demo.mjs stopped with Unexpected external demo dependency. A substring search found the optional endpoint selector in the bundled JS. The guard now checks for a meta element, and the offline file disallows connections via CSP. Chromium and WebKit opened the local file offline and approved a simulated proposal without HTTP requests. M262.

## E283 — 교재의 미연결 안내 테스트

2027-01-02. 교재 교정기에서 AI를 연결하지 않고 요청했을 때 기존 테스트가 Codex 로그인 문구를 기대했다. 제공자를 선택하도록 안내가 바뀌어 테스트가 실패했다. 교재 editor/review.test.mjs에서 공통 설정으로 안내하는 문구를 검사하도록 바꾸고 교재 테스트 23건을 통과했다. M263.

## E284 — WebKit에서 제공자 선택 칸의 터치 높이

2027-01-02. 375px WebKit에서 운영체제 기본 select 모양이 min-height를 무시해 44px 높이 검사가 실패했다. ai.css에서 이 설정 칸만 기본 외형을 해제하고 펼침 표시를 그렸다. 모의 요청과 로그인 확인을 설치본과 교정기 양쪽에서 반복해 통과했다. M264.

## E285 — 공통 메뉴 포털의 타입 의존성

M265. 최초 빌드에서 React DOM 타입과 툴바 초점 대상의 타입 단언이 실패했다. 포털은 호스트에 두고 기본 편집기는 renderToolbar를 제공하며 isSameNode로 대상을 확인한다. 패키지 빌드와 강의 호스트의 키보드 검사를 통과했다.
