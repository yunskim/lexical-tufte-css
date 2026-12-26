# 패키지 출시 리허설

## 버전 정책

`@lexical-tufte/*` 8개 패키지는 문서 스키마·편집기·발행 테마의 조합을 함께 검증하고 같은 버전으로 관리합니다. 변경 사항은 `pnpm exec changeset`으로 기록합니다. 호환 수정은 patch, 호환 기능 추가는 minor, 안정 버전의 공개 API나 저장 계약을 깨는 변경은 major로 분류합니다. 스키마 변경은 이전 저장본의 마이그레이션과 원본 보존을 함께 확인합니다. [Changesets 고정 버전 그룹](https://github.com/changesets/changesets/blob/main/docs/config-file-options.md#fixed-array-of-arrays-of-package-names) · [Semantic Versioning](https://semver.org/)

| 항목 | 기준 |
| --- | --- |
| Node.js | workspace 요구는 22 이상, Playground 가이드 기준은 24. 이번 후보의 리허설 환경은 macOS arm64 Node 26.14.0 |
| pnpm | 11.25.0과 저장소의 고정 lockfile |
| Lexical | `lexical`과 해당 `@lexical/*` 피어는 0.52.0 |
| React / React DOM | 피어 요구는 18 이상. 이번 후보의 예제·SSR 검증은 19.2.0 |
| 브라우저 | 현재 수락 범위는 macOS Brave. 실제 장치와 운영 호스트 상태는 [P6 증거표](P6_VERIFICATION.ko.md) 참조 |

## 격리된 후보와 운영 리허설

저장소 루트에서 실행합니다. 고정된 테마 자산을 준비한 뒤, 임시 workspace에 잠금 파일과 소스를 복사합니다. Changesets의 `next` 모드로 버전을 산출하고, 같은 후보 버전의 tarball 8개를 독립된 소비 경로에서 검증합니다.

```sh
pnpm upstream:assets:sync
pnpm release:dry-run
```

macOS Brave에서 후보 블로그의 작성·수정·발행 및 파일 저장소 복원을 함께 확인합니다.

```sh
CHROMIUM_PATH="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" \
TUFTE_BLOG_BROWSER=chromium pnpm release:dry-run --with-blog
```

리허설에서 확인할 항목은 생성된 버전, 타르볼 내부 버전과 내부 의존성의 일치, ESM·타입·React SSR·정본 재열기, 테마와 글꼴 파일, 독립 복원본의 공개 글과 이미지입니다. [검증 결과](PROGRESS.md)

첫 안정 버전의 로컬 리허설은 같은 명령에 `--first-stable`을 추가합니다. 임시 workspace에서만 major 변경 내역을 넣어 8개 패키지의 버전이 `1.0.0`인지 검사합니다. 패키지 소비 검사는 구형 v1을 v2 정본으로 이전하고, v2 재열기·재발행의 보존과 미지원 포맷 거부 후 편집 상태를 확인합니다.

```sh
pnpm release:dry-run --first-stable
```

운영 수락에는 실제 운영·스테이징 주소와 테스트 권한이 필요합니다. [공개 응답 검사](P6_VERIFICATION.ko.md#실제-호스트의-공개-응답-확인)로 HTTPS와 발행 헤더를 확인합니다. 후보로 개인 블로그를 운영한 뒤 백업·복구·재발행을 확인하는 항목은 P7.4에 두며, P7.5의 1.0 판정과 npm 공개는 각각 작업표의 수락 조건과 별도 명시적 지시를 따릅니다. [P7 작업표](PLAN.ko.md#p7--문서출시-p6-이후)
