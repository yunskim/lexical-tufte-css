# Local blog example

Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm upstream:assets:sync
pnpm --filter @lexical-tufte/blog-example... build
export TUFTE_BLOG_DATA="$PWD/.blog-data"
export TUFTE_BLOG_ADMIN_TOKEN="<at least 24 secret bytes>"
pnpm --filter @lexical-tufte/blog-example start
```

The editor is at `http://127.0.0.1:5192/admin/` and the public site is at
`http://127.0.0.1:5192/`. The host uses a separate port from the Playground.
Set `TUFTE_BLOG_PORT` or `TUFTE_BLOG_DATA` to select a different port or
host-owned data directory. The token comes from the server environment and
is entered in the sign-in form. Admin state is stored in the data directory.
The example binds to loopback and checks the exact Host, Origin and session
on management operations. [OWASP origin verification](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#using-standard-headers-to-verify-origin)

Editors can create a draft, edit it in the reusable Tufte editor, attach a
validated raster image, preview, save and publish. Public pages use an
immutable snapshot. An editor can unpublish or restore a previous public
snapshot, without changing the current draft. Draft backup and private
editor recovery have separate controls. Explicitly renaming a slug preserves
the old public link as a redirect. Archives use the configured site time
zone, which defaults to Asia/Seoul. Publication feeds and the sitemap expose
public entries.

Export published pages, feeds, and managed assets into a new directory.

```sh
TUFTE_BLOG_BASE_URL="https://blog.example/" pnpm --filter @lexical-tufte/blog-example export /path/to/new-output
```

The export checks managed image availability before writing, includes
Tufte styles and their fonts, and refuses an existing destination. The
example's publication host accepts images from its own asset store.
Production integration supplies HTTPS, authenticated users and permissions,
trusted configuration, retention policies and an appropriate storage adapter.

## Install the public site

Set `TUFTE_BLOG_BASE_URL` to the final public URL, and keep the editor and its data
directory on the authoring machine. Export to a new directory and publish that
directory as the static site's root. Copy `theme/` and `assets/` with the HTML,
feeds, sitemap and robots file. Open a published post and check that the
canonical URL, images and fonts resolve on the host.

For local rehearsal, use a separate temporary data directory and print only the
server address. While the local server is stopped, make a copy of the entire
data directory, including both posts and images. Start a second instance with
the copy and a different port, then verify the latest drafts, public posts and
images before replacing production data. A downloaded draft backup restores one
draft revision. It is separate from the full directory copy and from a saved
editor recovery buffer.

For an integrated production authoring host, follow the TLS, role, request
origin and backup verification in [P6](../../docs/P6_VERIFICATION.ko.md).
The loopback example uses a single administrator token.

The [F01–F22 showcase](../../docs/SHOWCASE.ko.md) generates a separate public
sample with editable JSON downloads.

## 본문 편집과 이미지 보관함

의존성과 워크스페이스 패키지를 빌드한 뒤 저장소 루트에서 `bash scripts/build-blog-writer.sh`를 실행한다. 서버와 함께 examples/blog/dist 및 examples/blog/writer/dist를 배치한다. 후자가 없으면 간단한 React 편집기가 열린다. 로그인한 같은 출처의 관리자만 본문 편집기 파일을 요청할 수 있다.

- **New page**를 누르면 비공개 초안이 생긴다. 기본 제목을 바꾸고 같은 화면에서 본문을 작성한다. 본문 아래 **Page details**에서 요약과 쉼표로 구분한 태그를 선택적으로 입력한다. **Save draft**로 저장한다. 날짜와 임의 식별자로 생성한 주소를 바꾸려면 저장 후 **Post slug**를 수정하고 **Rename**을 누른다. 발행은 **Publish saved draft**로 따로 실행한다.
- **Asset library**에서 페이지를 만들기 전에도 PNG, JPEG, WebP, GIF, PDF, MP4, WebM을 파일당 10 MiB까지 여러 장 업로드할 수 있다. 같은 파일은 한 번만 저장한다. 썸네일을 선택하고 제목·컬렉션·대체 텍스트를 **Save details**로 저장한다. 기존 글의 대체 텍스트는 유지된다. 초안에서 이미지를 선택하고 **Insert into draft**를 누르면 마지막으로 선택한 본문 블록 뒤에 들어간다. 본문 위치가 없으면 마지막 섹션에 추가한다. 이후 초안을 저장한다.
- 미발행 이미지 목록과 관리 정보는 관리자 전용이다. 현재 발행본이 참조하는 이미지는 독자에게도 표시된다. 관리 정보는 데이터 디렉터리에 이미지 SHA-256 이름의 JSON으로 보관한다. 단일 서버 프로세스에서 운영하며 서버와 외부 백업 도구를 함께 갱신한다. 글 하나의 백업은 이미지 보관함 전체를 포함하지 않는다.

### 공개 이미지 검색

**Asset library → Public images**에서 검색어를 입력하고 **Search**를 누른다. 초안을 연 상태에서는 **Insert into draft**로 원본 보관과 삽입을 한 번에 처리한다. **Save to library**는 보관만 한다. 이후 My assets에서도 삽입 시 출처가 포함된다. 그림 설명에 작가와 Wikimedia Commons 작품 링크, 이용 조건 링크가 붙는다. 파일명에서 만든 기본 대체 텍스트는 장면에 맞게 고친다. 발행 전에 원본의 저작자와 조건을 확인하고 변경한 내용이 있다면 그 설명을 추가한다.

검색어는 Wikimedia에 전송된다. 검색 혼잡 시 요청을 단순화하고 필요하면 위키백과의 해당 문서에서 후보를 찾는다. 원본 10 MiB 이하, 지원 형식, 작가와 인식 가능한 이용 조건이 있는 항목만 표시한다. 검색 결과 선택은 15분 동안 유지하며 만료되면 다시 검색한다. 외부 응답이 불안정할 때 검색이 실패할 수 있다.

배포할 때 서버와 commons.mjs, 관리자 dist와 writer/dist의 .br 파일을 함께 배치한다. 관리 정보 JSON의 선택 필드 credit에는 title, author, source, license, licenseUrl이 저장된다. 서버와 외부 백업 검사기를 함께 갱신한다.

### 자동 저장과 문서 구조 제안

관리 화면은 입력을 1초 쉬거나 연속 입력이 약 5초에 이르면 비공개 초안을 저장한다. 다른 글을 열거나 만들 때도 먼저 저장한다. 주소 변경과 발행은 수동이다. 서버 응답 전 변경은 가능한 경우 같은 탭의 sessionStorage에 임시 보관한다. 새로고침 후 로그인하고 같은 글을 열면 남은 변경을 복원할 수 있다. 저장 오류 시 탭을 닫지 말고 연결·로그인을 복구한다. 다른 탭과 충돌하면 Versions and recovery의 Save private recovery로 사본을 확보하고 최신 글을 다시 연다.

내장 편집기는 첫 섹션 첫 빈 문단에서 부제목이 없으면 Subtitle을 제안한다. 다른 섹션의 H2와 현재 섹션의 H2·H3 배열에 맞춰 빈 줄에 소제목도 제안한다. 버튼 또는 Alt+Enter로 수락하고 Escape로 닫는다. 바로 입력하면 문단으로 작성한다. 문서 내용은 외부 제안 서비스로 전송하지 않는다.

### 그림과 설명

글 편집 중 Asset library에서 My assets의 그림을 열거나 Public images를 검색한다. Insert as의 기본값은 Figure다. 한 장으로 만든 모음 그림은 ImageQuilt를 선택한다. 원본 치수를 확인할 수 없으면 삽입을 보류한다. Insert into draft로 넣으면 내장 편집기에서 그림 설명을 직접 작성할 수 있다. Enter로 본문을 계속 쓴다. 비워 둔 설명 안내는 저장하지 않는다. Wikimedia Commons의 출처와 라이선스는 설명 아래에 표시한다. Alternative text는 그림의 대체 텍스트이며 설명과 별도로 유지된다.

삽입 시 초기 설명은 API가 제공한 caption, 파일명이 아닌 라이브러리 제목, 대체 텍스트, 확장자를 뺀 파일명 순으로 정한다. 기본 설명이 선택되므로 입력하면 바뀌고 Enter로 채택한다. 지운 설명은 다시 채우지 않는다. 여러 자산 유형의 호스트 연동은 [편집기 연결 설계](../../docs/CUSTOMIZE.md)를 참조한다.
