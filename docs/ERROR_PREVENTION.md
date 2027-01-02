# 재발 방지 대책 및 정기 점검

[AGENTS.md의 로컬 회귀 검증과 오류 리뷰](../AGENTS.md#로컬-회귀-검증과-오류-리뷰)에 따라 새 대책을 연결하고 검증한다.

- **M-ID와 관련 [E-ID](ERROR_LOG.md)** — 어떤 증상이나 조건의 재발을 검출해야 하는지 명시한다.
- **이행 위치와 통과 기준** — 코드·테스트·실행 절차의 경로, 실행 명령과 기대 결과를 남긴다. 자동화할 수 없는 경우 수동 재현 절차와 통과 기준을 남긴다.
- **효과 검증** — 원래 실패를 검출한 근거와 같은 사례의 수정 후 결과를 연결한다. [반복 실행 절차](REGRESSION_REVIEW.ko.md)에 따라 등록 검사를 실행하거나 재현 가능한 수동 절차를 남긴다.
- **리뷰 기록** — 작업 시작·완료, P단계 전환, 같은 오류의 재발 때 해당 대책과 실제 검증 결과를 대조한다. 재발 시 이전 대책이 놓친 조건, 보강한 부분, 남은 제한과 다음 점검을 기록한다.

## M131 — 추출 컴포넌트의 호출자 전수 조사·공유 명령 경계 (E148, 명시한 실행 범위 검증, 2026-11-11)

- 함수나 effect를 공유 패키지로 옮길 때에는 이관한 블록의 본문뿐 아니라 **원본 파일 전체의 외부 호출 지점**과 명령 등록/해제·UI 버튼·테스트 fixture를 검색한다. 정의가 사라진 함수 이름이 예제에 남아 있으면 정적 동일성을 통과로 보지 않는다.
- Lexical에서 키보드 및 버튼이 같은 동작을 수행해야 하면 공유 `createCommand`/ `registerCommand` 경계로 합치고, 두 경로를 브라우저에서 별도 수락한다. 원본 예제 안에 작동이 동일한 래퍼 함수를 복제해 임시로 통과시키지 않는다.
- `pnpm check` → `pnpm package:check` → `pnpm test:note-interactions` → `pnpm test:browser` 순서로 실제 실행하며, 실패 시 기록·수정·재실행을 구분한다. GitHub 코드 비교 및 정적 텍스트 검사는 TypeScript 컴파일과 실제 브라우저 동작을 대신하지 않는다.
- 다음 노트/본문 버튼과 Alt+ArrowDown/Escape, 제어형 두 편집기의 콜백/readonly를 함께 검증한다. 실제 실행 증거를 남기기 전에는 E148을 완료/종료로 바꾸지 않는다.


## M123 — 인라인 구조 삭제의 실제 History 경계

- E133: HISTORY_PUSH_TAG만으로 한 Undo가 보장된다고 가정하지 않는다. Lexical History의 single unchanged text heuristic과 실제 UI selection/reconciliation에서 구조 삭제가 merge되는지 확인한다.
- cite 삭제의 부모는 공개 $copyNode로 metadata를 보존해 교체하고 남은 자식·note identity와 caret을 유지한다. 라이브러리 private history stack을 제품 코드에서 수정하지 않는다. removed leaf markDirty로 headless만 통과시키는 우회는 사용하지 않는다.
- cite-only/author+cite/section-footer, 빈 quote 방지, 인접 section 불변성, 한 Undo/Redo와 canonical 저장/재열기·순수 발행,1440/375px 실제 UI를 함께 검사한다.
- 유효 변경의 caret 비교는 anchor/focus/format/style 의미를 비교한다. 내부 dirty/cache 상태가 동일해야 한다는 가정은 하지 않는다. 거부 명령은 전체 문서·선택·빈 history를 별도 검사한다.
- 시작 시 M122와 M117–M121을 검토했다. 첫 browser 호출에서 선행 build의 완료 출력을 회수하지 않은 절차 문제를 확인해, 최종 검증은 check 성공 후 browser→package를 &&로 연결했다. 이전 실행을 최종 증거로 재사용하지 않는다. 다음 점검은 C1.b epigraph 항목 관리다.


## M122 — 정의목록 그룹의 모든 명령에 동일한 경계 적용

2026-10-31 종료: E132의 공유 그룹 경계와 현재 block canonical type 검사를 적용해 check501·정의목록 두 폭·publication/contextual·package5개를 통과했다. [수락/제한](archive/VERIFICATION_DEFINITION_LIST_2026-10-31.ko.md). 두 오류 문서의 기록/상태를 재대조했고 과거 main/환경/실기기 범위를 현재 결과로 덮지 않았다. 다음 점검은 P2.2.c.1 시작/완료다. CI 생략.

- E132: append/move/remove의 top-level section·one-or-more dt→one dd·선택 주체 조건을 공유한다. malformed/outside-section·범위/조합/note의 무변경 진단을 별도 검사한다.
- 삽입 허용 검사는 목표 노드의 상수가 아니라 현재 section block의 canonical type을 대조한다. metadata runtime alias와 wire type을 혼동하지 않고 잘못된 직접 text/미지원 블록에서 진단·무변경을 검사한다.
- 여러 용어가 한 설명을 공유하는 그룹은 한 단위로 이동/삭제하고 note ID를 유지한다. canonical 저장/DOM 재열기 및 native HTML과 순수 renderer의 dl/dt/dd 순서·내용을 비교한다. 범용 HTML import와 단순 HTML 발행을 혼동하지 않는다.
- 시작 시 E090/M084·M117–M121의 그룹 이동/실제 DOM/준비 게이트를 점검했다. 종료 결과와 다음 P2.2.c 점검은 정의목록 보고서에 연결한다. CI 생략.

## M121 — 탐색 이벤트와 애플리케이션 준비를 분리

2026-10-31 K5 종료: E131의 명시적 editor readiness 수정 후 독립 재실행 통과. M117–M120 및 과거 오류/현재 범위를 대조하고 deep JSON의 DOM 재조정 후 비교까지 보강했다. 최종 unit483·package5·Python16/HTTP, browser35/36 및 공식6폭 pixel차이0. 보류 자산1실패와 load 지연 리소스 미확정/OS IME 한계는 유지한다. [수락 행렬](archive/VERIFICATION_LIST_ACCEPTANCE_2026-10-31.ko.md). 다음 점검은 P2.2.b.3 시작/완료다. CI 생략.

- E131: 편집기 동작 회귀는 domcontentloaded 이후 실제 editor DOM과 복원 상태를 명시적으로 대기한다. 전체 load 이벤트가 편집 준비의 유일한 증거가 되지 않게 한다. 이미지/font 픽셀 검증은 해당 visual 테스트의 decode/font-ready 게이트를 유지한다.
- 최초 실패 로그와 재실행을 따로 남기고 file timeout/locator timeout/navigation timeout을 구분한다. 원인 미확정 환경 지연을 제품 데이터 손실로 단정하거나 전체 통과로 숨기지 않는다. 시작/종료에 M117–M120과 기존 보류 자산 범위를 점검하며 다음 P2.2.b.3에서 재검토한다. CI 생략.

## M120 — 거부 반환값과 실제 포커스 이동을 함께 검사

2026-10-31 종료: check475·집중10·포커스/목록1440/375px·contextual UI·package5개 통과. E130의 재현 선택 및 실제 focus/문서 보존을 검증했다. [실행 보고서](archive/VERIFICATION_TAB_FOCUS_2026-10-31.ko.md). 관련 기존 M117–M119/M088/M004를 다시 대조하고 전체 전수·OS IME·자산 한계는 유지했다. 다음 점검은 K5 시작·완료다.

- E130: false/preventDefault 미호출만으로 기본 탐색 보존을 완료 처리하지 않는다. 실제 browser에서 editor 앞/뒤 focus 대상을 두고 Tab/Shift+Tab의 activeElement와 문서 무변경을 함께 검사한다.
- 컨테이너·첫 항목·깊이20 등 fixture가 의도한 논리 선택인지 anchor key/type을 검사한다. selectStart()가 자손으로 내려가는 동작과 element 선택을 구분한다. no-op 구조 컨테이너는 keyboard 위임/toolbar 진단으로 분리한다.
- 깊이19→20→19의 정본 JSON/노트 보존, 깊이20 추가 변경 거부와 toolbar 진단, 외부 버튼 및 컨텍스트 메뉴 탐색을 각각 검사한다. 시작 시 M117–M119/M088/M004를 검토했다. 종료 실행과 다음 K5 점검은 K4 보고서에 연결한다. CI 생략.

## M119 — 위임 반환값과 실제 Backspace 결과를 분리

2026-10-31 종료: check465·package5·목록 두 폭과 note browser3개 통과. 실제 첫 항목 해제 누락을 수정하고 nested payload의 문단 변환은 진단 거부했다. 기존 위임 테스트를 문자 내부와 시작 경계로 나눴다. [실행 결과](archive/VERIFICATION_BACKSPACE_2026-10-31.ko.md). 시작에 검토한 관련 기록을 종료 시 다시 대조했고 이전 전체 pixel·자산·OS IME 한계를 유지한다. 다음 점검은 K4 및 K5 시작·완료다.

- E129: registerRichText가 true를 반환하거나 headless 병합이 성공해도 실제 첫 항목 문단 해제가 된다고 가정하지 않는다. browser에서 문자 삭제·항목 병합·첫 항목 해제·중첩 outdent를 각각 검사한다.
- 각 동작의 전체 JSON을 Undo/Redo 전후 비교하고 저장·재열기 및 순수 발행을 확인한다. ul/ol 노트 ID·payload 보존은 별도 단위로 검사한다. 실제 DOM 선택 API가 필요한 native 삭제를 headless 전역/window mock으로 우회하지 않는다.
- 시작 시 E127/M117·E128/M118·E097/M088·M004를 검토했다. 종료 시 실행 보고서에 성공/미검증 범위를 연결하고 K3의 나머지 노트·범위·조합/키보드 행렬은 증거 전 완료 처리하지 않는다. CI 생략.

## 2026-10-27 목록 K1·K2 종료 점검

E127/M117·E128/M118, E097/M088 재발과 M004/M113 절차를 코드·실제 RichText 단위·모바일/데스크톱 UI·발행 검사에 반영했다. 두 문서의 전체 기록/상태를 재점검했다. 최종 check458·package5·목록1440/375px 통과, 전체 browser34/35 및 공식6폭 pixel차이0. 마지막 checklist guard 이후 집중 재검증과 이전 전수 범위를 [보고서](archive/VERIFICATION_LIST_KEYBOARD_2026-10-27.ko.md)에 분리했다. 일반 혼합 부모 outdent는 구현 완료로 바꾸지 않고 진단 거부, K3/K4/K5는 남긴다. 다음 점검: K3 일반 병합/해제 및 K4 깊이·focus 경계 시작·완료. CI 생략.

## M118 — 목록 JSON의 파생 깊이와 발행 서식을 구분

- E128: headless 수제 fixture만 사용하지 말고 실제 GUI에서 중첩→Enter→Undo/Redo→저장/재열기한 JSON을 순수 renderer에 전달한다. listitem.indent는 구조 깊이와 일치하는 값만 허용하며 다른 nonzero indent의 거부를 유지한다.
- E097 재발: 중첩을 생성하는 테스트에서 descendant UL의 last()를 외부 목록 참조로 재사용하지 않는다. section과 직접 자식 목록을 고정한다. 빈 편집 노드의 BR은 textContent 및 canonical children으로 검사하고 innerText의 줄바꿈을 내용 손실로 해석하지 않는다.
- 완료 점검은 최종 실행 결과와 LIST_KEYBOARD_P22B2.ko.md에 연결한다. 다음 점검은 K2 나머지 경계·K3 및 목록 발행 범위 확대 시다. CI 없음.

## M117 — 목록 이동은 선택 항목뿐 아니라 제거 가능한 조상까지 검사

- E127: setIndent 같은 구조 변경 API의 입력 전제와 제거 조상을 고정 버전 소스에서 확인한다. Text+list 혼합 부모와 list-only wrapper를 별도로 검사하고 부모 텍스트·노트 ID·앞뒤 형제·선택·저장 상태를 함께 비교한다.
- headless의 가짜 fallback만으로 우선순위를 증명하지 않는다. 실제 registerRichText를 앞/뒤로 등록한 ul/ol 회귀와 실제 브라우저 키 입력을 함께 사용한다. ListPlugin을 호스트에 암묵적으로 추가하지 않는다.
- 같은 구조 변경 API를 직접 부르는 toolbar뿐 아니라 Enter/Backspace→기본 RichText→노드 메서드의 간접 경로도 조사한다. 특히 혼합 부모의 시작 Backspace는 부모 노트가 사라지지 않는지 별도 회귀한다.
- 손실 가능성이 있는 일반 outdent는 명시적 진단과 무변경 거부, Tab은 preventDefault 전에 지원 여부를 확인한다. 빈 항목 Enter의 지원 경로는 꼬리 목록과 조상 payload 보존을 검사한다.
- 시작 시 E096/M089, E091/M085, E004/E005/M004, E124/M113을 점검했다. 다음 점검은 이번 실행 종료와 K3/일반 목록 명령 확대 시다. CI 생략.

## 2026-10-25 전체 회귀 재실행 점검

기준 `25d8995`: check425·package5·Python16/HTTP·제안 모델12그룹 통과. browser34/35통과(보류 자산 등록1실패, 파일timeout·skip0), 공식6폭 mask 밖 pixel차이0. E004는 공식 설치기 fallback으로 완화, M004의 설치 완료→기본 shell smoke→전체 회귀를 적용해 E005 재발 없음. E124/M113의 동일 venv 지정 적용. 두 오류 문서 전체 기록·상태를 재점검했고 미구현 자산/OS IME 등의 제한은 유지한다. [실행 보고서](archive/VERIFICATION_RETEST_2026-10-25.ko.md). 다음 기능 작업 시작·완료 및 환경 변경 시 재점검. CI 생략.



## 2026-10-24 E004/E005 재발 후 전체 기록 점검 및 M004 보강

두 문서의 전체 기록/상태를 점검했다. 기존 단위·브라우저 결과가 이전 환경의 open/mitigated 범위를 일괄 해결하지 않도록 과거 이력은 유지한다. E004 설치기 fallback 성공과 E005 실행 경로 실패를 구분했고, E124/M113에 따라 pytest와 HTTP에 같은 venv를 지정했다. check425·package5·Python16/HTTP·모델12그룹 통과, browser34/35통과(보류 자산1실패, 파일timeout·skip0), 공식6폭 pixel·note-dom 통과. [실행 보고서](archive/VERIFICATION_REMAINING_TESTS_2026-10-24.ko.md). CI 생략.

M004의 **기본 shell** 원칙을 실제 실행 순서로 강화한다. 브라우저 캐시 부재 시 `pnpm exec playwright install chromium --only-shell` 같은 고정 설치기의 shell 설치 결과를 먼저 회수한다. `CHROMIUM_PATH`를 임의 일반 Chrome으로 지정해 부재를 우회하지 않는다. 기본 경로의 `node tests/full-page-pixel-parity-browser.mjs` smoke가 성공한 뒤 전체 browser 파일을 실행한다. 이번에는 기본 shell smoke와35파일 실행으로 이 순서를 확인했다. 다운로드 fallback은 공식 설치기에 맡기고 ZIP 실패와 launch 실패를 각각 기록한다. 실패한 빌드 산출물 사용·CI 실행·권한 변경은 하지 않는다.

다음 점검은 P2.2.b.2 시작/완료 또는 브라우저 환경 변경 시다. 보류된 자산 등록 테스트 실패를 skip이나 기대값 완화로 가리지 않는다.

## 2026-10-23 P2.2.b.1 시작·종료 점검

E120/E123/E125와 M114/M115를 시작 시 확인하고, JSON만 보존된 상태를 HTML 왕복 완료로 해석하지 않도록 E126/M116을 추가했다. P2.2.b.1의 명시된 지원/거부 범위만 완료 체크하며 P2.2.b·F03/F05 전체와 P2.4/P6는 유지한다. 다음 점검은 P2.2.b.2 목록/키보드 경계 작업 시작·완료 시점이다. CI 생략.

## M116 — 기본값 밖의 HTML·IME·거부 상태를 함께 검증

- E126: 같은 입력을 JSON→native HTML→Lexical 및 JSON→publisher HTML→Lexical 양쪽으로 왕복한다. kind 기본값 외에 링크 URL·bold/code·dir·정렬을 실제 DOM 환경에서 확인한다. 단순 태그 존재나 JSON 왕복만으로 HTML 보존을 완료 처리하지 않는다.
- 인식된 Tufte span의 unknown 속성과 CSS를 검사한다. CSSOM은 잘못된 선언/중복을 생략할 수 있으므로 raw style 문법과 구조화된 값 모두 검증하고 변환 완료 후에만 기존 트리를 교체한다. malformed12종의 기존 상태 보존 회귀를 유지한다.
- wrap/kind/unwrap의 composition guard는 공개 $setCompositionKey 경로로 검사한다. 실제 UI에서는 CDP 한글 조합·취소와 모바일/데스크톱 history·키보드 Space를 실행한다. CDP를 실기기 OS IME/스크린리더 검증으로 확대 해석하지 않는다.

## 2026-10-23 원본 대조 수정 종료 점검

E120/E123 해결과 E125 테스트 오류를 점검했다. E117/E120/E123 제목의 오래된 미해결 표시를 수정하고 현재 실행 범위를 연결했다. E119의 이름 오류 재발은 문서 권고만으로 막히지 않아 활성 소스 audit에 검출 규칙을 추가했고181파일에서 통과했다. 다음 점검은 다음 P2 편집 기능 착수·완료 및 P단계 전환 시다. 보류 자산 UI1개 실패, 실제 외부 iframe 재생·미구현 GUI 기능은 미완료로 유지한다. CI 생략.

## M114 — 파생 편집 상태와 레이아웃 의미를 명시

- E123: rich node를 headless에서만 왕복하지 말고 DOM 부착·재조정·JSON 검사·실제 편집·Undo/Redo·저장/재열기를 확인한다. 텍스트가 링크/span 안에만 있는 경우와 텍스트 없는 이미지 노트를 함께 검사한다. 텍스트 자손에서 계산 가능한 노트 서식은 저장하지 않고 텍스트 없는 노트의 insertion format은 유지한다.
- E120: 원본 고정 padding 레이아웃과 임의 실측 aspect ratio를 하나의 값으로 혼동하지 않는다. layout:'tufte'를 문서·validator·Lexical·publisher·HTML export에 전달하고 불가능한 비율 조합은 거부한다. 원본 geometry/pixel과 기존 CSP 비율 회귀를 모두 실행한다.

## M115 — dormant assertion과 반복된 계약 오류를 실행 절차로 방지

- E125: normalized 값을 비교할 때 동일 함수를 양쪽에 적용한다. 객체 불변성은 비교 대상 자체의 사전 snapshot을 사용하고, 별도 객체의 JSON 속성 순서를 변경 증거로 해석하지 않는다.
- E119/E125: scripts/check-concrete-note-types.mjs가 활성 코드/fixture/tests의 구형 marginnote 접근성 이름도 검출하도록 확장했다. 전체 검색과 audit 후 실제 DOM의 이름·노트 개수·연결 관계 검사를 유지한다.
- 앞선 실패가 해결되면 그 뒤 assertion까지 반드시 재실행한다. 중간 gate 통과로 전체 검증을 완료 처리하지 않는다. exact pixel gate는 단일 검증 iframe mask와 명시한 원본 코드 예제 현대화만 허용하며 수치를 보고서 JSON에 남긴다.

## 2026-10-23 E117 수정 종료 점검

E117/M108과 E114/M105 실행 회귀 통과, M109 시간 제한 유지·package 소비 완료. E120 및 새 E123은 미해결이다. 기존 오류와 대책을 대조해 M111–M113을 추가하고 저장 경계·브라우저 selector·Python 실행 절차에 반영했다. 다음 점검은 E123 최소 React 재현 또는 iframe DOM 수정의 시작/완료 시점이다. CI 생략.

## M111 — runtime registry와 canonical wire를 별도 검증

- E117/E121: runtime type당 klass 하나를 유지하고 core factory와 metadata factory를 각각 실행한다. canonical type 목록만 중복 제거해 registry 안전성을 증명하지 않는다. 새 회귀는 실제 TUFTE_NODES 클래스 type의 고유성도 검사한다.
- 저장 schema/golden을 바꾸지 않는 명시적 adapter를 사용한다. raw runtime snapshot과 canonical 문서를 혼동하지 않도록 README·호스트 계약을 제공하고 저장/복구/JSON 출력 호출부를 검색한다.
- 내부 타입 이름만 변환하며 unknown field/HostAsset/HostLink payload를 삭제·rewrite하지 않는다. bridge의 전체 필드 손실 비교, 입력 불변성, v1/v2 왕복 및 tarball 선언 소비를 함께 검증한다.

## M112 — 테스트 준비 가정과 실제 상태 drift를 구분

- E122/E123: 반복 이름은 exact role로 지정한다. 닫힌 details 안의 폼은 summary를 연 뒤 읽는다. HTML boolean attribute는 truthiness가 아니라 존재 여부로 검사한다.
- fixture에는 실제 원본에서 읽은 속성과 현재 Lexical의 필수 기본값만 넣는다. 공식 내용과 무관한 root 기본값 제거를 이유로 다른 필드/원본 DOM/픽셀 수락을 완화하지 않는다.
- React가 추가한 서식 상태는 headless 성공만으로 정상 처리하지 않는다. raw/inspect/save 단계의 최초 drift를 좁히고, 원인이 확인될 때까지 실패를 유지한다.

## M113 — 같은 실행 환경과 검증된 patch 컨텍스트

- E121/E124: pytest와 HTTP child의 Python interpreter를 명시적으로 맞춘다(RECOVERY_PYTHON). venv 설치 성공을 시스템 Python의 패키지 존재로 해석하지 않는다. 실행 파일이 없을 때 자식 프로세스 오류를 회수하고 임시 DB를 지운 다음, 가상환경 지정 방법을 출력하는지 검증한다.
- patch는 현재 파일의 실제 헤더/내용과 절대 경로를 확인해 적용한다. 거부된 patch는 미적용으로 기록하고 상태를 확인한 뒤 재적용한다. build 실패 시 후속 browser를 실행하지 않는다.

## 2026-10-23 remediation 실행 종료 점검

E109/M100의 오래된 accessible-name 오류가 섹션 테스트에 재발해 E119/M110을 추가했다. E114는 bridge timeout으로 미검증, E115/E116은 document57개와 build/typecheck로 검증했다. E117/E120 및 자산 미구현은 미해결로 유지한다. 다음 점검은 노드 등록 설계 수정 직후이며, 기본 paragraph 생성→command→v1/v2 왕복→React mount→전체 브라우저 순서다. CI는 실행하지 않는다.

## M107 — 좁혀진 입력은 중첩 순회 전에 안전하게 캡처

- E116: unknown 객체의 타입 가드를 통과한 필드를 closure에서 참조할 때 안정적인 지역 상수를 사용한다. 빌드 성공 전 후속 브라우저 실행 금지. 실제 전체 build/typecheck 및 validator 회귀로 확인.

## M108 — registry의 type·klass·replacement 경로를 함께 검증

- E117: 노드 getType 중복과 withKlass 경로의 순환 가능성을 점검한다. 단순 importJSON 성공은 기본 factory/transform 호환성의 증거가 아니다.
- 기본 $createParagraphNode/$createQuoteNode, 교체 생성자, command, 등록 transform, JSON 저장/재열기, HostLink/HostAsset 보존 및 React mount를 작은 회귀부터 검증한다. wire type 변경은 schema/bridge 호환성 결정을 분리하고 암묵적으로 적용하지 않는다.

## M109 — 장시간 대기는 실패로 회수하고 후속 검증을 분리

- E118: packed consumer에 JS15초/tsc30초 실행 제한을 실제 반영했다. 임의의 성공 처리나 retry로 숨기지 않는다. 제한이 느린 환경에서 부족한지 판단할 때는 실행 단계 로그와 별도 재현 증거를 먼저 확보한다.
- 집계 시 timeout/cancelled/후속 미도달을 fail·skip과 구분한다. 파일별 제한 실행은 선언된 모든 내부 assertion 실행을 뜻하지 않는다. check 또는 package 중단 뒤 결과를 전체 통과로 승격하지 않는다.

## M110 — 원본 대조의 구조·접근성·시각 게이트를 구분

- E119/E120: 동일 marginnote 접근성 계약을 검사하는 모든 테스트를 검색하고 함께 재검증한다. 제품 문자열만 따라가는 무조건 정규화는 금지한다.
- 전체 시각 테스트의 iframe/snippet 사전 검증, 자산 무결성, geometry, pixel 단계를 따로 보고한다. 보조 comparator self-test와 공식 페이지 parity를 혼동하지 않는다. renderer DOM 변경 때 Figures와 전체 페이지를 함께 재검증한다.

## M105 — 문서 envelope의 선택 필드는 모든 versioned bridge에서 보존

- E114: 새로운 루트 필드(`titleId` 등)는 문서 스키마만 수정하지 말고 `validateDocumentV2`, `migrateStoredDocument`, `loadMigratedDocumentIntoEditor`, `exportEditorToDocumentV2`를 순서대로 점검한다. v1 투영/검증 후 v2 복원에서 필드가 사라지는 수작업 destructuring을 회귀 테스트로 탐지한다.
- 공식 Tufte CSS 9개 섹션 문서를 저장→재열기→발행하는 실제 검증과, 단일 `titleId` 입력을 사용하는 작은 테스트를 분리한다. JSON 왕복 검사뿐 아니라 HTML의 `h1[id]` 실제 앵커도 확인한다.

## M106 — 문서 전체 고유 HTML 앵커 검증

- E115: 제목 앵커 ID와 각각의 heading ID를 개별 값 검증만 하지 않고 **문서 전체 범위**에서 중복 검증한다. 서로 다른 섹션이라도 같은 ID는 잘못된 발행 HTML이므로 거부한다.
- validator에서 기존 안전한 식별자 규칙, `DUPLICATE_TITLE_ID`, 진단 경로를 유지한다. 정적/단위 테스트와 공식 샘플의 9개 섹션 실제 DOM 식별자 유일성 검증을 별도로 수행한다.


## M104 — 이미지 chooser UI와 자산 identity/발행 계약 분리

- E113: 선택 UI는 썸네일과 검색·상세 편집을 제공하되 image node를 통째로 교체하거나 src를 암묵적으로 바꾸지 않는다. assetId/HostAsset locator는 사용자에게 보이는 alt/표시 크기와 다른 항목이며 불변으로 보존한다.
- 모달 열기 전에 Lexical note/image key를 기록하고 실제 편집 시 현재 editor tree에 존재하며 그 note의 자식인지 재검증한다. 이미지 크기는 양의 안전 정수 또는 생략만 허용하고 입력 전체를 검증한 뒤 일괄 반영한다. 접근성 label/aria-pressed/dialog/ESC/Tab, 375px 경계와 자동 복원/저장 왕복을 테스트한다.
- 노트 내 기존 이미지 선택과 **문서 전체 라이브러리 자산 등록**을 혼동하지 않는다. 관련 테스트의 기존 prompt 기대는 실제 GUI 테스트로 교체하되 중복 ID·잘못된 URL·불량 snapshot 거부 등 데이터 안전성 검사는 유지한다.


## M102 — 원본 DOM을 비교할 때 wrapper 및 텍스트의 의미적 추가를 금지

- E111: Lexical 내부 노드 모델과 출력 HTML은 분리한다. 노트는 직접 `label + input + span` 형제이며, 인접 `newthought + sidenote`만 label을 앞 span 자식으로 이동한다. 타입 변환 UI나 저장 JSON 필드 변경으로 문제를 해결하지 않는다.
- 정규 표현식만으로 구조를 단정하지 말고 browser DOMParser로 실제 부모·형제·`for/id`·payload 위치를 확인한다. 일반 prose의 공백은 고정 원본의 HTML 규칙을 사용하고 강제 pre-wrap을 추가하려면 별도 요구/검증을 확보한다.
- 수정 후에도 전체 페이지 parity는 DOM, 모바일 toggle, 키보드 접근성, 원본 이미지·폰트 로딩 및 시각 스크린샷으로 별도 검증한다.

## M103 — 숨김 컨트롤 접근성과 비어 있는 검사 대상 예방

- E112: `display:none` 컨트롤을 `focus()`만 호출해 검증하지 않는다. 실제 문서에서 keyboard modality와 `document.activeElement`, 표시된 focus cue, Space 왕복을 확인한다. 라벨은 접근 가능한 이름과 연결 ID가 있어야 한다.
- 선택자 교체 시 `querySelectorAll(...).every()` 이전에 최소 개수 및 각 요소 존재성을 검사한다. 오래된 wrapper 기반 테스트를 현재 구조에 맞춰 수정하되 기대 구조를 느슨하게 하지 않는다.
- 원본 자체의 구조와 독립 fixture의 차이를 제품 결함이라고 기록하지 않고, 같은 콘텐츠 재구성 검증을 별도로 수행한다.


## 2026-10-23 main 시작·완료 점검

AGENTS, E103/E104·M095/M096 및 기존 active-editor/fixture/타입 좁히기/출력 구조 대책을 확인했다. 시작 기준은 main c081546이며 기존 작업 브랜치와 분리된 worktree에서 실행했다. E105–E110/M097–M101을 설치·코드·테스트·결과 기록에 반영했다. check403/Python16/package5/HTTP 통과, browser19통과/15실패이며 E110을 유지한다. 다음 점검은 main의 schema/renderer/UI/asset helper 선별 통합 시작·완료 시 수행한다. CI 없음.

## M097 — workspace 패키지 추가는 설치와 독립 소비까지 검증

- E105: package manifest, lockfile importer/link, 패킹 대상 및 소비 환경의 workspace 의존성을 함께 확인한다. 새 package에도 LICENSE/notices/prepack을 적용한다. workspace 내부 실행 성공을 tarball 소비 성공으로 대신하지 않는다.
- E105 개발 서버 점검은 기존 dist가 없는 폴더에서 `pnpm install --frozen-lockfile` 직후 `pnpm dev:editor`를 실행한다. 먼저 전체 빌드를 하면 의존 패키지의 빌드 누락을 놓칠 수 있다. Vite가 표시한 주소에서 HTML과 `/src/main.tsx`의 HTTP 200 응답 및 편집 영역 표시를 확인한다. 다음 workspace 의존성 또는 진입 명령 변경 때 반복한다.

## M098 — 최신 노드 상태와 동기 트랜잭션 경계

- E106: optional 메타데이터의 타입을 좁힐 때 동일한 node snapshot을 재사용하고 내보내는 중첩 객체는 복제한다. Promise API를 동기 Result로 다루지 않는다. SQL 잠금 안에는 기존 동기 head 조회를 쓰고 async 검사와 원자적 commit을 분리한다.

## M099 — 실제 오류 경계까지 도달하는 테스트 fixture

- E107/E108: concrete wire type과 실제 거부 오류를 사용한다. default parameter가 부정 입력 undefined를 유효값으로 바꾸지 않는지 확인한다. Lexical exportDOM은 active editor와 editor 인자를 모두 전달한다. TS parameter property는 compiled JS 소비로 검사한다.
- invalid generation0과 유효한 stale generation을 구별한다. SQL immutable guard와 at-rest corruption 검사는 별개로 확인한다. 손상 주입은 일회용 테스트 DB에만 수행하고 운영 guard를 완화하지 않는다.

## M100 — 이관한 테스트가 현재 제품에 도달하는 경로 확인

- E109/E110: UI 버튼·저장 envelope·schema 필드·renderer output·필수 helper를 현재 main 소스와 대조한다. 편집 HTML과 순수 발행 HTML을 구별한다. 이름/selector만 고친 후에도 엄격한 구조 검사를 유지한다.
- 첫 실패 후 다른 파일도 독립 실행하여 누락을 드러낸다. wrapper 없는 입력/노트의 개수·부모·ID·모바일 왕복을 확인하며 없는 대상을 every로 허위 통과시키지 않는다.

## M101 — 실행 실패와 시각 검증 범위 구분

- E110 후속 선별 이관 원칙: upstream 브랜치의 스키마/렌더러 파일을 그대로 덮어쓰지 않고, main의 HostLink/HostAsset·publication/restore 계약과 비교해 필드·노드 단위로 반영한다. 시각 helper는 고정 Git blob 무결성과 명시적 acquisition을 함께 추가한다. 새 코드의 통과 여부는 전체 재실행 후에만 인정한다. [후속 체크리스트](archive/MAIN_BROWSER_PARITY_REMEDIATION_2026-10-23.ko.md) 참조.

- E110: helper import 실패는 visual 검사 미도달로 기록한다. 원본 binary는 고정 출처·manifest·무결성 검사와 acquisition 경로를 함께 이관한 후 준비한다. 단색 pixel 비교기 자체 통과나 원본 inventory를 동일 콘텐츠 전체 시각 parity로 확대하지 않는다.
- 다른 브랜치의 pass 수와 main의 결과를 합치지 않는다. 최신 보고서에 시작 SHA, 수정 범위, 파일별 실패 원인·차단된 후속 assertion을 기록한다.

## M095 — node type 전환은 active fixture/golden/test까지 동시 감사

- E103: 팩터리와 스키마를 바꾼 경우 호출부, 렌더러, 생성 스크립트, 저장 v1/v2 fixture, Lexical golden, 브라우저 assertion을 하나의 변경 단위로 점검한다.
- `pnpm audit:notes`로 active 코드와 fixture의 `$createNoteNode`, `NoteKind`, 문자열 리터럴 `tufte-note`를 탐지한다. 레거시 문서 마이그레이션 및 그 명시적 테스트만 예외로 한다.
- 자동 감사를 통과해도 golden 런타임 재생성/직렬화 일치를 증명한 것은 아니다. 전체 테스트에서 별도 확인한다.

## M096 — 직렬화기 allowlist와 접근성 마크업 일치 검증

- E104: 렌더러가 추가하는 HTML 속성은 `tree.ts` allowlist에서 허용되는지 같은 변경에서 확인한다. 필요한 속성만 허용하며 이벤트 핸들러 등 임의 속성은 거부한다.
- note 발행 회귀에서 label/input/span 인접성, `for`/`id` 연결, `aria-label` 및 편집 전용 속성 부재를 확인한다. 렌더링 테스트 실행 전에는 검증 완료로 표시하지 않는다.


2026-10-19 완료 점검: E102/M094의 escape 계층 대책과 독립 DOMParser 실행을 반영했다. check318개/Python16개/browser16개/package4개/실제HTTP 통과. 원본 section9/note7과 별도 발행 section1/note2를 같은 콘텐츠 전수 비교로 확대하지 않는다. 다음 구현 시작/완료와 baseline 변경 때 재점검한다.

## 2026-10-19 DOM 대조 시작 점검

AGENTS 및 M077/M090–M093의 원본/확장 범위·속성 순서·실제 노트 구조 규칙을 검토했다. mainaa7cb0a 별도 worktree에서 frozen 설치 및 신규 mjs 구문 검사 후 실행했다. CI 생략. DOMParser 검사는 독립 upstream와 별도 publication fixture의 의미 구조 비교이며 전체 콘텐츠/시각 parity가 아님을 확인했다.

## M094 — 구문 통과와 정규식 의미 통과 구분

- E102/E084/M077: node --check만으로 과도한 정규식 escape를 검출할 수 없다. literal과 RegExp 문자열의 서로 다른 escape 계층을 확인하고 실제 고정 HTML에서 match 실행까지 확인한다.
- 정규식 assertion과 별도의 DOMParser 브라우저 결과를 함께 실행한다. 테스트를 성공시키기 위해 원본 파일/공개 HTML을 escape 패턴에 맞춰 변경하지 않는다.

2026-10-18 upstream 대조 완료 점검: E098–E101/M090–M093을 테스트/진단 코드에 반영했다. check316개/Python16개/browser15개/package4개/실제HTTP 모두 통과. 구조 vocabulary와 별도 fixture 노트 구조, 알려진 차이 존재 검사를 전체 페이지 parity로 확대하지 않는다. 다음 구현 시작/완료와 baseline 변경 때 재점검한다.

## M092 — 진단 분기의 선택/부모 의미 구분

- E100: 선택 대상 wrapper 부재와 해당 wrapper 부모의 스키마 불허는 별도 진단이다. 무변경 거부뿐 아니라 공개 진단 코드를 계약대로 확인한다.

## M093 — 노트 포함 컨테이너의 실제 선택 대상 확인

- E101: listitem 끝 선택은 마지막 inline note 내부로 들어갈 수 있다. 본문에서 실행하는 테스트는 본문 TextNode를 명시한다. note wire type은 공유 registry의 tufte-note와 일치시킨다.

## 2026-10-18 upstream 대조 검증 시작 점검

이전 fixture/DOM 가정·역할 selector·focus readiness·build/browser 직렬화 대책을 재점검했다. main02bb314 별도 worktree에서 frozen 설치 후 새 대조 검사를 포함해 실행했다. CI 생략. 현재 대조 검사는 구조 smoke이며 전체 페이지/시각 parity가 아님을 확인했다.

## M090 — 원본 포함 요소와 확장 지원 구분

- E098: baseline HTML의 실제 태그·클래스를 읽은 뒤 기대 vocabulary를 작성한다. 자체 확장 기능을 원본에 있었다고 가정하지 않는다. 원본 구조 검사와 전체 콘텐츠·시각 대조의 완료 gate를 구분한다.

## M091 — 노트 종류별 라벨 내용·인접 ID 검증

- E099: sidenote 자동 번호용 빈 라벨과 marginnote의 표시 glyph를 구분한다. 두 kind를 실제로 추출하고 for와 바로 인접한 input id를 비교한다. 문서 어딘가에 같은 ID가 존재한다는 약한 검사로 대체하지 않는다.

2026-10-18 완료 점검: E088–E097/M083–M089의 대책을 코드·단위·브라우저·실행 순서에 반영했다. 최종 check297개/Python16개/browser15개/package4개/실제HTTP 모두 통과. E086/E087도 현재 실행 범위로 확인했다. E064·W001 및 OS IME/접근성·다른 브라우저 제한은 유지한다. 다음 구현 시작/완료 및 같은 원인 재발 때 점검한다.

## M088 — snapshot 가시성과 fixture 대상 격리

- E095: 접힌 details의 접근성 role은 기본 탐색에서 숨겨진다. 명시적으로 연 뒤 조회한다.
- E097: 누적 편집 fixture에서 last UL을 신규 목록으로 추정하지 않는다. 시나리오별 section을 격리하고 실제 대상 텍스트/순서를 확인한다.

## M089 — 실제 키 처리 우선순위와 안전 위임 증명

- E096: 별도 headless 핸들러만으로 RichText와의 소유권을 증명하지 않는다. 먼저 등록된 EDITOR 소비자와 함께 boundary 우선·일반 텍스트 위임 회귀를 추가하고 실제 browser도 실행한다.
- HIGH 개입은 비조합·수정키 없는 접힌 선택의 명시한 첫/마지막 빈 최상위 ul/ol 항목에 한정한다. 일반·중첩·노트·IME는 기존 처리로 위임하며 전체 키보드 지원 완료로 확대하지 않는다.

## M086 — fixed 메뉴의 layout 여백 분리

- E092: 일반 배치 margin은 floating 좌표와 분리해 0으로 덮는다. 실제 bounding box의 네 변을 viewport와 비교하며 작은 화면/내용 증가를 포함한다.

## M087 — 브라우저 helper는 명시 계약과 실제 DOM을 기준으로

- E093: Tab 포커스 대상은 사전에 정한 메뉴 안/밖 계약과 일치시킨다. 임의의 과거 selector로 기대값을 정하지 않는다.
- E094: Lexical text wrapper의 존재를 허용하고 실제 Text node를 탐색한 뒤 offset을 검사한다. 의미 없는 DOM 형태 가정을 제품 기능 실패와 구분한다.

## M084 — 노드 이동 수신자와 그룹 순서 검증

- E090: insertBefore/After의 수신자는 이동 대상이 아니라 삽입 기준 노드다. down/up 왕복, 복수 term 공유 dd, 노트 ID와 저장 JSON을 함께 비교한다.

## M085 — 목록 JSON/중첩 항목의 동일 레벨 비교

- E091: inline 배열은 inline 배열과 비교하고 중첩 wrapper를 선택 항목으로 오인하지 않는다. 구조적 indent는 실제 대상 item의 key/텍스트 부모와 노트 ID를 기준으로 검사한다.

## 2026-10-18 일괄 검증 시작

E086/E087 및 M080–M082, 이전 구문·focus readiness·직렬 browser 실행 대책을 점검했다. main0411b03 별도 worktree에서 frozen 설치와 53개 mjs 구문 검사를 수행했다. 테스트 작성 완료와 실행 완료를 구분한다. CI 생략.

## M083 — 제어 흐름과 타입 좁히기 일치

- E088: 배열 전체 자식 검증 후 하위 타입 API를 쓰려면 타입 술어 every 등 실제 narrowing 경로를 유지한다. 강제 cast로 런타임 검증을 생략하지 않는다.
- E089: mutable valid 플래그만으로 selection 타입이 좁혀진다고 가정하지 않는다. nullable selection을 소비하는 지점에 공개 type guard를 명시하고 clean build를 실행한다.


## M082 — 구조 편집은 부모 스키마와 그룹 경계를 먼저 확인

- 목록 `UNWRAP_TUFTE_LIST_COMMAND`: 삭제/해제 전에 **선택이 속한 최상위 섹션 직계 목록**, 모든 자식 `listitem`, 각 항목의 깊이 0 및 `paragraph` 허용 자식 타입을 전체 검사한다. 하나라도 불허하면 리스트를 분할·보정하지 말고 기존 문서 전체를 유지한다.
- 성공한 목록 해제는 새 문단 컨테이너로 **기존 inline 자식 노드를 직접 이동**한다. 텍스트·링크·노트 payload/ID를 재생성해 누락·중복시키지 않으며 `HISTORY_PUSH_TAG`로 단일 undo 경계를 둔다.
- 정의목록 `dt/dd`의 그룹 경계를 눈에 보이는 인접 항목만 보고 추정하지 않는다. schema validator가 허용하는 `dt dt dd`는 '하나의 정의에 용어 둘'일 수 있으므로, 쌍 단위 이동/삭제는 오직 전체가 `dt dd`로 교대하는 경우만 허용한다. 마지막 쌍 삭제를 거부해 `EMPTY_NODE`/정의목록 위반을 예방한다.
- 단위 회귀에서 노트 ID·텍스트·노드 식별자, 우회되지 않은 부모 구조, 첫/끝 경계, 비정형 그룹의 **변경 없는 거부**를 각각 검사한다. 브라우저 회귀는 canonical JSON→HTML 발행 및 저장/재열기와 undo/redo를 포함한다.
- E086/E087 및 M080/M081을 재검토했다. 현재 구현과 회귀는 **작성 완료, 실행되지 않음**. 실행 중 실제 오류가 발견되면 새로운 E 기록과 수정/검증 결과를 별도로 남긴다.


## M081 — 패키지 직접 import·lockfile과 신규 인라인 명령의 원자성

- E087: 신규 import를 추가할 때 해당 패키지의 `dependencies`/peer dependency, `pnpm-lock.yaml`의 importer, public package export, consumer smoke를 모두 대조한다. 현재 workspace에서 import가 된다는 이유로 clean frozen install을 생략하지 않는다.
- 신규 Tufte 인라인 span 명령은 기존 span kind 변경과 분리한다. 변환 **전에** range 단일 text key·offset·IME·note/span 중첩·스키마 허용 여부를 검사한다. 다중 텍스트/블록 selection은 명시적으로 거부하고 기존 문서/노트 ID를 유지한다.
- `TextNode.splitText(start,end)`로 생긴 조각의 반환 순서와 좌우 형식 보존을 Lexical 소스·독립 회귀로 교차 검사한다. span 제거는 자식이 기존 부모에 허용되는 경우에만 이동한다.
- 코드 리뷰에서 노드 key/selection 보존을 확인해도 통과라고 하지 않는다. 변경 커밋에서 frozen 설치→타입 검사→단위/HTML/브라우저/undo·redo 순으로 일괄 실행하고 완료 상태를 기록한다. 외부 브라우저·실제 IME 범위는 별도.


## M080 — 컨텍스트 메뉴 세 진입 경로와 focus 복원의 불변식

- E086: 메뉴 열림 처리 코드를 수정할 때 `contextmenu`, `Shift+F10/ContextMenu`, 기본 토글 버튼 세 경로를 각각 점검한다. 각 진입점은 (1) 유효한 Lexical RangeSelection 포착, (2) 액션 허용 범위 계산, (3) `menuOpenRef.current=true`, (4) 열린 메뉴의 첫 버튼 focus를 충족해야 한다.
- 메뉴 focus 이동에 따라 editor의 선택이 `null`이 되더라도 열려 있는 메뉴의 액션과 원래 선택 위치를 덮어쓰지 않는다. 실행 전 저장한 node key가 살아 있는지 확인하고 `discrete` update에서 선택 및 명령을 순서대로 적용한 다음 편집기로 focus를 돌린다.
- Tab/Shift+Tab은 메뉴 내부 항목을 다시 순회하지 않고 다음/이전 외부 tabbable로 이동하고, Escape는 저장한 커서로 복귀한다. 열림 guard와 React 표시 상태는 닫을 때 함께 해제한다.
- 회귀에서 우클릭 대상이 이전 커서와 다른 섹션인 경우, 클릭/Enter 명령 실행, Escape 복귀, Tab 양방향 포커스, undo 원자성을 확인한다. 브라우저 검증을 수행하기 전까지 P3.1.c/d 완료를 선언하지 않는다.


## M079 — 컨텍스트 메뉴의 선제 유효성 검사와 실제 명령 계약을 분리

- 화면에서는 `NODE_SCHEMA`의 부모·자식 허용 타입을 사용하여 실행 불가능한 변환을 숨기되, 이것만으로 명령의 유효성을 보장했다고 취급하지 않는다. 최종 선택 상태 및 삽입 위치는 `packages/lexical`의 기존 명령에서 다시 검사한다.
- `LexicalNode` 전체가 자식을 갖는 것은 아니므로 `getChildren()` 호출 전 `$isElementNode`로 좁힌다. UI 코드의 타입 검사와 E2E는 추후 일괄 검증 시 함께 수행한다.
- 노트 포함 문단, 인용문, 일반 제목, 섹션 밖 편집 상태를 서로 다른 회귀 사례로 보관한다. 마우스 메뉴와 Shift+F10 메뉴에서 같은 항목 허용 기준을 사용한다.


2026-10-17 20:36 검증 시작/완료 점검: E080–E085/M073–M078을 확인했다. 별도 worktree·구문 검사·명시적 focus readiness·빌드 종료 후 browser 직렬 실행·constraints venv 절차를 적용했다. main85ac2c3의 check266개/Python16개/browser12개/package4개/실제HTTP 모두 통과했고 새 실패는 없었다. Chromium 부재는 E073/M067에 따라 설치 준비로 구분했다. 다음 구현 시작/완료에 재점검한다.

2026-10-17 UI 완료 점검: check266개/Python16개/package4개/기존browser11개+contextual1개/실제HTTP 왕복 통과. E080–E085 대책을 테스트·코드·실행 순서에 반영했다. 우클릭 실제 선택 오류는 반례와 정상 경로로 확인했다. 빠른 Escape/실제 IME/다른 브라우저·접근성 전체는 유지한다. 다음 구현 시작/완료 때 다시 점검한다.

## M078 — 키보드 UI는 표시와 focus readiness를 별도 관찰

- E085: 메뉴 렌더 완료만으로 다음 키 입력의 수신 대상이 확정됐다고 가정하지 않는다. 명시한 키보드 진입 계약의 첫 버튼 focus 후 Escape/방향키를 검증한다. 진입 전 race까지 지원했다고 확대하지 않는다.

## M077 — 인계된 테스트도 구문·fixture 전제를 먼저 점검

- E084/M060: 새로 직접 작성한 파일뿐 아니라 다른 대화에서 인계한 수정 mjs도 node --check한다. 정규식 literal과 문자열의 escape를 구분한다.
- 현재 블록 뒤 삽입 명령을 검사할 때 실제 선택 블록과 expected index를 일치시킨다. 기존 형제가 있으면 마지막 위치를 가정하지 않는다. footer/cite·quote/epigraph·undo/redo 모두 실제 UI에서 실행한다.

## 2026-10-17 UI 검증 시작 점검

M058/M068/M072 및 원자적 명령·실제 선택/이력 규칙을 재점검했다. main d53d7eb 별도 worktree에서 frozen 설치와 실행 환경 준비 후 검사했다. E079의 과거 환경 차단은 이번 checkout/설치 성공과 구분한다. CI 생략.

## M073 — 의미 HTML과 보존용 inline wrapper 구분

- E080: footer/cite 등 부모·순서·내용을 검증하고 renderer가 명시한 공백 보존 wrapper를 허용한다. 모든 태그를 무조건 제거해 의미 오류를 숨기지 않는다.

## M074 — 반복 액션은 이름 있는 UI 영역으로 검사

- E081/M068: toolbar와 floating toolbar의 같은 액션은 영역 이름으로 구분한다. 버튼 중복을 없애기 위해 사용자 기능을 삭제하지 않는다.

## M075 — 우클릭 대상을 실제 편집 선택으로 동기화

- E082: DOM 커서 배치나 focus만으로 Lexical selection이 갱신됐다고 추정하지 않는다. 공개 applyDOMRange API와 discrete update로 명령 전 선택을 반영한다. 이전 블록/주석 포함 블록/정상 제목을 각각 우클릭하고 변환 대상·거부 원자성을 확인한다.

## M076 — 브라우저 테스트 서버 격리

- E083: 고정 포트의 기존 browser 파일은 직렬 실행한다. 독립 target 검사는 별도 포트를 사용한다. 기존 서버 응답을 새 서버 기동 증거로 오인하지 않는다.
- Vite가 참조하는 dist를 갱신하는 build/check/package와 browser도 겹치지 않는다. 최종 제품 판정은 모든 선행 build가 종료한 뒤 직렬 실행한 결과를 사용한다.

## M072 — 원격 코드 수정과 로컬 실행 검증을 분리하고 환경 차단 시 중단

- E079: GitHub 커넥터로 커밋이 가능해도 테스트가 통과한 것은 아니다. 검증 명령을 반복하기 전에 `git ls-remote`, checkout 존재, `pnpm --version`을 확인한다.
- DNS/checkout이 차단된 동일 환경에서 새 테스트만 계속 늘려 완료로 취급하지 않는다. 실제 실행 가능한 환경으로 옮기거나 네트워크·의존성 준비가 해결될 때까지 F07 gate를 open으로 유지한다.
- 준비되면 `pnpm install --frozen-lockfile`, `pnpm build`, F07 단위·렌더·브라우저 회귀, `pnpm check`, `pnpm test:browser` 순서로 실행한다. CI는 실행하지 않는다. 실패 시 오류 ID를 기록하고 관련 대책을 갱신한다.

2026-10-17 HTTP 후속 완료 점검: E076–E078/M069–M071의 타입·설치·본문 전달 대책을 실제 코드와 실행 절차에 반영했다. check253개/pytest16개/browser11개/package4개/실제 localhost 교차 언어 왕복 통과. E073 브라우저 부재는 공식 설치로 준비했으며 제품 결함 해결과 구분한다. 다음 구현 시작/완료와 framework 업그레이드 때 전체 관련 기록을 다시 점검한다.

## 2026-10-17 Python/HTTP 검증 시작 점검

M058/M065–M068 및 기존 비동기 commit·검증 의존 순서·환경 준비 분리 규칙을 다시 확인했다. main5fb4d20을 별도 worktree로 검사해 과거237개 통과와 새 구현의 결과를 구분한다. Chromium 부재는 E073의 환경 제한 재발로 기록하며 공식 실행 파일 설치 후 회귀를 수행한다.

## M069 — SQL 연산 확장 시 어댑터 타입 동시 변경

- E076: 단일 행/여러 행 조회의 요구를 명시한다. 기존 공개 어댑터의 요구를 무작정 확대하지 않고 recovery 전용 타입을 export하고 clean build로 검사한다.

## M070 — Python 앱의 설치·검증 절차 명시

- E077: flat layout 모듈은 패키지 메타데이터에 명시한다. 격리 venv editable 설치와 pytest를 함께 실행하고 검증 당시 constraints를 기록한다.

## M071 — ASGI 본문 검사 후 실제 downstream 파싱 검증

- E078: stream을 읽은 후 _receive 교체만으로 downstream에 본문이 전달된다고 추정하지 않는다. middleware의 body cache/consumption 상태를 함께 확인한다.
- 정상 PUT→GET, DELETE, content-length 없는 스트리밍 초과, 인증 우선순위, 공통 fixture와 실제 HTTP client 왕복을 실행한다. FastAPI/Starlette 업그레이드는 test-constraints 환경과 비교하고 이 회귀를 다시 실행한다.

2026-10-17 완료 점검: check237개·browser11개·package4개 소비 검사가 모두 통과했다. E072/E074/E075는 현재 실행 범위에서 검증했고 E073은 환경 준비 완료로 구분한다. E069/E070의 단위 회귀는 통과했으나 P23 실제 UI 전체 gate와 E071 provenance 제한은 유지한다. 다음 구현 작업 시작/완료 및 단계 전환 때 다시 점검한다.

2026-10-17 완료 전 추가 점검: E075에서 M058의 최초 로드 누락을 확인해 지연 swap뿐 아니라 최초 custom glyph 조회 전에도 paint 동기화를 적용했다. 성공한 폰트 요청/ready만으로 실제 glyph 교체를 추정하지 않는다.

## 2026-10-17 최신 main 검증 점검

E069–E071/M062–M065 및 이전 비동기 commit·빈 NoteNode·검증 의존 순서 규칙을 점검했다. 기존 작업 폴더를 보존하고 최신 main을 새로 clone했다. 실행 대기 기록을 과거 통과 개수로 대신하지 않는다. 전체 F표/P단계는 해당 gate 증거 없이 닫지 않는다.

## M066 — nullable filter는 실제 추론 타입을 유지

- E072: 이미 좁혀진 필드를 unknown으로 넓힌 타입 술어를 쓰지 않는다. NonNullable<typeof item> 등 실제 원소 타입에서 null만 제거하고 clean build/typecheck를 실행한다.

## M067 — 환경 준비와 제품 검증 결과 분리

- E073: offline 캐시 부재는 lockfile 유지 일반 설치로 확인한다. 브라우저 부재는 고정 Playwright 실행 파일 설치 후 재검증한다. 준비 실패 뒤 dependent 검사를 계속하지 않는다.

## M068 — 복수 live region은 이름으로 구분

- E074: UI에 status가 추가될 때 이름 없는 role selector를 재점검한다. 작업/자동 저장 상태에 고유한 접근 가능 이름을 사용하고 실제 사용자 진단 문구를 정확한 영역에서 검사한다.

[ERROR_LOG.md](ERROR_LOG.md)의 실제 실패와 연결해 대책을 관리한다. 에러가 수정돼도 기록을 삭제하지 않는다. 환경 우회는 제품 결함 해결과 구분한다.

- P3.1.b에서 기존 툴바 회귀는 이름 있는 메뉴 그룹을, 선택 툴바 회귀는 **Floating text format toolbar** 영역을 사용한다. Safari 클릭에서 다른 버튼이 포커스를 가져가지 않는 경우에도 outside pointerdown으로 선택 팝업을 닫는다. 다음 점검은 P3.1.c에서 주 메뉴·컨텍스트 메뉴·선택 툴바를 동시에 다루는 검사다.

## 작업 루프와 점검 주기

1. **각 체크리스트 작업 시작 전:** 두 문서의 관련 기록·미해결 사항·대책을 읽는다. 필요한 명령·환경·선행 빌드를 확인한다.
2. **새 오류 발생 직후:** 동일 실패를 근거 없이 재시도하지 않는다. 재현 조건과 증상을 먼저 보존하고 확인된 원인과 추정을 구분한다. 오류 ID와 대책 ID를 연결한다.
3. **수정 시:** 관련 코드·테스트·작업 절차 중 실제 재발을 막는 수단을 반영한다. 우회로 검증 범위가 줄어들면 제한과 후속 작업을 명시한다.
4. **각 작업 완료 전:** 관련 회귀 검증을 실행하고 실제 결과·검증 범위·남은 위험을 갱신한다. 대책 문서 갱신만으로 해결 처리하지 않는다.
5. **각 P단계 전환 시 및 같은 오류 재발 시:** 두 문서 전체를 점검한다. 비슷한 원인을 묶고, 무효한 대책을 수정하며, 수동 확인을 자동 검사로 옮길 필요가 있는지 평가한다.
6. **진행 보고 시:** 적용한 대책과 open/mitigated 후속 작업을 PROGRESS에 기록한다. 작업 중단·재개 시에도 시작 전 점검을 다시 수행한다.

이 주기는 개발 작업 루프 기준이다. 예약된 외부 알림이나 무인 정기 작업은 구성하지 않는다. CI는 생략하고 검증은 로컬에서 실행한다.

## 대책 목록

| ID | 대상 오류 | 실행 대책 | 적용 위치 / 검증 | 상태·다음 점검 |
| --- | --- | --- | --- | --- |
| M001 | E001 | package.json과 pnpm-workspace.yaml이 있는 repo root를 workdir로 지정 | README 명령, 작업 시작 전 root 확인; frozen install 통과 | 적용, 매 명령 묶음 시작 시 확인 |
| M002 | E002 | 재사용 smoke는 즉석 문자열 대신 저장된 테스트 파일로 실행 | packages/lexical/test/note.test.mjs; pnpm test | 적용, 새 검증 추가 시 검토 |
| M003 | E003 | 소비자 typecheck에 소스 해석 경로/Vite CSS types 설정, 공유 document declaration 선행 build; 브라우저 검증 전에 build | examples/editor/tsconfig.json, 루트 typecheck/test:browser | 적용, package export 변경 시 typecheck+build |
| M004 | E004/E005 | 고정 공식 설치기 완료 회수 → 기본 headless shell smoke → 전체 회귀. 일반 Chrome 강제 경로 우회 금지. ZIP/launch 실패 구분, 원인 없는 재시도 금지 | lockfile, DEPENDENCIES, tests/full-page-pixel-parity-browser.mjs, 2026-10-24 실행 보고서 | 환경 완화, 다음 환경 변경/P6에서 재검증 |
| M005 | E006 | 테스트가 서버 생명주기를 소유하고 HTTP readiness를 확인한 후 브라우저 시작 | tests/note-browser.mjs | 적용, 서버 테스트 수정 시 재실행 |
| M006 | E007 | 일반 경계 입력 guard와 실제 키보드 회귀 검사. canInsert 정책만 바꿔 해결했다고 가정하지 않음 | examples/editor/src/main.tsx, tests/note-browser.mjs | 일반 입력 및 P1.2 Chromium 확장 검증, OS IME는 P6·구조 비교는 P1.3 |
| M007 | E008 | 숨겨진 UI는 먼저 사용자가 여는 동작을 수행한 후 role로 검사; timeout으로 원인 은폐 금지 | tests/note-browser.mjs summary click | 적용, UI 변경 시 검사 |
| M008 | E009 | 복사 추출 시 wrapper 보존, paste에서 copy ID 재발급·cut ID 유지, 중첩 명시 거부 | NoteNode.extractWithChild, clipboard command, tests/note-editing-browser.mjs | 내부 rich/외부 plain 경로 검증, 외부 HTML import는 P2.4 |
| M009 | E010 | composition 시작 경계를 보완하고 기본 Lexical 처리 유지; commit/cancel/undo와 표식 제거 검사 | COMPOSITION_START_COMMAND, Chromium CDP 회귀 | Chromium protocol 검증, OS 실제 IME는 P6 |
| M010 | E011 | 일반 입력과 programmatic 삽입을 구분해 edge helper 적용; rich 내용/URL/이미지/ID를 함께 검사 | noteOperations.ts, clipboard·toolbar, rich split/merge 검사 | 적용, 새로운 입력 경로 추가 시 점검 |
| M011 | E012 | 의미 DOM 생성만 공유하고 편집 전용 속성은 createDOM에 한정; 발행 속성과 adjacent CSS 동작을 실제 검사 | InlineImageNode, tests/note-dom-browser.mjs | 적용, 새 노드 export 추가 시 검사 |
| M012 | E013/E014 | 구체적 DOM 반환 타입 지정, 선행 실행 결과 회수·통과 후 의존 검사. shell 묶음은 set -e/&&로 실패 전파 | LayoutNodes.ts, package.json의 build 선행 test:browser, AGENTS 규약, `pnpm review:regression E014` 실패 주입 | 적용, 매 의존 검증 묶음 시작 시 점검 |
| M013 | E015 | overflow fixture의 줄바꿈·min-content 조건을 확인; 기준 일치와 실제 overflow를 별도 검사, viewport/치수로 실패 식별 | layoutFixture.ts, layout-reference.html, tests/layout-browser.mjs | 5개 폭 검증, fixture 변경 시 확인 |
| M014 | W001 | 경고 기준을 올리지 않고 작성/독자 번들 분리·지연 로딩과 실제 크기 측정 | P3/P6, PROGRESS의 baseline | 계획, 해당 단계 시작 시 점검 |
| M015 | E016 | JSON roundtrip는 JSON 값으로 정규화, 메모리 불변성은 별도 비교 | server-comparison.test.mjs | 적용 |
| M016 | E017 | 전역 DOM constructor 대신 Lexical node 판별, 서버/브라우저 경로 분리 검사 | NoteNode/LayoutNodes, server 비교 테스트 | 적용 |
| M017 | E018 | DOM adapter 최소 재현 유지, 실패 시 순수 renderer로 발행; upstream 전역 패치 금지 | server-comparison.test.mjs, packages/render | 완화, P2.4 재검토 |
| M018 | E019 | 공개 package specifier와 해당 package cwd로 exports 해석 | 서버 비교 테스트 | 적용 |
| M019 | E020 | fixture 함수 결과를 지역 변수로 명시 | render.test.mjs | 적용, 단위 15개 통과 |
| M020 | E021 | 대형 결과의 출력 예산·완결성을 확인하고 파싱 후 mutation 실행 | Git 업로드 절차 | 적용 |
| M021 | E022 | 기존 변경 보존, 새 단계는 필요 시 별도 worktree | work-p2 | 적용 |
| M022 | E023 | 재귀 노드는 interface 경계, shared build 후 소비자 typecheck | document types.ts | 적용, 단위26개 통과 |

## 점검 기록

| 시점 | 범위 | 확인 결과·개선 | 다음 점검 |
| --- | --- | --- | --- |
| 2026-10-16 P1.1 완료 전 | E001–E008 / M001–M007 초기 전수 점검 | 실제 실패와 추정 분리, 소스 paths·beforeinput guard·서버 readiness·패널 열기·단위/브라우저 테스트 반영. E004/E005 환경 제한과 E007 IME 제한은 유지 | P1.2 시작·완료 및 P1 단계 종료 |
| 2026-10-16 P1.2 시작 | E001–E008 / M001–M007 | repo root와 고정 headless shell·서버 readiness·선행 build를 확인. E007의 IME/paste/delete 제한을 이번 작업의 우선 회귀 범위로 선정 | P1.2 완료 전 |
| 2026-10-16 P1.2 완료 전 | E001–E011 / M001–M010 | M006의 일반 입력 검사만으로 rich 삽입/조합 경계를 보장할 수 없음을 확인, clipboard 추출·ID·IME·programmatic helper 대책으로 확대. 타입·빌드·단위 2개와 P1.1/P1.2 브라우저 회귀 통과. 환경 제한 E004/E005 및 OS IME 후속 유지 | P1.3 시작·완료 및 P1 단계 종료 |
| 2026-10-16 P1.3 시작 | E001–E011 / M001–M010 | inline 경계의 일반/프로그램 입력·clipboard·composition 대책과 잔여 OS IME 제한 확인. nested composer·shared history의 고정 버전 소스를 비교 근거로 확인 | P1.3 완료 전 |
| 2026-10-16 P1.3 완료 전 | E001–E012 / M001–M011 | M006/M008–M010 회귀를 유지하면서 DOM 분리의 E012를 추가 발견·수정. nested 상태/history 비교 실험으로 과도한 결론을 피하고 ADR 근거를 구분. 전체 로컬 검사·브라우저 회귀 통과 | P1.4 시작·완료 및 P1 단계 종료 |
| 2026-10-16 P1.4 시작 | E001–E012 / M001–M011 | 편집/발행 DOM 분리 대책을 새 layout 노드에 적용. TableNode의 공식 export가 tbody를 만드는 것을 소스에서 확인하고 기준 HTML은 table 내부와 CSS direct-child를 구분해 비교할 계획 | P1.4 완료 전 |
| 2026-10-16 P1.4 완료 전 | E001–E015/W001, M001–M014 | M003 선행 결과 회수·실패 전파가 ad-hoc 묶음에 빠진 점을 E014/M012로 보완. 독립 기준 HTML과 줄바꿈 없는 overflow fixture로 5개 폭 검증. 타입·빌드·단위 6개와 전체 브라우저 회귀 통과. 번들 경고는 P3/P6 후속으로 유지 | P1.5 시작·완료 및 P1 단계 종료 |
| 2026-10-16 P1.5 시작 | E001–E015/W001, M001–M014 | DOM 전제/속성 유출·실행 순서·독립 기준 비교 대책을 점검. 서버와 브라우저 입력 경로의 차이를 별도 실험하고 미지원 입력은 진단으로 차단할 계획 | P1.5 완료 전 |
| 2026-10-16 P1.5 완료 / P1→P2 전환 | E001–E021/W001, M001–M020 전체 | JSON 값/메모리/HTML 비교 구분, DOM constructor 제거, adapter 최소 재현과 순수 renderer 선택, fixture 결과 명시, 대형 출력 파싱 후 업로드. frozen install·check(단위15)·전체 브라우저 회귀 통과. E018 adapter 제한은 P2.4, 환경/OS IME와 번들 경고 후속은 유지 | P2.1 시작·완료 및 P2.4 adapter 변경 시 |
| 2026-10-16 P2.1 시작 | E001–E021/W001, M001–M020 | 새 worktree로 P1 커밋을 보존. profile/정본 validator 분리와 metadata·자산 참조·노드 registry를 구현하고 기존 SSR 차등 테스트 유지 | P2.1 완료 전 |

| 2026-10-16 P2.1 완료 | E001–E023/W001, M001–M022 전체 | M003에 공유 declaration 선행 build/fresh 검사 추가. 재귀 타입 interface 경계와 실제 공식 노드 JSON 검사, 구조/출력 capability 분리 적용. check(단위26)·전체 브라우저·frozen install 통과. DOM adapter/OS IME/번들 후속 유지 | P2.2 시작·완료 및 P2.4 adapter 변경 시 |

## 새 대책/점검 양식

대책: ID / 관련 오류 / 변경할 절차·코드·테스트 / 검증 방법 / 적용 상태 / 잔여 위험 / 다음 점검 조건.

점검: 날짜·작업 ID / 확인한 오류·대책 ID / 실제 적용 여부·검증 결과 / 무효·중복 대책 개선 / 남은 항목·다음 점검.

## M023 — 입력 이벤트 취소와 편집 상태 변경의 동기성

- 관련 오류: E024.
- 절차: beforeinput 핸들러에서 Lexical update 실행 결과를 동기적으로 확인하고, 처리한 입력에 대해서만 native 이벤트를 취소한다. 조합 중 입력은 Lexical에 위임한다.
- 검증: 브라우저에서 일반 입력·한국어 조합·선택 경계·취소 가능한 beforeinput·중복 삽입 여부를 테스트한다. 단위 테스트만으로 완료하지 않는다.
- 상태: 코드 반영, 실제 브라우저 검증 대기.

## 2026-10-16 R04 점검

E001–E024와 M001–M023 대책을 대상으로 R04 변경 영향 범위를 점검했다. 신규 E024/M023을 추가하고, 기존 OS별 IME 제한과 브라우저 입력 경계의 미검증 상태를 유지한다. 다음 점검은 R04 브라우저 회귀 수행 후다.

## M024 — 로컬 실행 불가 시 검증 상태 분리

- 관련 오류: E025.
- 절차: Node/pnpm/DNS 및 브라우저 런타임 상태를 먼저 확인한다. 코드·테스트 작성과 실제 테스트 통과를 별개 상태로 기록하고, 실행 불가를 성공으로 해석하지 않는다. CI 생략 원칙을 유지한다.
- 검증: 연결 가능한 개발 환경에서 pnpm install --frozen-lockfile, pnpm check, pnpm test:browser를 순서대로 실행해 실패 로그와 재발 방지를 갱신한다.
- 상태: 절차 기록, 실행 대기.

## 2026-10-16 R04 재점검

E024/M023의 beforeinput 이벤트 취소 시점은 discrete update 사용만으로 브라우저별 보장을 입증할 수 없다. 노트 경계 중복 입력과 일반 본문 입력 회귀를 모두 유지하고 실제 브라우저 검증 전에는 완료 처리하지 않는다. E025/M024 환경 차단을 별도로 추적한다.

## M025 — 충돌 방지 회귀의 반례 검증

- 관련 오류: E026.
- 절차: 충돌 방지 테스트는 변경 이전 함수가 실제로 같은 결과를 내는 입력 쌍을 명시적으로 증명한 뒤, 변경 이후 결과가 달라짐을 검사한다. 단순히 새 결과가 서로 다르다는 assertion만으로 충돌 수정의 증거로 삼지 않는다.
- 검증: `packages/render/test/render.test.mjs`의 legacy 조합 동등성 및 새 ID 비동등성 테스트를 실행한다.
- 상태: 코드 반영, pnpm 환경 차단으로 실행 대기.

## 2026-10-16 P2.2 재점검

- E025/M024는 지속: Node 22.16.0 정상, Corepack pnpm 부트스트랩은 npm registry DNS EAI_AGAIN(E027)으로 실패. 테스트 성공을 주장하지 않는다.
- E026/M025 신규 추가: 과거 버그의 반례를 먼저 계산해 실제 재발 검출력이 있는지 점검한다. 이후 namespace/slug/path 충돌 테스트에도 같은 절차를 적용한다.

## M026 — 왕복 fixture의 문서 수준 참조 무결성

- 관련 오류: E028.
- 절차: Lexical 노드만 생성하는 테스트라도 문서 envelope의 assets와 node.assetId, src, dimensions의 참조 관계를 확인한다. 골든 fixture는 실제 고정 버전 Lexical 출력에서 생성하고 검토 후 커밋한다.
- 검증: pnpm check 및 R02 테스트에서 MISSING_ASSET/ASSET_MISMATCH가 없는지 확인한다.
- 상태: 코드 반영, 실행 대기.

## M027 — 패키지 버전 확인 시 공개 exports만 사용

- 관련 오류: E029, E019.
- 절차: 외부 패키지의 비공개 package.json subpath를 직접 require하지 않는다. 공개 엔트리의 resolve 경로에서 설치 패키지 manifest를 찾아 name/version을 확인한다.
- 검증: pnpm 설치 후 골든 생성 테스트에서 버전 0.52.0 확인, 다른 버전의 생성 거부 여부 확인.
- 상태: 코드 반영, 실행 대기.

## M028 — 경계 함수의 입력·출력 소유권 분리

- 관련 오류: E030.
- 절차: document/editor 경계 성공 반환값은 호출자 소유의 입력 객체를 직접 노출하지 않는다. 입력과 반환 envelope·assets·lexicalState의 참조 비공유 및 사후 변경 내성을 회귀 테스트로 확인한다.
- 검증: R11 snapshot regression과 pnpm check 실행.
- 상태: 코드 반영, 실행 대기.

## 2026-10-16 R11 양방향 경계 점검

- E030/M028을 내보내기 경계까지 확장했다(E031). 가져오기뿐 아니라 `editorJSONToDocument` 성공 결과도 원본 state·base와 참조를 공유하지 않도록 복제한다.
- 다음 검증: R11 양방향 alias 회귀, pnpm check. 실제 실행 전에는 완료 체크하지 않는다.

## M029 — 회귀 테스트 fixture도 문서 계약으로 검증

- 스키마 검증을 대상으로 하는 테스트에서 새로 만든 성공 fixture는 먼저 validateDocument/canonicalizeDocument 성공을 단언한다.
- 조건부 단언을 제거할 때도 테스트 데이터의 노드별 비어 있음 제약과 자식 배치 규칙을 확인한다.
- E032 수정에 반영. 실행 검증은 후속.

## M030 — 복제 fixture의 전역 식별자 점검

- 테스트용 문서 노드 복제 시 비어 있음·부모/자식 계약뿐 아니라 문서 전체에서 유일해야 하는 noteId와 assetId 참조도 검토한다.
- 순서 테스트는 가능한 한 독립적인 최소 유효 노드를 생성해 부수적인 중복을 피한다(E033).

## M031 — 리팩터링 후 전체 테스트 계약 재검토 (E034)

- 테스트 정규식은 소스의 리터럴 escape 수준과 구문 파싱 가능 여부를 확인한다.
- 오류 메시지 변경 시 기존 메시지 기대값을 전역 검색하고, 가능하면 안정적인 오류 코드 기반 단언을 우선한다.
- alias 회귀는 초기 fixture가 실제로 비어 있지 않음을 먼저 단언한 뒤 원본 변경과 결과 불변성을 비교한다.
- 변경 뒤 `pnpm check`와 패키지별 단위 테스트를 로컬 실행한 결과가 없으면 완료 처리하지 않는다.

## M032 — 스키마 버전 간 adapter의 명시적 projection

- 관련 오류: E035.
- 서로 다른 버전의 문서를 연결할 때 `as unknown as`로 구조를 강제하지 않는다. 필수·선택 필드를 명시적으로 구성해 타입 변경이 컴파일 단계에서 드러나게 한다.
- v2 envelope의 accessor/unknown field 거부를 회귀 테스트로 고정한다. 이후 스키마 버전 추가 시 양방향 projection과 지원 버전 행렬을 검토한다.
- 검증: pnpm typecheck 및 document/lexical 테스트 실행 대기.

## M033 — untrusted object 필드 접근 전 data descriptor 확인

- 관련 오류: E036.
- 외부 JSON 유사 객체를 판별할 때 `isRecord` 확인만으로 getter 안전성을 가정하지 않는다. 첫 속성 읽기 전에 own property descriptor의 data-only 조건을 검사한다.
- 접근자 부작용 카운터를 이용해 `inspectStoredDocument` 및 `migrateStoredDocument`가 getter를 실행하지 않는 회귀 테스트를 유지한다.
- 검증: pnpm check 및 document 테스트 실행 대기.

- 2026-12-13 P2.5.a. 중첩 배열 인덱스의 descriptor도 읽고 위험한 원본을 validator에 넘기지 않는다. 형식 검사와 마이그레이션에서 같은 getter 반례를 점검한다. 다음 점검은 P2.5.b의 중첩 입력·크기 한계다. M177의 집중 검사와 함께 실행한다.

- P2.5.b 재점검. 일반 validator와 발행 경계에도 공용 검사 `storedData.ts`를 적용했다. 검사 전에 객체/배열의 descriptor만 읽고 희소 배열과 추가 배열 속성을 거부한다. 시작 시 E/M 색인 전체와 기존 복원·URL·이력 관련 항목을 확인했다. 다음 검토는 P3 파일/자산 입력 경계에서 일반·마이그레이션 경로 모두 확인한다. `pnpm review:regression E036`.

## M034 — 문자열 치환 후 원본 소스 구문 점검 (E037)

- GitHub 원격 파일을 문자열 치환으로 편집한 직후 `\\n`, `\\t` 같은 escape가 의도치 않게 코드 본문에 삽입되었는지 재조회한다.
- 신규 함수 추가 후 최소한 소스 파싱과 TypeScript typecheck를 수행해야 완료로 표시한다. 실행 환경이 없으면 검증 미완을 명시한다.

## M035 — 부분 치환 대신 완전 재구성 및 재조회 (E038)

- 원격 소스 파일에 메서드를 추가할 때 단순한 광역 문자열 치환을 지양한다. 변경 후 파일 전체를 다시 읽어 중복 메서드, 잘린 문자열, 의도치 않은 코드 삽입을 점검한다.
- 손상이 발견되면 부분 패치로 누적 복구하지 말고 알려진 계약에 맞춰 파일을 완전 재구성한다.
- 실제 `tsc`/테스트 실행 전에는 해결 여부를 확정하지 않는다.

## M036 — 신규 노드 추가 시 validator 계약 대조 의무화

- 노드 구현 전에 `schema.ts`의 필드/자식 타입과 `validate.ts`의 값 제약을 모두 읽는다.
- factory, importJSON, exportJSON, 테스트 fixture가 같은 자료형·필수 속성·허용 범위를 쓰는지 확인한다.
- 허용값과 거부값을 validator에 직접 넣는 단위 테스트와 editor 왕복 테스트를 구분한다.
- 정적 대조만 수행한 경우 `verified`로 표시하지 않는다. 실제 `pnpm check` 및 테스트 통과 후 갱신한다.

## M037 — 다른 대화 반영분의 실행 증거 재확인

- 관련 오류: E042. 환경이 다른 대화의 코드 반영·정적 점검을 실행 성공으로 간주하지 않는다.
- 실행: 고정 main에서 frozen install → check → browser를 선행 결과 확인 후 실행. 실패는 수정 후 해당 검사와 영향 범위 전체를 다시 실행한다. CI는 추가하지 않는다.
- 작업 시작: 2026-10-16, d78f455 기준. E001–E041 및 M001–M036을 검토하고 중복 ID를 정리했다. 기존 P2.2 로컬 미반영 작업은 별도 worktree에 보존하고 이 감사에 섞지 않는다.
- 상태: E042 수정 검증 중. 다음 점검은 전체 검사 완료 전.

## M038 — 부정 입력별 안정적인 진단 코드 검증

- 관련 오류: E043. 버전 미지원·알 수 없는 필드·잘못된 값의 진단을 혼동하지 않는다. 입력별 정확한 코드를 검사하고 실패 테스트에 맞추려고 validator를 완화하지 않는다.
- 적용: editor-boundary.test.mjs. 전체 회귀 재검증 대기.

## M039 — golden 누락과 저장/메모리 비교 경계 확인

- 관련 오류: E044/E016. 저장 snapshot 비교는 JSON 값을 사용하고 undefined optional 속성과 실제 데이터 유실을 구분한다.
- 골든은 고정 설치 버전을 확인하는 명시적 생성 경로로 생성·검토한다. 통합 확인에서는 REQUIRE_LEXICAL_GOLDEN=1로 누락을 실패 처리하며 skip을 완료로 세지 않는다.
- 대상: document-bridge.test.mjs 및 검증 보고서.

## M040 — 출력 계약의 실제 브라우저 소비자 검증

- 관련 오류: E046. namespace/CSS/serializer 변경은 의미 selector, 인접성, 실제 출력 ID, 여러 article 독립 토글을 함께 검사한다.
- 노드 registry 검사는 테스트 factory의 실제 등록 클래스에서 파생한다. 이미 등록한 노드를 예전 목록 때문에 미지원으로 잘못 분류하지 않는다.
- 신규 발행 기능에는 실제 편집/DOM 및 CSS 비율 검사를 추가하며 iframe 원격 재생과 로컬 레이아웃 검증을 구분한다.

## M041 — 브라우저 harness의 의존성 탐색과 생명주기 고정

- 관련 오류: E047. 실제 UI에 없는 테스트 entry를 동적으로 로드할 때 devserver가 mount 도중 재최적화하지 않도록 테스트 전용 entry 목록에 포함한다.
- 적용: tests/vite-publication.config.mjs. 서버 readiness 및 finally 종료 원칙은 그대로 유지한다.

## M042 — 속성 검사와 실제 레이아웃·의미 DOM 검사의 구분

- 관련 오류: E048/E049. iframe width/height를 출력했다는 사실만으로 반응형 비율을 보장하지 않는다. 1440/761/760/759/375px에서 실제 bounding rect를 비교한다.
- ImageQuilt는 자체 자산의 naturalWidth/naturalHeight를 확인한 뒤 비율을 검사한다. remote iframe은 네트워크를 차단한 채 로컬 레이아웃/보안 속성만 확인하고 provider 재생 성공으로 보고하지 않는다.
- 코드 발행은 pre>code와 정확한 공백·tab·newline을 독립적으로 검사한다. CSS/HTML/script 정책도 함께 확인한다.

## 2026-10-16 통합 검증 완료 점검

- E001–E049 / M001–M042 전수 검토. 중복 ID 재배정, parser/타입/진단/저장 JSON 경계/golden 필수성/브라우저 소비자/CSP/실제 geometry 대책을 코드와 테스트에 반영했다.
- 결과: frozen install, check140개(skip0), 브라우저6개, diff check PASS. 실제 SQLite 오류 주입과 사용자 입력 경로를 포함한다. 과거 환경 차단을 제품 성공으로 해석하지 않았다.
- M036–M042의 적용 범위와 E042–E049의 해결 증거는 VERIFICATION_2026-10-16.ko.md를 따른다. M004/M017/M014의 환경·adapter·번들 후속은 유지한다.
- 다음 점검: 다음 체크리스트 작업 시작/완료, 새 Lexical/CSS/renderer 변경, 오류 재발 및 P단계 전환. CI는 사용하지 않는다.

## 2026-10-16 R02 시작 점검

E001–E049/M001–M042를 확인했다. 새 worktree에서 시작하며 golden은 실제 고정 런타임 생성·명시적 업데이트만 허용한다. 저장 JSON/메모리 객체 차이(E044), schema 자산 참조(M026), 실제 registry 파생(M040), 미지원 출력과 편집 등록의 차이를 이번 검증에 적용한다. CI 없음. 다음 점검은 R02 완료 전.

## M043 — null과 optional 부재의 저장 의미 분리

- 관련 오류: E050. JSON에서 생략되는 undefined 비교를 보정하는 M015를 실제 null 삭제에 확대 적용하지 않는다. 저장된 null은 값으로 보존한다.
- 전체 노드 fixture에는 nullable·비기본 enum·복수 layout/kind·자산 참조를 넣는다. 공식 노드가 값을 정규화하면 무손실 bridge를 완화하지 않고 계약에 맞는 명시적 node adapter와 회귀를 적용한다.
- 적용: TufteCodeHighlightNode, 전체 노드 golden, 노드별 실패 원자성 및 React 저장/재열기 검사.

## M044 — facade package의 실제 타입 export 확인

- 관련 오류: E051/M027. 원본 소스의 타입 이름이 facade package에서도 공개된다고 가정하지 않는다. 공개 기본 타입과 명시적 스키마로 계약을 구성하고 typecheck/build 이후에만 후속 검증을 실행한다.
- 실패 명령 뒤 과거 로그를 현재 검증 결과로 보고하지 않는다. 실행 결과/로그의 명령 단위를 구분한다.

## M045 — 동일 wire type의 클래스 등록 충돌 방지

- 관련 오류: E052. class replacement가 기존 type entry를 덮어쓰는 고정 버전 동작을 확인한다. 같은 type을 여러 클래스와 factory로 혼용하지 않는다.
- 공통 TUFTE_NODES와 전용 token factory를 사용한다. 공식 highlighter plugin 연동은 별도 미검증 경계로 기록하고 현재 데이터 왕복 지원과 혼동하지 않는다.

## 2026-10-16 R02 완료 점검

E050–E052와 M043–M045를 코드·골든·검증에 적용했다. 과거 E044의 undefined 비교 대책을 null 삭제에 잘못 확대하지 않았고, validator/strict bridge를 완화하지 않았다. 전체178개(skip0), 브라우저7개, frozen/diff check 통과. 기존 M004/M017/W001의 브라우저·DOM adapter·번들 제한은 유지한다. 다음 R03.d 시작·완료 및 노드/버전 변경 시 다시 점검한다.


## 2026-10-16 R03.d 시작 점검

E001–E052/M001–M045를 점검했다. 기존 migration 경로의 clear 명령 관찰만으로 일반 loader/React 경로를 보장하지 않는다. 실제 registerHistory와 UI 버튼에서 성공/실패·undo/redo·새 문서 첫 수정·반복 로드를 검사한다. CI 없음. 다음 점검은 완료 전.

## M046 — 이력 초기화는 stack뿐 아니라 다음 편집을 검증

- E053: clear 명령 수신/stack 길이 관찰만으로 완료하지 않는다. 새 문서 첫 수정 undo/redo, 반복 로드, 실패 로드 후 redo 유지를 실제 history 구현과 UI에서 검사한다.
- 공개 API의 상태 설치→clear→merge 기준 재설치 순서를 사용한다. listener 중복 호출과 공유 history의 전체 초기화 범위를 통합 계약에 명시한다.

## M047 — editor 통합 double과 실제 구현의 검증 역할 분리

- E054: 통합 메서드가 추가되면 성공 경로 double도 공개 계약을 반영한다. 호출 횟수 검사로 실제 history 의미 검증을 대체하지 않는다. 실패한 선행 검증 후 브라우저를 실행하지 않는다.


## 2026-10-16 R03.d 완료 점검

E053/E054와 M046/M047을 코드·테스트·통합 문서에 반영했다. 전체180개(skip0)와 브라우저7개 통과. baseline 재설치로 생기는 listener 호출 및 공유 history 범위를 명시했다. 기존 OS IME/다른 브라우저/DOM adapter/W001 제한은 유지한다. 다음 R05 시작·완료 및 P단계 전환 시 점검한다.


## 2026-10-16 R05 시작 점검

E001–E054/M001–M047 점검. 자동 삭제/이미지 생성으로 정상 구조를 꾸미지 않고 진단·문제 위치 이동·실행 취소·마지막 정상 구조 복구 UX를 적용한다. 무효 편집 상태는 별도 복구 사본에 보존하고 정본 저장/HTML 생성과 분리한다. M046의 실제 history 회귀를 유지한다. 다음 완료 전 점검.

## M048 — 새 회귀 테스트의 비교 경계를 assertion에 분리

- E055는 M015/M039 재발이다. 무변경 검사는 같은 런타임의 검사 전/후 메모리 값을 비교한다. 저장 fixture 비교는 별도 JSON 값 assertion으로 작성한다. 두 목적을 한 assertion으로 대체하지 않는다.
- 적용: structure-recovery.test.mjs의 33종 구조 검사. null/배열 순서/실제 필드 유실을 보정하지 않는다.

## M049 — 복수 섹션 fixture의 대상 선택

- E056: 구조 반례 생성 시 섹션 위치를 가정하지 않는다. 실제 트리에서 type/식별자로 대상을 찾고 대상 존재를 확인한다. 전체 노드 fixture의 배치를 편집기 계약으로 오인하지 않는다.


## 2026-10-16 R05 완료 점검

E055/E056 및 M048/M049를 적용했다. 저장 JSON/메모리 비교 경계의 재발을 assertion 분리로 보완하고 복수 섹션 fixture 대상을 탐색하도록 고쳤다. check187개와 browser7 통과. 검사/저장/발행 범위, 단일 복구 사본 및 메모리 checkpoint 제한을 명시했다. 다음 R10 시작·완료 및 P단계 전환 때 재점검.


## 2026-10-16 R10 시작 점검

E001–E056/M001–M049 점검. 실제 UI에서 각 format bit와 조합·기존 bold와의 공존·선택 토글·undo/redo·저장 재열기 및 정본 renderer 의미 태그를 검사한다. 밑줄과 취소선 CSS는 결합 class로 둘 다 보존한다. OS 실제 IME/대비 전체 평가는 P6 범위로 남긴다. 다음 완료 점검.

## M050 — 링크 포맷과 링크 컨테이너 교체를 분리 검증

- E057: format 토글의 링크 독립성, 링크 내부 caret 수정, 링크 전체 내용 교체를 각각 구분한다. 전체 선택 삭제/입력이 기존 컨테이너를 유지한다고 가정하지 않는다. 실제 런타임 의미와 테스트 기대값을 맞추고 후속 UX 정책을 문서에 남긴다.

## M051 — 주석 payload 교체에서 컨테이너 정체성 유지

- E058: collapsed edge뿐 아니라 주석 전체 payload의 forward/backward 선택 후 삽입도 검사한다. 같은 note 내부의 완전 선택에만 명시적 child 교체를 적용한다. 교차 주석/본문 범위 삭제의 의미는 변경하지 않는다.
- 실제 clipboard 회귀에서 noteId·kind·format과 주변 본문 보존을 확인한다.

## M052 — canBeEmpty=false 컨테이너의 교체 순서

- E059: 최종 내용뿐 아니라 mutation 중간의 빈 상태도 피한다. 새 자식을 먼저 연결하고 이전 자식을 제거하며 최종 selection을 생존 노드로 이동한다. forward/backward 실제 선택 회귀를 모두 통과시킨다.


## 2026-10-16 R10 완료 점검

E057–E059/M050–M052 반영. 전체 주석 교체의 정체성/중간 빈 상태/선택 유실을 수정하고 실제 clipboard와 양방향 단위 회귀를 통과했다. check189개·browser8 통과. 링크 전체 선택 교체와 내부 수정의 차이를 명시하고, OS 실제 IME/타 브라우저/전체 대비 평가는 P6로 유지한다. 다음 R11 시작·완료 점검.


## 2026-10-16 R11 시작 점검

E001–E059/M001–M052를 검토했다. snapshot alias, 실제 SQLite CAS, 실패 시 rollback, single SELECT snapshot, 공개 포인터와 초안 분리를 적용한다. public 저장 모델은 document/metadata 기존 schema를 암묵적으로 확장하지 않는 별도 snapshotVersion1이다. 메모리 mock 대신 실제 SQLite와 close/reopen 및 오류 주입으로 검증한다. 다음 완료 점검.

## M053 — SQL 조건과 bind 계약의 동시 변경

- E060: CAS 조건을 바꿀 때 parameter 순서 기대값과 실제 DB 의미 테스트를 함께 갱신한다. 문자열/배열 계약 검사만으로 데이터 불변식을 대신하지 않는다. 동일 revision의 생성 시각 변경·갱신 시각 역행을 실제 SQLite와 메모리 구현에서 검증한다.


## 2026-10-16 R11 완료 점검

E060/M053 반영. R11 신규12개는 실제 SQLite 두 연결·영속 재열기·오류 주입·checksum·옵션 소유권·시간 불변식을 포함한다. check201개와 browser8, frozen offline install 및 diff check 통과. source record/metadata를 변경하지 않고 snapshotVersion1 경계를 도입했다. filesystem/D1/GC/redirect/인증과 불확실한 commit 응답 범위를 문서화했다. 다음 R13 시작·완료 및 P단계 전환 점검.

## M054 — 폰트 CSS 선언과 실제 사용 글리프의 식별 구분

- E061: font-family CSS나 document.fonts.check만으로 실제 font 사용을 판정하지 않는다. manifest의 PostScript name과 CDP custom-font glyph 사용을 비교한다. 브라우저 렌더 백엔드가 붙이는 family 표시 접미사는 안정된 font ID가 아니다.

## M055 — 폰트 테이블 메트릭과 실제 shaping 결과 구분

- E062: hmtx 무변경은 정적 데이터 검증이며 브라우저 폭의 단순 합 공식을 보장하지 않는다. 동일 CSS·브라우저로 원본 OTF와 subset WOFF2를 직접 비교한다.
- reference-metrics.json은 고정 원본/해시/도구 버전과 UPDATE_FONT_METRICS=1을 함께 제공할 때만 갱신한다. 일반 검사는 필수 fixture를 생성하거나 누락을 허용하지 않는다. 다른 엔진의 표시 차이를 확인 없이 폰트 손실로 분류하지 않는다.


## 2026-10-16 R13 시작 점검

E001–E060/M001–M053 점검 후 작업을 시작했다. 소유자가 설정한 GPL-3.0-only 유지, 별도 폰트 OFL 및 reserved name 보존 정책을 적용한다. 공식 Adobe 고정 commit/해시를 확인하고, 대표 문자 샘플 WOFF2와 실제 원본 비교로 범위를 한정한다. source family 유지와 수정본 naming을 혼동하지 않는다. 다음 완료 점검.

## M056 — 폰트 비교의 비대상 문자와 fallback 고정

- E063: 대상 한글/한자 외에 Latin/공백/fallback과 CSS 기능도 원본·수정본 양쪽에 동일하게 적용한다. full-font face와 제한 unicode-range face를 그대로 비교하지 않는다. 문자 샘플 외 노트·캡션·표 위치도 함께 검사한다.

## M057 — fallback 가시성과 글리프 가독성의 구분

- E064: CSS 박스/텍스트/폭 존재를 글리프 지원의 증거로 사용하지 않는다. 실제 fallback font 식별과 언어 지원을 확인한다. 기본 환경의 한국어 폰트 부재는 남기며, 별도 fontconfig 성공을 모든 사용자 환경의 성공으로 확대하지 않는다.

## M058 — font readiness 이후 paint 동기화

- E065: 폰트 다운로드/디코딩 완료와 glyph paint 교체를 구분한다. 지연 로드 검사는 fonts.ready와 animation frame을 거쳐 실제 custom font로 바뀌었는지 확인한다.


## M059 — 공식 자료 조회 차단 시 확인 가능한 1차 채널 사용

- E066: 실패한 검색 페이지를 반복 호출하지 않는다. 공식 repository API/ref/raw 파일로 출처·고정 버전·해시를 확인한다. 조회 성공을 제품 실행 성공으로 대신하지 않는다.

## 2026-10-16 R13 완료 및 P2.2 전환 점검

E061–E066/M054–M059를 반영했다. 원본/서브셋의 동일 fallback 정책·실제 custom glyph·font-ready/paint·기본 한국어 fallback 부재를 구분했다. E064 기본 환경 제한 및 기존 OS IME/다른 브라우저/DOM adapter/W001은 유지한다. check201개, browser9개 및 추가 지연/원본/별도 한국어 fallback, package4 tarball 소비·타입, frozen install/diff 통과. R01–R14의 선행 안정화 범위 완료이며 F표나 P2–P7 전체 완료로 확대하지 않는다. 다음 P2.2 작업 시작/완료 및 같은 오류 재발 때 점검한다.


## 2026-10-16 P2.2.a 시작 점검

E001–E066/M001–M059의 원인·조치·제한을 점검했다. 과거 실행 대기 문장은 역사 기록으로 보존하고 현재 판정은 audit 및 후속 보고서를 따른다. 명령은 mutation 전에 selection/부모/자식/속성 보존 조건을 검사하고 undo tag·실제 UI·JSON 경계를 확인한다. root 변환은 자동 수행하지 않고 명시적 명령만 제공한다. P2.2/F표 완료를 명령 일부 구현과 혼동하지 않는다.

## M060 — 구조 반례 fixture는 단계별 노드 구성

- E067/E002: 깊게 중첩된 append 호출 대신 의미 있는 노드를 지역 변수로 구성한다. 새/수정 mjs 테스트는 node --check를 선행해 parser 오류와 제품 회귀 실패를 분리한다.

## M061 — UI 상태 증거의 관찰 시점

- E068: 진단/status는 다음 사용자 동작이 덮어쓸 수 있다. helper가 누르는 버튼의 부수 효과를 확인하고 원래 진단 직후 상태를 관찰한다. 내용 snapshot과 상태 문구 검증 순서를 명시한다.


## 2026-10-16 P2.2.a 완료 점검

E067/E068·M060/M061 반영. 새 테스트 구문 선행 확인과 상태 관찰 순서를 적용했다. 구조 명령은 mutation 전 계약 검사 및 실제 선택/history/DOM/저장/정본 발행을 검증했다. check214개·browser10개·package4개 소비 검사·frozen/diff 통과. P2.2/F01/F02 전체 완료는 유지하지 않으며 해당 a 범위만 체크한다. 다음 P2.2.b 시작·완료 점검.

## 2026-10-16 P2.3 오류 재점검

E059/M052 및 E067/M060의 선행 대책을 그림 주석 명령·회귀 테스트에 다시 적용한다. 실제 테스트 미실행 상태에서는 해결을 verified로 표기하지 않는다.

## M062 — 충돌 재발급 테스트는 고유 ID 공급 계약을 지킨다

- E069: 여러 노드에 대해 ID 재발급을 검증할 때 고정 문자열 ID factory를 사용하지 않는다. 첫 ID가 existing에 추가된 이후 다음 ID가 달라야 한다. 각 결과의 유일성과 changes map을 확인하고 실제 분리된 clipboard 입력과 연결 노드 fixture를 구분한다.

## M063 — 빈 노드 불허 컨테이너의 교체 순서와 선택 보존

- E070/E059: `canBeEmpty=false`인 노드의 자식을 교체할 때 기존 자식을 먼저 전부 제거하지 않는다. 새 자식 추가→새 자식으로 selection 이동→옛 자식 제거 순서를 유지하고 실제 Lexical state/Undo/Redo에서 검증한다. 비슷한 편집 명령을 추가할 때 E059를 다시 검색한다.

## M064 — 클립보드 ID 출처의 상태 전환 관리

- E071: cut ID는 새로운 copy, 다음 paste, 새 cut에서 적절히 무효화한다. cut→copy→paste 및 연속 붙여넣기를 테스트한다. 클립보드 provenance를 추적하지 못하는 외부 앱 변경·취소된 작업은 보장하지 않으며, 보장 범위를 문서화한다.

## M065 — 자동 복구 debounce 종료 처리

- debounce만 사용하는 자동 저장은 pagehide/visibilitychange/unmount 직전의 마지막 변경을 잃을 수 있다. pending EditorState를 별도 보유하고 종료 이벤트에서 동기 localStorage 쓰기를 시도한다.
- 최신 상태를 성공적으로 쓴 뒤에만 pending 참조를 비운다. 저장 실패는 사용자에게 표시하고 정상 문서 슬롯을 덮어쓰지 않는다.
- 종료 이벤트는 강제 종료·OS kill에서 보장되지 않는다. Work 브라우저 검증에 800ms 미만 종료, 숨김, 복귀, quota 실패, 여러 탭 시나리오를 포함한다.

## M124 — document 전체를 교체하는 검증 harness 격리

E134: 보조 harness의 mount/dispose가 body를 교체하는지 읽고 주 UI 수명과 분리한다. 별도 탭에서 canonical DOM 재열기를 수행하고 종료한다. 주 편집기를 재생성하거나 locator timeout을 늘려 원인을 숨기지 않는다. 실제 주 UI 후속 명령을 포함해 재검증한다. 종료에 E133/M123과 M122의 history/선택 범위를 재점검했고 다음 C2 키보드/포커스 검증에서 적용한다.

## M125 — wrapper 없는 노드의 속성 지원 분리

E135: 자식만 반환하는 renderer 경로는 schema 공통 필드를 자동으로 지원한다고 간주하지 않는다. nondefault direction/format/indent를 출력·명시 진단 중 하나로 처리하고 경로 포함 html:null·입력 불변성 회귀를 둔다. 저장 capability와 발행 capability를 나눠 저장 원본을 지우지 않는다. root 새4개 거부/기본값1개/editor 저장1개를 실행했다. 시작/종료에 E128/M118·E133/M123·E134/M124와 schema/profile 구분을 점검했다. 다음 목록 start/value의 조건부 출력 대조에서 적용한다.

## M127 — 누적 테스트의 실제 실행·데이터/이력/포커스 경계

E137/E138: 테스트 파일 작성만으로 통과 처리하지 않는다. 전체 단위와 모든 browser 파일을 각각 실행하고 실패 뒤에도 나머지 파일 결과를 회수한다. 첫 실패/최종 재실행·timeout을 구분한다. DOM selection은 의도한 TextNode와 section 소속을 확인한다. inspector로 이동한 focus를 복구하고 무효 명령의 focus 유지와 성공 명령의 복귀를 구분한다.

fixture는 실제 Lexical factory와 canonical exporter로 구성하고 strict importer의 손실 진단을 우회하지 않는다. load 후 History 등록 테스트는 공개 current entry를 초기화하거나 History를 먼저 등록한다. 구조 삽입은 명시적 history 경계와 commit 후 focus로 검증한다. 파생 listitem.value는 실제 start/nested-container 순번과 대조하고 ul의 임의 번호 속성과 구분한다.

E004/E005/M004의 공식 shell 설치→smoke, E124/M113의 동일 venv pytest/HTTP, E133/M123의 실제 Undo/Redo, E134/M124의 독립 DOM harness와 E135/M125의 fail-closed 출력 정책을 시작/종료에 점검한다. 실제 OS IME/스크린리더·자산 등록 미구현은 자동화 통과로 해결하지 않는다.

## M128 — 자산 UI의 상태·저장·타이머 실행 게이트

E139: workspace 직접 의존성 추가 시 manifest/lockfile을 함께 갱신하고 frozen install→build 결과를 먼저 회수한다. effect dependency array의 상태는 해당 hook 앞에 선언한다.
E140: 로컬 catalog 개수와 외부 hostAsset 참조 존재를 구분해 envelope 저장 경로를 선택한다. 검사 출력은 별도 조립하지 않고 strict exporter의 같은 envelope를 사용한다. 새 UI로 바뀐 접근성 이름/실제 focus 순서를 명시 이관하고 문서 무변경 검사는 유지한다.
E141: 취소/성공 close로 generation을 무효화하면 loading 해제 책임도 close에서 가진다. 같은 창 재열기·두 번째 연결을 검사한다. timer 테스트는 load 후 pauseAt/runFor로 실제 시간 혼입을 차단하며 두 이미지/두 revision fixture의 실패·성공 조건을 각각 확인한다. 기존 M004/M113/M123/M124/M127의 환경·같은 Python·실제 이력/DOM/독립 탭 규칙을 시작/종료에 점검한다.

## M129 — 비동기 이미지 변경의 UI·저장·노드 선택 검증

E142: manual supersession을 지원하면 실제 UI 버튼도 pending 중 사용할 수 있어야 한다. stable accessible name과 aria-busy로 상태를 분리한다. 자동 갱신 coalescing·수동 새 generation·stale 응답 차단을 실제 버튼으로 검사한다.
E143: 저장 확인창을 명시 승인하고 checkpoint의 실제 새 값을 검사한다. 교체 대상은 이전과 다른 revision을 선택하며 다른 이미지 JSON/host identity를 그대로 비교한다. 단순 some(revision) 존재 검사나 과거 저장본으로 보존을 주장하지 않는다.
E144: 클릭 이미지가 실제 Lexical NodeSelection인지 연결하고 native Backspace 후 저장 JSON에서 삭제를 확인한다. 늦은 응답은 삭제된 key/바뀐 locator에 적용하지 않으며 fixture의 나머지 요청은 완료시켜 최종 상태를 검사한다. 기존 M004/M113/M123/M124/M127/M128의 환경·고정 시계·이력/독립 DOM·저장 계약을 시작/종료에 재점검한다.

## M130 — 공통 편집기 예제의 타입·실제 선택·가상 시계 게이트

- E145: 새 브라우저 fixture의 전역 harness는 Window 인터페이스 확장으로 선언한다. 정적 대조만으로 TypeScript 통과를 주장하지 않고 frozen install→전체 build/typecheck 결과를 먼저 회수한다.
- E146/M127: 노트 삽입 테스트는 padding/컨테이너 좌표를 selection 근거로 사용하지 않는다. 실제 편집 TextNode를 클릭한 뒤 DOM selection의 note ID를 단언하고 최종 canonical JSON과 다른 인스턴스 보존을 확인한다.
- E147/M128: pause한 가상 시계에서 즉시 예약된 callback은 `runFor(0)`으로 실행한다. 초기 callback과 다음 만료 경계를 구분하며, 임의의 1ms를 더해 경계 기준을 이동하지 않는다. 최초 연결뿐 아니라 remount도 같은 규칙을 적용한다.
- 이번 실행 시작/종료에 E139–E144/M127–M129의 빌드 선행·공식 browser smoke·동일 Python·Undo/저장/독립 DOM·늦은 응답 차단을 점검했다. 다음 공통 편집기 이관에서도 같은 게이트를 적용한다.

## M132 — 노트 클립보드의 실제 선택과 폰트 기준 환경 고정

- E149/M127/M130: `End`는 논리 노트 끝을 뜻하지 않는다. 노트 TextNode 끝의 Range와 실제 선택의 note ID를 검사하고, 본문 paste 목적지는 노트 자손을 제외한 직접 자식 TextNode로 선택한다. DOM 개수와 분리해 controlled JSON의 linebreak·rich payload·copy/cut identity·중첩 거절/형제 불변성을 검사한다.
- E150/M055/M057: CJK subset 메트릭과 혼합 텍스트의 라틴 공백 fallback을 구분한다. 실패에 실제 CDP font/폭을 확보하고 기준값을 덮어쓰지 않는다. Linux DejaVu 참조 환경은 해당 browser process의 FONTCONFIG_FILE로 고정하고 명시적 사용자 환경은 존중한다. 다른 OS 및 한글 시스템 fallback 수락을 이 성공으로 대체하지 않는다.
- 실행 시작/종료에 E139–E148/M127–M131을 점검했다. 빌드 선행·공식 shell smoke·같은 Python 환경·실제 Undo/DOM·가상시계 경계를 유지했고, E148의 버튼/키보드·독립 콜백·cleanup은 실제 브라우저에서 수락했다. 다음 공통 편집기 이관에도 적용한다.

## M133 — 클릭 중 timeout의 최초 증거와 동일 소스 단독 재실행 구분

E151: visible/enabled/stable 확인 후 실제 click 단계에서 timeout이 나면 전수 실행의 첫 로그·소스·제한을 보존한다. 나머지 결과를 먼저 회수하고 동일 코드/시간 제한으로 한 번 단독 재실행해 재현성을 구분한다. 단독 성공만으로 원인을 환경 탓으로 확정하거나 오류 자체를 해결 처리하지 않는다. 재발 시 click trace/브라우저 이벤트·선택/페이지 오류와 실행 자원을 함께 확보해 원인을 좁힌다. 이번 실행에서 E139–E150/M127–M132의 빌드 선행·공식 shell·같은 Python·실제 selection/Undo·타이머·폰트 참조 조건을 재점검했다.

## M134 — YouTube 입력 URL 변환과 편집기 재생 검증

E152: `TufteBlockMenu.tsx`에서 승인된 YouTube 호스트의 영상 ID를 확인한 뒤 저장용 임베드 URL로 변환한다. 문서의 URL 검증 규칙을 유지한다. `packages/lexical/src/EmbedNode.ts`에서 편집기와 HTML 내보내기의 iframe 생성 코드를 공유한다. 브라우저에서 삽입 버튼의 상태, 생성된 URL, 재생 시간 진행을 확인한다. 서버가 이전 모듈을 반환하면 새 서버에서 수정된 필드와 DOM을 확인한다.

## M135 — 편집기의 자동 변환을 포함해 실제 발행 경로 검증

E153: Playground 확장이나 노드 변환을 변경할 때 고정 Tufte 예제를 열고 실제 툴바로 내용을 추가한 뒤 정본 JSON 및 순수 HTML 렌더러로 왕복한다. 편집기의 편의 기능이 발행 불가 노드나 속성을 자동으로 만들지 않는지 확인한다. 명시적 사용자 데이터는 JSON에 보존하고, 발행에서 지원하지 않는 경우 위치가 있는 진단으로 차단한다. `playground/test-document-roundtrip.mjs`에서 실행한다.

## M136 — 실제 블록 조작 경로와 메뉴 지원 범위 함께 검증

E154: 메뉴는 결과가 없는 상태에서도 Escape로 닫고 포커스를 복귀시킨다. 드래그 표시선과 DOM 이동은 동일한 좌표계와 선후 판정을 공유한다. 실제 포인터 드래그, 키보드 메뉴 탐색 및 취소, 클릭한 블록과 이전 커서의 분리, 허용·거부 드롭의 이력을 `playground/test-block-operations.mjs`로 확인한다. 고정 Tufte CSS 예제와 현재 발행 계약에 따라 메뉴 항목을 관리한다.

## M137 — 인라인 자식 노드의 클릭 선택과 속성 편집 경계 확인

E155: 속성 편집 메뉴에서 텍스트 범위 선택과 단일 장식 노드 클릭 선택을 각각 확인한다. 클릭한 노드의 편집 범위를 부모 구조에서 찾은 다음, 기존 명령이 요구하는 선택 계약으로 연결한다. 실제 이미지 클릭과 속성 변경 후 저장·발행 결과를 브라우저 회귀에 포함한다.

## M138 — 노트 메뉴와 명령의 삽입 위치 공유

E156: 툴바와 우클릭, 명령이 같은 부모·캐럿 검사를 사용한다. 노트 중첩과 링크 내부 등 금지 조건 및 quote의 마지막 출처 조건을 유지한다. 서로 다른 메뉴 경로로 사이드노트·마진노트를 삽입한 뒤 실제 발행 HTML의 인접 관계와 ID, 마지막 출처를 검증한다.

## M139 — 전체 폭 그림의 캡션과 노트를 포함한 경계 검사

E157: 본문 폭↔전체 폭을 실제 메뉴로 전환하고 캡션과 마진노트를 포함해 발행한다. 공식 CSS의 760px 경계 양쪽에서 그림 너비, 출판 페이지의 가로 넘침, 다음 전체 폭 블록과 앞 노트의 배치를 검사한다. 해당 회귀는 `playground/test-layout-roundtrip.mjs`에 포함한다.

## M140 — 표 외곽과 셀 치수·스크롤을 따로 검증

E158·E161: 열·행·셀 치수를 UI에서 바꾸고 열 개수가 불일치하는 입력을 거부하는지 확인한다. 발행된 헤더·셀·치수를 DOM에서 대조하고 편집기와 발행 모두에서 가로 스크롤이 표 안에 있는지 검사한다. 포커스·입력 방식별 스크롤 검증을 구분하며, 방향키와 스크린리더는 실제 환경에서 수락한다. `playground/test-layout-roundtrip.mjs`를 사용한다.

## M141 — 코드 변환 전후의 언어·강조·공백 검증

E159: 기존 강조 토큰을 포함한 문서를 열고 편집 및 첫 발행 후에도 해당 토큰·언어가 유지되는지 확인한다. 같은 JSON을 재열어 발행 결과를 대조한다. 인라인 코드, 탭·줄바꿈·들여쓰기, 긴 줄 스크롤도 실제 편집기를 거치며 새 하이라이터를 도입할 때 동일 회귀를 실행한다.

## M142 — 래퍼 종류와 뷰포트별 실제 iframe 비율 검증

E160: figure 16:9와 div 4:3을 CSS가 로드된 발행 페이지 및 편집기에서 각각 측정한다. 허용 공급자의 URL·제목과 거부된 호스트, 재열린 비디오의 속성 편집도 확인한다. 자동화에서는 공급자 응답을 대체해 배치를 격리하고 실제 재생 검증은 따로 기록한다.

## M143 — ImageQuilt와 관리 자산을 모두 포함한 그림 편집 회귀

E162: 삽입·기존 그림 속성·우클릭·폭 전환을 실제 Playground 메뉴로 실행한다. 일반 그림은 잘못된 치수 입력을 막고, 관리 자산은 URL·치수를 보호하며 대체 텍스트를 편집한다. JSON과 발행 HTML에서 캡션·치수를 함께 확인한다. `playground/test-responsive-publication.mjs` 참조.

## M144 — 공식 분기점과 장문 넘침을 함께 확인

E163: 375·759·760·761·1440px에 긴 목록, 그림, 표와 두 노트 종류를 배치한다. 편집·발행의 문서 스크롤 폭 및 노트의 본문·여백 위치, 모바일 터치와 키보드 토글을 확인한다. 장문 줄바꿈 변경 후 코드·표의 내부 스크롤도 재검증한다.

## M145 — 테마와 웹 폰트 실패를 조합한 검사

E164: 브라우저에서 밝은/어두운 모드를 비교하고 웹 폰트 요청을 차단한다. 실제 차단 여부, 한글 serif/sans 후보 순서 및 배경색·폭을 판정한다. 실제 기기별 글리프와 보조기술 확인은 별도로 기록한다.

## M146 — 반복 글의 ID와 미리보기·발행 링크를 각각 검사

E165: 동일한 문서/제목/노트 ID가 든 글을 반복 추가한다. 합본 렌더의 ID 유일성 및 링크의 같은 article 대상, label과 input 연결, 토글 상태와 카운터 격리, 긴 노트의 글 경계, 잘못된 추가 파일을 테스트한다. iframe 안에서는 링크를 직접 클릭하며 다운로드 HTML은 일반 fragment 주소를 확인한다.

## M147 — 열린 팝업에서 편집기 포커스를 보존한 상태의 Escape 확인

E166: 메뉴 항목뿐 아니라 편집기에 포커스가 남은 상태에서도 Escape가 닫기와 메뉴 버튼 포커스 복귀를 수행하는지 검사한다. 후속 블록 hover 및 aria-expanded를 함께 확인한다.

## M148 — 깨끗한 브라우저에서 첫 저장을 별도 검사

E167: 테스트가 Open Tufte Sample로 초기화하기 전에 기본 편집기 문서를 저장하고 발행한다. upstream 설정을 갱신할 때 개발 호스트의 기본 초기화와 사용자 지정 빈 문서 모드를 구분한다.

## M149 — DOM 선택과 Lexical 선택의 반영 시점 분리

E168: 합성 클립보드 입력은 DOM Range 지정 후 브라우저의 selectionchange 처리를 기다린다. 복사된 note ID와 붙여넣기 이후의 새 ID·이미지 속성을 확인하고 운영체제 클립보드 검증은 별도 표기한다.

## M150 — 브라우저·실기기·보조기술의 실행 증거 분리

E169. macOS 두벌식 검증은 잠금 해제된 로컬 콘솔, 키 전송 권한, 독립 Brave PID의 전경 상태 및 선택된 두벌식 소스를 먼저 확인한다. `pnpm test:macos-korean-ime`에서 조합 기록과 JSON·HTML 왕복을 함께 검사한다. 화면 잠금으로 차단되면 잠금이 해제된 뒤 재검증한다. [재현 방법](P6_VERIFICATION.ko.md#macos-한국어-ime-확인)

E169: 엔진·브라우저 버전, 뷰포트와 터치 에뮬레이션, 물리 기기의 사용 여부를 기록한다. 접근성 트리와 실제 스크린리더 낭독을 나누고, 글꼴 스택 선언과 실제 glyph를 구분한다. 환경 때문에 재현할 수 없는 항목에는 세션 오류와 재검증 조건을 남긴다.

E169 · 2026-12-26 P3.2. `page.bringToFront()` 후 Swift가 독립 Brave의 AXTextArea 제목까지 확인한다. `pnpm test:macos-korean-ime`에서 조합 시작·갱신과 확정 키의 신뢰 플래그를 요구하고 종료는 음절별 순서·내용, 키 상태 전환, 본문과 재발행 결과로 검증한다. 조합 중 ⌘⇧X의 실제 키 수신과 취소선 부재도 확인한다. Brave·macOS 갱신 시 두 경우를 다시 실행하고 종료 플래그가 달라지면 빈 contenteditable과 비교한다.

E169. 두벌식 블록 검사는 --blocks로 독립 실행하고 KeyF 이후에도 실제 조합 상태인지 확인한다. 영문 수신이나 조기 종료 시 단축키 성공을 추정하지 않는다. 다음 점검은 다른 입력이 없는 로컬 콘솔에서 기본 공백·단축키 두 경로의 수신 키와 조합 종료 시점을 대조한다.

E169. macOS 실행 루프를 처리한 뒤 각 키 직전 전경 PID, 접근성 편집 영역, 두벌식 ID를 확인한다. 소스 변경(3), 전경 이탈(6), 편집 영역 이탈(8)을 분리한다. 자모 키 순서와 keyup 조합 상태도 검증한다. Brave나 OS 갱신 및 재발 시 기본 연속 검사와 강제 전환 검사를 반복한다. 중단은 수락에서 제외한다.

## M151 — 실제 한글 서브셋과 라틴 글리프 검증

E170: 소스의 고정 SHA-256과 빌드 도구 버전을 확인하고, 각 WOFF2의 cmap 및 원본 hmtx를 대조한다. OFL 원문과 이름 변경 이력을 폰트와 함께 패키징한다. 편집기·미리보기·발행에서 동일 자산을 사용하고, 혼합 문장과 로딩 차단 시의 한글 대체 및 ET Book 선택을 검사한다.

## M152 — 폰트 로딩을 확인한 뒤 렌더 글리프 판정

E171: 라틴 전용 fixture와 한글 혼합 fixture를 분리한다. 미리보기의 외부 CSS가 적용되어 FontFace가 등록된 뒤 브라우저 로딩 상태를 확인한다. Chromium의 실제 사용 글꼴 판정은 DOM 요소의 가시성과 구분한다.

## M153 — 발행 페이지와 샌드박스 미리보기의 스타일 적용 확인

E172: 발행 호스트에서는 상대 URL을 가진 외부 스타일시트를 사용한다. 미리보기는 동일한 소스의 규칙을 샌드박스 안에서 적용하고 자산 경로를 명시한다. iframe의 HTTP 상태와 실제 FontFace 등록·선택을 별도로 검사한다. `playground/test-korean-fonts.mjs`의 정상 로딩 및 차단 시나리오에 두 경로를 포함한다.

## M154 — 스크립트 유무를 나눠 표의 키보드 이동을 검증

E173: 기본 article에서 Tab으로 첫 행의 각 열에 접근하고, 호스트 보조 스크립트를 적용하면 포커스된 스크롤 영역에서 ArrowLeft·ArrowRight로 이동하는지 확인한다. 표와 헤더 의미, 문서 전체의 가로 스크롤 위치를 같이 확인한다.

## M155 — 조합 중 명령 양보와 브라우저 기본 입력을 구분

E174: 조합 Escape를 rich-text 기본 blur로 넘기지 않는다. OS 조합 취소는 허용한다. 동일한 노트에서 조합 Escape 뒤 포커스 유지와 일반 Escape 뒤 본문 복귀를 자동 검사한다. 실제 OS 입력기는 별도 검증으로 표시한다.

## M156 — 자산 회귀의 캐럿·이력·발행 제한 전제를 고정

E175: 브라우저 fixture는 OS별 Home/End 기본 동작 대신 원하는 DOM 위치에 캐럿을 놓고 선택 반영을 확인한다. 등록 전에 생성한 문서의 Undo를 검사할 때 초기 스냅샷을 이력에 넣는다. 발행 실패 회귀는 현재 프로파일에서 실제로 지원하지 않는 속성을 사용한다.

## M157 — 외부 플레이어 로드와 실제 영상 재생을 분리

E176: 라이브 플레이어의 HTTP 200과 표시만으로 통과 처리하지 않는다. 같은 샌드박스·referrer 정책을 사용한 페이지에서 재생 시각 증가를 확인한다. 실물 기기 및 운영 호스트가 없으면 브라우저 에뮬레이션과 로컬 공급자 fixture 결과를 그 범위로 기록한다.

## M158 — 선택 대상의 소유 노드와 비동기 응답 교체 검증

E177. 선택기의 브라우저 회귀에 대체 텍스트가 같은 두 그림을 두고 각 캡션, 대상 기본값, 교체한 그림만 변경된 JSON과 발행 HTML을 검사한다. 단위 테스트는 로딩 중 이미지가 다른 figure로 이동하면 교체를 거부하는지 검사한다. 운영 공급자 연동 때 동일한 테스트 시나리오를 실제 계정과 자산으로 다시 실행한다.

반복 실행은 `pnpm review:regression E177`를 사용한다. 수정 전후 증거와 남은 조건은 E177를 참조한다.

## M159 — 코드 전용 발행 경로의 서식 지원 범위 명시

E178. `packages/render/src/profile.ts`에서 코드 자식의 비기본 서식을 거부한다. `packages/render/test/render.test.mjs`에서 진단 경로와 HTML 미생성, 입력 불변을 검사한다. `packages/document/test/document.test.mjs`는 필드 대조표를 등록 타입 전체와 비교한다. 코드 렌더링에서 지원하는 속성을 변경할 때 표와 회귀를 함께 갱신한다.

반복 실행은 `pnpm review:regression E178`를 사용한다. 수정 전후 증거와 남은 조건은 E178를 참조한다.

## M160 — 브라우저 단축키와 Node 패키지 위치

E179. 브라우저 회귀의 복사·잘라내기·붙여넣기·실행 취소에는 ControlOrMeta를 사용한다. 노트·캡션·표 회귀에서 커서 시작/끝은 fixture DOM 범위로 지정하며, 그 뒤에는 실제 키 입력으로 편집 동작을 검증한다. 비슷한 이름의 버튼은 정확한 접근성 이름으로 찾고, 렌더 완료를 기다린 뒤 버튼 개수를 단언한다. Node 회귀에서는 `packages/lexical/package.json`을 기준으로 Lexical을 해석한다. 둘을 포함한 회귀를 실행한 뒤 변경 결과를 기록한다.

## M161 — HTML 비교에서 같은 발행 스타일 범위 사용

E180. `tests/server-browser.mjs`에서 편집기 HTML의 비교용 article에도 `tufte-article`을 붙인다. 실제 발행 HTML의 클래스가 빠지면 다섯 폭의 측정이 다시 실패한다. 다른 발행 스타일 범위가 추가될 때 비교 대상에도 해당 범위의 공식 진입점과 같은 구성을 적용한다.

## M162 — 원본과 서브셋 글꼴의 렌더러 조건 일치

E181. Linux 기본 실행은 기존 기준값을 유지한다. 다른 OS에서 원본을 제공한 실행은 SHA-256을 확인하고 같은 브라우저가 그린 원본과 서브셋을 비교한다. macOS에서 `FONT_SOURCE_DIR`에 고정 원본이 있는 폴더를 지정하며 `UPDATE_FONT_METRICS`는 켜지 않는다.

## M163 — 메뉴가 렌더된 뒤 포커스가 이동하기 전 Escape 처리

E182. `BlockContextMenu`에서 열려 있는 메뉴의 Escape는 편집기 캡처 단계 또는 메뉴 핸들러에서 처리한다. `tests/contextual-ui-browser.mjs`는 본문 우클릭 후 항목 포커스를 강제하지 않고 바로 Escape를 누르고 대상 문단으로 돌아오는지 확인한다. Home·End·Tab 등 메뉴 키의 검증은 실제 키를 유지한다.

## M164 — 원본과 제품의 영상 비율 계약을 각각 검증

E183. `tests/upstream-full-document-roundtrip-browser.mjs`에서 공식 규칙과 발행 규칙의 높이, 본문/모바일 너비 및 iframe의 래퍼 채움을 6개 폭에서 검사한다. 원본의 레거시 주소를 정본에 직접 입력하면 정확한 경로에 `UNSAFE_EMBED`가 반환되며 기존 편집기가 유지되고 HTML 생성을 차단한다.

## M165 — 픽셀 기준 정규화를 문서화된 위치에 한정

E184. `tests/upstream-full-document-visual-browser.mjs`의 서버에서 발행 글꼴 CSS를 제공한다. 기준 보정은 기존 DOM 비교가 허용한 `mn-demo` 제어부 공백 두 개와 이미 검증한 영상 높이·코드 예시에 한정한다. 원본 파일을 수정하거나 영상 밖의 픽셀을 가리지 않는다.

## M166 — 노트 종류 변경 시 ID·자식·선택과 부모 계약 확인

E185. `SET_TUFTE_NOTE_KIND_COMMAND`가 스키마상 허용된 부모에서만 노트를 교체하고 기존 자식을 옮긴다. 단위 시험에서 링크·강조·이미지·선택 범위 보존과 그림 노트 변환 거부를 검사한다. Playground 왕복은 실제 툴바·우클릭 메뉴, Undo/Redo, JSON 재열기와 발행된 노트의 종류·이미지 치수·접근 가능한 토글을 확인한다.

## M167 — 그림 자산 교체 전 소유 노드와 원본 치수 검증

E186. figure 키·이미지 키·스냅샷과 현재 문서의 자산을 확인한 뒤 하나의 이력으로 교체한다. ImageQuilt 원본 치수는 로컬 자산의 너비·높이를 사용한다. 누락·삭제·오래된 대상을 거부하고 정상 교체에서는 나머지 figure 구조를 보존한다. `pnpm review:regression E186`과 브라우저의 `playground/test-responsive-publication.mjs`로 검증한다.

## M168 — 캡션을 편집·정본·발행 의미 구조에서 함께 검증

E187. Playground overlay를 바꾼 검증에서는 실행기로 캐시에 반영된 진입점을 확인한 뒤 브라우저를 사용한다. 표 레이아웃의 선택 캡션을 같은 표의 치수 편집 화면에서 변경한다. 정본과 Lexical에서 보존하고, 발행 시 이스케이프된 native caption과 스크롤 영역의 이름으로 사용한다. `pnpm review:regression E187`과 `playground/test-layout-roundtrip.mjs`에서 잘못된 캡션, 재열기, 접근 가능한 이름과 좁은 화면 스크롤을 검사한다.

## M169 — Playground 변경의 진입점 타입 검사

E188. `pnpm typecheck:playground`가 현재 overlay를 캐시에 반영하고 Vite에서 쓰는 진입점과 타입 선언을 검사한다. 워크스페이스 타입 검사에 포함되지 않는 Playground 변경에서 이 명령을 함께 실행한다. `pnpm review:regression E188`로 같은 검사를 반복할 수 있다.

## M170 — HTML 변환 시 허용 구조·원본 범위·출판 정책을 같은 경로에서 검증

E189. `packages/document/src/htmlMediaFragment.ts`는 인식한 구조와 실제 입력 범위를 대조하고, 위치 진단이나 오류가 있으면 부분 결과 없이 거부한다. 외부 조각을 DOM에 붙이지 않으며, JSON·편집기·발행이 영상 URL 검사와 iframe 정책을 공유한다. `pnpm review:regression E189` 및 `playground/test-html-media-import.mjs`로 순수 변환과 제품 진입점을 각각 검증한다.

## M171 — HTML 구조는 DOM에서 비교하고 문서 무변경 증거를 독립적으로 확인

E190. 입력과 발행의 중요 속성, 노드, 코드 문자열은 DOM으로 비교한다. 거부마다 편집 DOM을 대조하고 거부 시퀀스 전후의 JSON·발행 HTML은 완전 일치를 요구한다. 다운로드 대기가 실패하면 당시 편집기 상태 메시지를 같이 기록한다. Playground 서버를 가동한 뒤 `pnpm review:regression E190`으로 반복한다.

## M172 — 코드 속성과 토큰의 의미를 두 HTML 경계에서 비교

E191. 같은 정본 문서의 순수 발행과 실제 Lexical 보조 HTML을 DOM으로 파싱해 언어·토큰·서식·공백을 대조한다. `pnpm review:regression E191`에서 최초 누락을 검출했던 검사를 재실행한다. 미리보기와 합본 발행은 `pnpm test:p23e`로 확인하고 샌드박스용 fragment 주소만 정규화한다.

## M173 — 고정 원본의 HTML 문법과 파서 보정 탐지 회귀

E192. 원본 위치 범위를 점검하고, 규격상 생략 가능한 문단 종료와 명시적 문서 끝 공백만 허용한다. 고정 공식 예제의 활성 레거시 영상에 정확한 위치를 반환하고 안전 입력은 원본 전체를 보존하는지 검사한다. 거부 fixture는 파서가 이동한 표 텍스트, 삽입한 tbody, 끊어진 노트 등을 포함한다. `pnpm review:regression E192`.

## M174 — 반응형 표 fixture의 실제 overflow 조건 확인

E193. 요구하는 모든 폭에서 열 합계가 스크롤 영역보다 큰 fixture를 사용하고 `scrollWidth`와 `clientWidth`를 비교한다. 문서 자체는 뷰포트 너비를 넘지 않아야 하며 표의 접근 가능한 이름과 헤더도 유지돼야 한다. `pnpm review:regression E193`.

## M175 — Lexical transform 이후에 유지될 목록만 가져오기

E194. 순번 점프와 인접한 같은 종류 목록은 소스 위치와 함께 거부한다. 지원되는 목록 start는 JSON과 HTML에서 회귀 검사한다. 제품 회귀는 거부 상태 메시지·편집 DOM·저장 JSON·Undo/Redo를 독립적으로 확인한다. `pnpm review:regression E194`.

## M176 — 변환 서브패스의 선언·소비와 등록 ID 동시 검증

E195. 일반 빌드와 Playground 타입 검사에서 변환 코드를 검사하고, 실제 tarball 소비 테스트에서 HTML 변환 서브패스의 런타임·TypeScript 선언을 불러온다. E/M 기록을 작성한 뒤 해당 사례를 등록하고 `pnpm check:regression-review`를 실행한다. `pnpm review:regression E195`.

## M177 — 저장 마이그레이션 전 깊이·descriptor 검증

E196 및 E036. 형식 검사와 마이그레이션의 공통 입력 검사에서 제한을 적용하고 예외를 진단으로 돌려준다. 깊은 객체, 배열 접근자 미호출, 지원되지 않는 노드 버전과 원본 보존을 단위 테스트로 확인한다. 버전이 잘못된 SQLite 백업을 복원할 때 저장된 리비전과 파일 바이트가 유지되는지도 다시 검사한다. `pnpm review:regression E196`.

## M178 — 저장 envelope와 편집 본문 사이의 실제 왕복 검사

E197. v1 구형 노트와 v2 format 1을 파일 선택기로 열고 저장 JSON·발행 HTML·합본 미리보기를 비교한다. schemaVersion, editorFormat.formatVersion, Lexical 노드 version을 각각 바꾼 입력의 위치 진단과 문서·Undo/Redo·원본 파일 보존을 검사한다. `pnpm review:regression E197`.

## M179 — JSON 파일을 바이트부터 검증

E198. 편집기와 합본 미리보기가 같은 엄격한 UTF-8 디코더를 사용한다. 백업에는 제한된 바이트 읽기를 사용한다. 문법상 정상일 수 있는 바이트 손상, 실제 잘린 JSON, 읽기·파싱 한도, 거부 뒤 원본 바이트와 기존 미리보기를 검사한다. `pnpm review:regression E198`.

## M180 — 새 파일 선택 시작 시 기존 읽기를 무효화

E199. 선택 창이 열리는 시점에 이전 요청을 무효화한다. 보류된 오래된 읽기를 새 선택 취소 뒤에 완료시키고 DOM·JSON·발행·Undo/Redo를 검사한다. `pnpm review:regression E199`.

## M181 — 백업 닫기 실패에도 임시 파일 정리 경로를 실행

E200. 이 호출이 생성한 임시 파일만 정리한다. 닫기 오류에 더해 임시 쓰기·동기화·교체 실패 각각에서 이전 파일의 바이트와 남은 파일 목록을 독립적으로 비교한다. `pnpm review:regression E200`.

## M182 — 백업 읽기와 쓰기에 같은 바이트 한도 적용

E201. 쓰기 전 인코딩된 UTF-8 크기를 확인한다. 기존 파일 크기를 한도로 놓고 초과 쓰기가 실패한 뒤 기존 파일을 다시 읽어 복원 가능성을 검사한다. `pnpm review:regression E201`.

## M183 — 개발 서버가 읽는 공용 산출물의 재빌드를 브라우저 회귀와 분리

E202. 브라우저 검사가 끝나면 다음 `pnpm build` 포함 검사 또는 overlay 갱신을 실행한다. 공용 산출물을 사용하는 검사라면 하나의 실패 전파 명령으로 순서를 유지한다. 브라우저에서 뜻밖의 재탐색이 관찰되면 다른 빌드의 실행 시간과 최초 오류를 함께 기록한다. 같은 조건에서 `pnpm test:browser`를 단독으로 다시 실행한다.

## M184 — 영문 명령 이름·아이콘·단축키와 실제 편집 동작 검사

E203. 툴바와 + 삽입·우클릭의 공통 동작은 하나의 action 정의를 사용하고, 메뉴별 대상과 가용성은 각 진입점의 정책을 따른다. 버튼 접근성 이름은 영문 동작 이름으로 유지하고 키 안내를 `aria-keyshortcuts`에 제공한다. macOS·Windows·Linux 플랫폼 값에서 키 입력과 Undo/Redo 및 브라우저 예약 키 미처리를 검사한다. `pnpm review:regression E203`.

## M185 — Lexical 설정 분기의 정리 함수 계약을 Playground 타입 검사로 검증

E204. overlay 경로의 확장 설정을 바꿀 때 `pnpm typecheck:playground`를 먼저 실행한다. 설정에 맞게 등록한 단축키 listener의 정리 함수를 반환하도록 타입과 실제 실행을 함께 검증한다. `pnpm review:regression E204`.

## M186 — DOM에서 준비한 선택과 서식 결과를 각각 확인

E205. 테스트의 DOM 선택을 프레임에 반영한 뒤 범위 길이와 실제 키 입력 결과를 확인한다. 테스트가 실패하면 플랫폼 값을 증거에 포함한다. 타임아웃 상한과 실제 서식 단언은 유지한다. E203의 WebKit·Brave 회귀에서 같은 경로를 확인한다.

## M187 — 메뉴가 열린 상태의 아이콘과 단축키 표기 검증

E206. 메뉴 버튼과 우클릭 그룹의 아이콘, 각 플랫폼의 실제 사용 키와 메뉴 줄의 키 표기 및 접근성 속성을 함께 확인한다. macOS의 Command와 Windows의 Ctrl 및 Redo 대체 키를 구분하고, 실제 편집·Undo/Redo 결과와 375px 메뉴 영역 안의 키 표시를 검사한다. `pnpm review:regression E206`.

## M188 — 지원하는 텍스트 범위에서만 Tufte 선택 명령 제공

E207. 선택 위치와 현재 편집 가능 상태를 명령 직전에도 확인한다. 비어 있거나 접힌 범위, 노트 내부·코드 블록·조합 중 상태, 제목의 제한을 검증한다. 역방향으로 선택해도 본문을 보존하고 읽기 순서의 끝에 노트를 붙이며 Undo/Redo와 저장·재열기·발행을 회귀 검사한다. `pnpm review:regression E207`.

## M189 — 플로팅 툴바의 포커스 이동·Escape와 기본 편집기 이벤트 검증

E208. 툴바 DOM ref를 안정화하고 포커스 이동은 도착한 대상을 검사한다. 툴바가 열린 편집기에서 Escape를 소비해 Lexical의 기본 blur로 이어지지 않도록 한다. 브라우저 키보드 진입·방향키·Enter·Escape를 실제 키 입력으로 검사한다. E207 등록 회귀를 사용한다.

## M190 — 합성 조합과 실제 편집·발행 시나리오의 상태 간섭 방지

E209. 툴바가 열린 상태에서 합성 조합 시작을 보내 숨김을 검증한다. 다른 편집 동작의 정상 상태는 그 전에 비교하며, 실제 운영체제 조합 종료 재현은 해당 환경에서 확인한다. E207 등록 회귀를 사용한다.

## M191 — 블록 변환 전에 앵커·문단 서식의 보존 가능 여부 확인

E210. 블록 교체 명령과 메뉴 노출이 같은 보존 판정을 사용한다. 적용 가능한 h2/h3 변환은 기존 앵커를 유지한다. 실행 경로와 우클릭 항목 노출을 각각 검사한다.

## M192 — 포인터와 키보드에서 같은 컨텍스트 메뉴 대상 확인

E211. Shift+F10과 Context Menu 키는 현재 선택의 끝점에서 허용 항목을 계산한다. 마우스는 클릭 대상을 사용한다. 메뉴 열기·Escape·복귀를 실제 키보드 입력에서 검증한다.

## M193 — Playground 확장 타입 검사 이후 사용자 입력 검증

E212. Playground의 실제 진입점에 대해 `pnpm typecheck:playground`를 먼저 실행한다. 옵션 렌더링, 드래그 정책과 업로드 요청 수명주기는 새 편집기 상태 및 기존 경로에서 검사한다.

## M194 — 터치 대상과 현재 편집기의 소속 확인

E213. 터치 포인터가 가리킨 블록은 이벤트 이후에도 같은 편집기 루트 안에 있는지 확인한다. 키보드가 선택한 블록도 다시 메뉴를 열 수 있어야 한다. 자동화는 `hasTouch`의 본문 탭과 메뉴 순서를 따라 이동·복제·삽입 및 접근성 알림을 확인한다.

## M195 — 실패한 초안 저장에서 마지막 정상 복구본 보존

E214. 복구본은 검증 완료 후 세션별 키 한 곳에 원자적으로 쓴다. 실패한 쓰기, 다른 탭의 초안, 공개 HTML은 기존 복구본을 덮어쓰거나 삭제할 수 없다. 저장 한도를 강제로 실패시켜 재로딩과 복원 결과를 검사한다.

## M196 — 업로드 취소·재시도와 불변 URL 별도 검증

E215. 전송 시도는 AbortController로 구분하고 만료된 응답을 무시한다. 클라이언트와 저장소가 MIME·매직바이트·크기를 검사한다. 실제 저장소 재시도·중복 제거·원본 바이트와 출판 HTML의 URL을 검사하며, DOM 검증은 대상 figure의 이미지로 범위를 좁힌다.

## M197 — 컨텍스트 메뉴에서 전체 선택 범위 검사

E216. 클릭 지점을 바탕으로 단일 블록을 정하기 전에 원래 Lexical selection을 검사한다. 둘 이상의 블록을 선택하면 단일 블록 조작을 제공하지 않고 이유를 알린다. WebKit에서 DOM 범위를 두 문단에 만들고 Shift+F10의 옵션과 원문을 함께 검증한다.

## M198 — 텍스트 형태와 분리된 노트 터치 회귀

E217. 역할·형식에 따라 달라지는 span/em/strong 대신 노트 안의 실제 Lexical 텍스트 표식으로 탭한다. 편집에서는 노트가 즉시 보이고 발행된 375px 글에서는 독자용 토글로 열린다는 점을 같은 문서에서 검사한다.

## M199 — 테스트가 검사하는 Playground overlay 버전 일치

E218. 제품 코드와 회귀를 함께 변경하면 브라우저를 띄우기 전에 `pnpm typecheck:playground`로 현재 overlay를 서버 작업 경로에 적용한다. 해당 회귀가 진행 중인 동안 다음 버전의 테스트 파일이나 서버가 읽는 overlay를 변경하지 않는다. 두 브라우저 모두 변경 경로와 원문 비교, 취소 및 복원 확인을 실행한다. M183의 순차 검증 원칙을 적용한다.

## M200 — 현재 표시되는 노트와 포커스 가능한 제어 구분

E219. 접힌 노트가 있는 폭에만 체크박스의 포커스를 허용한다. 실행 환경의 JavaScript를 끄고 넓은 폭의 숨은 체크박스, 좁은 폭의 라벨·Space와 포커스 표시, 스타일이 없는 문서의 노트 가시성을 검사한다. 삽입 모드는 뷰포트만 고정하고 컨테이너 너비를 바꿔 검사한다.

## M201 — 빈 초기 편집 상태와 사용자 수정 구분

E220. 빈 초기 루트와 기본 빈 문단은 저장할 초안이 없어야 한다. 첫 JSON 열기를 이전 초안 보존과 같은 검증에서 확인하고, 실제 폰트 로딩과 차단 경로를 모두 검사한다.

## M202 — 검증에 실제 사용한 브라우저 실행 환경 기록

E221. 실행 파일이 없는 브라우저 검사는 통과로 기록할 수 없다. 화면 폭과 동일한 fixture·기대값을 유지한 채 설치가 확인된 호환 엔진으로 실행하고, 원래 실패와 실제 사용한 실행 환경을 명시한다.

## M203 — 테마 서체 이름과 실제 글꼴 파일 함께 검사

E222. 편집기와 발행에서 공유하는 고정 WOFF 소스로 두 진입점의 기존 서체 이름을 각각 생성한다. 조합된 CSS 서체 순서, 실제 라틴·한글 글리프와 로딩 차단 시 대체 동작을 브라우저에서 확인한다. 패키지에는 편집 CSS가 참조하는 등록 CSS도 포함한다.

## M204 — 런타임 테마 자산과 번들 입력 구분

E223. Node 호스트가 제공하는 테마 URL은 관리자 페이지의 스타일시트 링크로 로드한다. Vite 빌드가 실패하면 종속 브라우저 테스트를 중단하고, 변경 뒤 실제 로컬 서버에서 CSS와 편집기 로딩을 검사한다.

## M205 — 생성 JSON부터 실제 Lexical 편집기로 검증

E224. 문서 스키마 검증과 Lexical의 손실 없는 재편집 조건을 함께 검사한다. 새 초안·Figure 생성에 정본 기본 필드를 포함하고 실제 관리 화면에서 생성·본문 입력·이미지 첨부·저장·다시 열기까지 검증한다.

## M206 — 동적 복구 선택 입력의 접근성 이름과 복구 범위 확인

E225. 복구본의 내용과 별개로 선택 입력의 접근성 이름을 고정한다. 복구 테스트는 목록 위치 대신 해당 리비전을 찾아 편집 버퍼가 교체되고 저장 초안·공개본은 같은 상태에 있는지 함께 확인한다.


## M207 — 편집기 입력 이름과 실제 키보드 스크롤 접근을 함께 검사

E226. 좁은 화면에서 편집기와 펼친 메뉴를 스캔한다. 닫힌 노트를 Tab으로 찾아 Space로 열고 포커스 표시와 내용을 확인한다. 편집용 줄바꿈 스타일을 발행에 적용하지 않고 발행 HTML·JSON 재열기를 따로 검사한다. axe 수동 확인 분류도 기록한다.

## M208 — 시각 fixture의 인코딩과 캡처 시작 위치를 고정

E227. 다국어 fixture는 응답과 HTML에 UTF-8을 지정한다. 스타일 비교 전에 원래 제목이 브라우저 DOM에 보존됐는지 검사한다. 같은 스크롤 출발점에서 편집·발행 화면을 각 폭과 테마에서 캡처한다.

## M209 — 양쪽 테마에서 메뉴와 인라인 코드 대비 검사

E228. `pnpm test:p6-accessibility`는 밝은·어두운 편집기 및 메뉴를 각각 열어 axe로 스캔한다. axe가 수동 확인으로 분류한 인라인 코드의 실제 글자색과 배경색을 읽고 두 테마에서 4.5:1 이상인지 별도 검사한다.

## M210 — 오류 표시기 입력을 정규화하고 페이지 예외의 스택을 수집

E229. `pnpm test:tufte-actions`의 문서 왕복에서 실제 예외 객체가 없는 ResizeObserver 알림을 재현한다. 오류 표시기 생성과 페이지 예외가 없는지 확인한다. 페이지에서 발생한 예외는 원인 추적에 필요한 스택을 결과에 포함한다.

## M211 — React 렌더의 메뉴 상태를 커밋된 Lexical 스냅숏에서 읽기

E230. 도구 모음의 렌더는 `editor.read('latest', …)`로 상태를 읽는다. `pnpm test:tufte-actions`의 문서 왕복에서 컴포넌트 렌더 중 상태 갱신 경고를 검사한다.

## M212 — Playground의 초기 본문 포커스에서 메뉴까지 실제 Tab으로 이동

E231. `pnpm test:p6-accessibility`는 초기 편집 화면에서 실제 Tab 입력으로 **Document Elements**에 도달하는지 검증한다. 영문 메뉴 3개 각각 Enter·방향키·Escape의 탐색과 시작 버튼 복귀를 검사한다. 구조화 목록의 Tab·Shift+Tab과 정본 보존은 `pnpm test:tab-focus`로 재검증한다.

## M213 — 어두운 툴바 아이콘의 대비와 중복 반전 검사

E232. `pnpm test:p6-accessibility`는 두 테마에서 메뉴 버튼 화살표의 CSS 색 대비 3:1 이상과 추가 필터가 없는 상태를 확인한다. 선택적으로 포커스된 메뉴와 열린 발행 노트를 캡처해 키보드 표시를 육안 확인한다.

## M214 — 좁은 메뉴에서 제목 견본의 줄 높이를 글자 크기와 함께 검사

E233. `pnpm test:p6-accessibility`는 375px의 두 테마에서 메뉴의 부제목·섹션 제목·하위 제목 견본이 줄바꿈에 필요한 높이를 확보하는지 검사한다.

## M215 — 출시 후보는 새 workspace에서 공통 설정과 함께 빌드

E234. 임시 복사 목록에 루트 TypeScript 공통 설정을 넣고 `pnpm release:dry-run`으로 고정 lockfile 설치, Changesets 후보 산출, tarball 소비를 순차 실행한다. tarball 안의 버전 및 내부 의존성 범위가 실제 후보 버전과 동일한지 검사한다. 검증 래퍼에서 `status`처럼 셸 예약 이름을 사용하지 않는다.

## M216 — 비대화형 출시 로그에 터미널 크기 제공

E235. 리허설 프로그램은 터미널 크기 환경값이 없는 경우 기본 열과 행을 공급한다. macOS arm64에서 출력을 파일로 리디렉션한 채 후보 산출·패키지 검사로 확인한다.

## M217 — 쇼케이스 이미지의 원본과 선언 치수 비교

E236. 쇼케이스 표본을 바꾸면 이미지 로딩 뒤 두 ImageQuilt의 `naturalWidth`·`naturalHeight`를 HTML의 `width`·`height`와 비교한다. [쇼케이스 절차](SHOWCASE.ko.md)

## M218 — Docker clean build에서 테마 입력과 빌드 도구를 검증

E237. 테마 입력과 Vite 플러그인 변경 시 Docker 복사 목록과 허용 목록을 함께 검사한다. `docker compose build --no-cache`에서 고정 자산 검증과 관리자 번들 빌드를 실행한다.

## M219 — 읽기 전용 서비스의 파일 secret과 비루트 읽기 확인

E238. Compose secret은 보호된 디렉터리의 파일을 사용한다. `pnpm test:docker-blog`에서 UID 1000 읽기, 런타임 환경에 토큰 원문 부재, 관리 로그인, 볼륨 유지와 복원을 확인한다.

## M220 — 브라우저 빌드 의존성을 제외한 런타임 이미지 스캔

E239. Trivy 데이터베이스가 갱신되면 같은 소스에서 먼저 기준 이미지를 스캔한다. 수정 가능 항목은 `apt-cache policy`와 `apt-get -s`로 대상 버전을 확인하고 최종 이미지에서 `dpkg-query`와 같은 DB 재검사로 검증한다. OS 패키지별 발생 수와 고유 CVE 수를 각각 기록한다. M222 참조.

E239. 전이 의존성 변경 뒤 `pnpm audit --json`에서 새로 선택된 버전의 권고도 확인한다. 버전 예외는 `pnpm-workspace.yaml`의 직접 부모 및 버전 범위에 한정한다. 상위 패키지 변경 때 예외 제거 가능성을 검토하고 `packages/lexical/test/server-comparison.test.mjs`의 headless 동작과 HTML conformance 검증을 함께 실행한다.

E239. 작업 트리에서도 `pnpm audit --json`의 영향 경로를 확인한다. 두 예제와 문서 파서 변경 시 frozen 설치와 `pnpm check`를 먼저 통과한 뒤 Brave의 관리 화면·공용 편집기, `node tests/p6-html-conformance.mjs` 및 `node scripts/pack-and-check.mjs`를 순차 실행한다. 완료 시 같은 감사의 잔여 패키지를 기록한다.

E239. `--filter-prod`와 별도 의존성 단계로 서버용 패키지만 가져온다. 이미지의 취약점과 secret을 Trivy로 검사하며, OS 잔여 항목의 수정 버전과 재점검 조건을 기록한다.

## M221 — 런타임의 서버 진입점을 빌드 중 실제로 import

E240. Dockerfile의 비루트 Node 검사가 최종 파일셋에서 서버 진입점을 import한다. Compose 회귀의 실패 로그는 테스트 프로젝트 정리 전에 수집한다.

## M222 — 서명 저장소와 고정 보안 패키지 버전 확인

E241. APT 인덱스 오류를 실패로 전파하고 고정된 보안 수정 버전의 설치 여부를 최종 이미지에서 검사한다. 저장소나 digest 변경 뒤 이미지 재빌드·Trivy·Compose 회귀를 같은 순서로 확인한다.

## M223 — 운영 백업 경로와 격리된 복원 출처를 문서에서 확인

E242. [백업·복원 예제](DOCKER.ko.md#백업복원과-업데이트)의 출력 디렉터리와 파일 권한, 실패 뒤 재기동, 복원 프로젝트의 포트와 출처 쌍을 검토한다. Bash·zsh 구문과 대체 CLI 동작을 확인했고 실제 볼륨 복원 결과는 `pnpm test:docker-blog`의 P8 증거와 구분한다.

## M224 — Docker VM의 실제 공유 디렉터리로 토큰 경로 확인

E243. `tests/docker-blog.mjs`에서 토큰 파일의 bind 경로 누락에만 TUFTE_BLOG_TEST_SECRET_DIR 안내를 추가한다. 프로필 변경 시 [Docker 검사 절차](DOCKER.ko.md)에 따라 전용 공유 경로를 확인한다. 격리 VM에서 공유되지 않은 경로로 실행하면 해당 변수 안내와 비정상 종료가 나와야 한다. 공유 경로로 변경한 뒤 동일 이미지가 백업·복원까지 통과하고 임시 파일과 볼륨이 정리되는지 확인한다.

## M225 — 드래그 전부터 진행 중인 실제 조합 검사

E244. `DraggableBlockPlugin/index.tsx`의 핸들 누름과 기존 명령·드롭 검사를 함께 유지한다. 핸들·입력기·이력 변경 시 [실제 두벌식 블록 검사](P6_VERIFICATION.ko.md#p68-두벌식-블록-검사)와 `node playground/test-block-operations.mjs`를 실행한다. `playground/native-korean-input.swift`는 본문 포커스를 확인하고 검사 응답이 없으면 공백 전송을 중단한다. `playground/test-macos-korean-ime.mjs`는 신뢰된 포인터 누름과 조합 유지, 확정 후 같은 경로의 성공을 모두 요구한다. Lexical 갱신 시 등록 명령 및 노드 키 조회도 확인한다.

## M226 — 배치 전 저장 공간 및 실행 정책 확인

E245. 새 호스트는 df와 Docker 설치 방식을 확인하고 서비스용 옵션으로 격리된 Node 버전 실행부터 검사한다. 실패하면 커널의 거부 기록과 컨테이너 로그를 비교한다. 호스트 보안 정책을 유지하고 다른 환경의 성공과 원래 환경의 수락을 구분한다.

## M227 — P6.7 Mac mini 비공개 HTTPS 접속

E246. Tailscale Serve 설정 변경 시 계정과 출처를 검사하고 로컬 Vite와 블로그에만 전달한다. 연결 풀 상한을 유지하고 빈 브라우저에서 편집기 입력, 글 읽기, 관리자 로그인, Secure·HttpOnly 쿠키, 잘못된 출처 거부를 점검한다. 502 재발 시 사용자 프록시 오류 코드와 파일 한도를 대조한다.

## M228 — 배치용 정적 편집기 진입점 확인

E247. pnpm build와 pnpm typecheck:playground를 통과한 뒤 별도 배치용 Vite 설정에서 lexicalMonorepoPlugin의 production 모듈 해석을 source로 지정해 고정 overlay를 포함한다. 실패 시 이전 산출물을 배치하지 않는다. 새 Brave 세션에서 본문 입력과 저장된 이미지 응답 해시를 확인한다.

## M229 — 시간 임계값을 검사하는 테스트의 파일 시각 분리

E248. 오래된 임시 파일은 utimes로 시각을 명시한다. node --test packages/document/test/backup-cleanup.test.mjs로 오래된 파일만 미리보기와 삭제 목록에 들어가는지, 기본 보호 기간 내 파일이 남는지 함께 검사한다. 재발하면 시계와 파일 시각을 함께 수집한다.

## M230 — 모바일 메뉴의 표시와 조작을 함께 검사

E249. Playground CSS 또는 툴바 변경 시 tests/p6-accessibility-browser.mjs에서 각 버튼의 실제 텍스트 표시와 이름, 두 테마의 대비, Enter와 Escape 복귀를 확인한다. 페이지 너비 검사만으로 내부 잘림을 검출할 수 없다. 320px와 375px에서 기본 및 확대 화면을 보고 단어와 화살표가 버튼 안에 들어가는지 확인한다. 정적 빌드는 서브셸에서 실행하고 저장소 루트에서 검사를 시작한다. 확대 시험은 외부 스타일 삽입 없이 루트 글자 크기를 조정하고 사이트의 CSP는 유지한다.

## M231 — 빠른 실행의 선택 범위·명령 결과·표시 상태

E250, M230. 빌드 후 TUFTE_PLAYGROUND_URL과 CHROMIUM_PATH를 지정해 node tests/playground-quick-actions-browser.mjs를 실행한다. 320·375·768·1280px에서 메뉴 글자와 버튼 영역을 검사한다. 서식과 이력은 선택 및 눌림 상태를, 링크는 생성된 앵커의 내용을 검사한다. 노트 명령은 범위 선택 시 비활성 전환을 기다린 뒤 문단 첫 줄의 본문에 커서를 놓고 각 종류가 하나씩 추가되는지 확인한다. 툴바 변경 시 tests/p6-accessibility-browser.mjs도 함께 실행한다.

## M232 — 표시되는 버튼 수와 키보드 순서를 동시에 검증

E251. tests/playground-quick-actions-browser.mjs에서 320·375·768·1280px의 가시 버튼 수 10·10·12·17, 행 수 2·2·1·1, 아이콘 크기와 가로 넘침을 확인한다. Home부터 ArrowRight로 화면 순서대로 활성 버튼을 순회하고 ArrowLeft로 역방향 이동한다. tests/p6-accessibility-browser.mjs에서 단일 진입점·메뉴 포커스·Escape와 두 테마 대비를 확인한다. 다음 래퍼 또는 메뉴 배치 변경 시 M230·M231과 함께 실행한다.

## M233 — 동명 명령과 준비 상태를 검사하는 범위

E252. 명령은 toolbar, dialog, .tufte-menu-group, menuitem으로 나눠 찾는다. 포커스 및 블록명 변경은 실제 도착 상태를 기다린다. test-document-roundtrip과 test-block-operations를 함께 유지한다. test-asset-upload는 업로드를 지원하는 playground/start.sh 서버에서 실행한다. JSON 저장 대기 실패가 재발하면 브라우저 초기화·서버 요청 로그와 병렬 실행 수를 함께 확인한다.

## M234 — 입력과 발행을 같은 서식 정책으로 검사

E253. packages/document/src/tuftePolicy.ts에서 text 플래그·태그를 관리한다. 일반 표시와 코드의 구문 토큰, 링크 기본 밑줄을 구분한다. HTML 입력, 서식 명령, Markdown, 붙여넣기, 최종 발행과 기존 JSON 보존을 따로 확인한다. pnpm check 후 빌드된 편집기에 pnpm test:playground-tufte 및 playground/test-document-roundtrip.mjs를 실행한다. 비표준 서식 진단은 경로·발행 실패·JSON 재저장·저장본 복원까지 확인한다.

## M235 — 선택과 복구 사례를 독립적으로 구성

E254. 테스트 문자열은 컨테이너를 먼저 지정하고 문자 오프셋을 명시한다. New Thought, 주석, 링크의 삽입 허용 위치가 다르다. 복구 테스트는 목록 위치 대신 저장 항목 키로 선택한다. playground/test-floating-toolbar.mjs, tests/text-format-browser.mjs, playground/test-draft-recovery.mjs에서 확인한다.

## M236 — 편집 보조 기능을 실제 명령 완료까지 검증

E255. playground/test-writing-tools.mjs로 320·375·768·1280px에서 목차 이동, 검색 마지막 결과 교체 후 Escape, 단축키 도움말, 집중 모드 복귀, 링크 URL 적용·삭제를 확인한다. 팝업이 뷰포트 안에 들어가고, 정상 입력 시 본문까지 뜻하지 않게 변경되지 않는지 확인한다. 다음 Playground 또는 Floating UI 업데이트 시 M230~M233도 함께 확인한다.

## M237 — 새 파일을 포함해 커밋 대상 검사

E256. 커밋 전 git status --short에서 새 파일을 확인하고 대상 파일을 추가한 뒤 git diff --cached --check를 실행한다. 수정한 파일을 다시 추가한 뒤 같은 검사를 반복한다.

## M238 — 보호된 경로의 백업 대상 확인

E257. sudo 앞의 사용자 셸에서 보호 디렉터리 내용을 glob으로 확장하지 않는다. sudo find로 목록을 확인하고 sudo du -sh /var/lib/lexical-tufte/blog /var/lib/lexical-tufte/uploads로 각각 확인한다. M223과 함께 복원 전후 파일 목록·해시를 비교한다.

## M239 — 발행 이력이 있는 선택 목록과 실제 복원 결과 확인

E258. tests/p74-hosted-blog-browser.mjs에서 두 발행본을 만든 뒤 combobox 역할과 정확한 접근 가능한 이름 Publication snapshot으로 목록을 찾고 처음 보관한 snapshotId를 선택한다. 최초·복원 HTML의 SHA-256과 두 번째 초안의 보존을 각각 검사한다. 다음 관리자 UI·발행 이력 변경 때 테스트 전용 호스트에서 재검증한다. 실패 시 생성한 slug와 현재 리비전·세대를 확인하고 기존 실행의 임시 글을 처리한 뒤 다음 실행으로 넘어간다.

## M253 — Verify the packaged runtime

E272. Run the writer build after library or picker changes. Exercise the native file chooser only when enabled. Compare backup filenames before and after capture. Use node --test distribution/test.mjs for corruption, active writes, secret exclusion and overwrite refusal. Install the packed artifact offline and check the extracted ZIP in an isolated data directory.

## M254 — Check every toolbar menu and selection state

E273. Run tests/toolbar-menus-browser.mjs at narrow and wide widths in both themes and playground/test-floating-toolbar.mjs for partial, backward and linked text. Verify touch, keyboard, Escape, undo and export. Compare search and select dimensions in the asset dialog.

## M255 — Verify consumer contracts and browser selection

E274. Run pnpm package:check after changing the action registry or notices. Compare the native and publication contracts independently. Place the caret explicitly and let selection changes settle before keyboard actions.

## M256 — Check the entire reference edit

E275. Run tests/host-completion-browser.mjs and pass the built portable package directory to tests/reference-completion-browser.mjs. Verify text before and after the insertion, the four target kinds, stale and denied resolutions, multiword search, composition events and library focus after loading. Test both keyboard and touch selection.

## M257 — Test navigation and insertion independently

For E276, verify focus on opening and closing Posts, Assets and Reference at narrow and wide widths. Limit inserted link assertions to the editable document when an inspector can also show the URL.

## M258 — Check figure geometry and credit semantics

For E277 run tests/commons-browser.mjs normally and with SIMPLE_BLOG=1. Check actual left edges, narrow credit toggles, source links and reloaded document order.

## M259 — Exercise React feedback at typing speed

For E278 run tests/standalone/browser.mjs against a packed installation under StrictMode in Chromium and WebKit. Assert persisted content after typing, reload, invalid input recovery and asset insertion.

## M260 — Keep commands typed and verify keyboard focus across review

For E280 run pnpm test:ai-edit after typechecking. Assert one editable surface, composition guard, explicit send, memo isolation, rejection focus, delayed response handling, invalid replies, errors, approval and touch in WebKit. Repeat with AI_PACKAGE_DIR pointing at the extracted standalone package when packaging changes.

## M261 — Match the Playwright driver and browser

For E281 use Playwright's bundled browser revision. When the workspace browser is unavailable set TUFTE_PLAYWRIGHT_MODULE to the matching local installation's index.mjs for tests/ai-edit-browser.mjs. No browser cache change is needed.

## M262 — Test the offline file itself

For E282 run node scripts/build-ai-demo.mjs after a workspace build. Open dist/ai-demo/index.html with networking disabled, request `Make it shorter` and approve. Expect version 2 and zero HTTP requests. Repeat on changes to the demo entry or Vite output.

## M263 — 연결에 필요한 절차와 제공자별 오류를 구분한다

E283. 공통 미연결 상태에서는 AI 설정으로 안내한다. 교재에서 `node --test editor/*.test.mjs editor/api/example/*.test.mjs`로 확인한다. 제공자별 로그인과 모델 접근 오류는 연결 시도 이후에 검사한다.

## M264 — 모바일 선택 칸의 실제 높이를 검사한다

E284. `tests/ai-settings-browser.mjs`에서 select의 렌더링 높이가 44px 이상인지와 가로 넘침을 확인한다. 설치 패키지와 교재의 실행 방법은 [AI 설정 검사](AI_EDITING.ko.md#제공자-연결-검사)에 있다.

## M265 — 호스트의 배치와 메뉴 명령을 분리한다

E285. 패키지 tsc 통과 후 호스트에서 툴바를 렌더링한다. 키보드로 마지막 메뉴까지 이동해 Escape 초점 복귀와 편집 대상 유지를 확인한다.
