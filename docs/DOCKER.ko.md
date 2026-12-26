# 블로그 Docker 패키징

## 배포 경계

정적 발행만 필요하면 [블로그 정적 내보내기](../examples/blog/README.md)로 만든 디렉터리를 정적 호스트에 배포합니다. 공개본에는 HTML, 피드, 사이트맵, 테마, 글꼴과 공개 이미지를 포함합니다.

Docker 이미지는 블로그 예제의 Node 서버, 관리자 UI, 발행 테마를 실행합니다. 관리·저장·미리보기·발행을 같은 인스턴스에서 제공하고 파일 어댑터를 사용합니다. SQLite는 별도 어댑터를 사용하는 호스트의 배포 항목입니다. 데이터베이스 파일을 여러 독립 쓰기 컨테이너에서 공유하지 않습니다.

SQLite 호스트를 별도로 구성한다면 DB 파일이 있는 디렉터리 전체를 전용 볼륨에 마운트합니다. 예를 들어 [Python 복구 호스트](../apps/recovery-server/README.md)의 DB 경로를 `/var/lib/recovery/recovery.sqlite`로 설정하고 해당 디렉터리를 쓰기 주체 한 곳에 연결합니다.

| 항목 | 컨테이너 계약 |
| --- | --- |
| 실행 | Node가 `examples/blog/server.mjs`를 시작합니다. SIGTERM 때 새 연결 수락을 멈추고 진행 중인 요청을 마무리합니다. |
| 주소 | 내부 포트 5192. Compose의 호스트 게시 기본값은 `127.0.0.1:5192`입니다. |
| 데이터 | `/var/lib/tufte` named volume에 게시물, 발행 스냅숏, 복구 버퍼와 관리 이미지를 함께 저장합니다. |
| 설정 | `TUFTE_BLOG_HOST`, `TUFTE_BLOG_PORT`, `TUFTE_BLOG_ORIGIN`, `TUFTE_BLOG_BASE_URL`, `TUFTE_BLOG_DATA`. 컨테이너 내부 bind와 브라우저에서 쓰는 출처를 별도로 지정합니다. |
| 비밀 | `TUFTE_BLOG_ADMIN_TOKEN_FILE`로 런타임 secret을 읽습니다. pnpm 로컬 실행은 기존 `TUFTE_BLOG_ADMIN_TOKEN` 환경 변수도 지원합니다. |
| 상태 | `GET /healthz`에서 발행 저장소의 읽기 가능 여부를 확인합니다. |

TLS 프록시는 브라우저와 같은 `Host`를 전달합니다. 앱은 명시된 출처로 관리 요청을 검사하고, HTTPS 출처의 세션 쿠키에 `Secure`를 지정합니다. 운영 호스트의 TLS·역할·백업 보존은 [P6.7](P6_VERIFICATION.ko.md)의 별도 수락 범위입니다.

## 로컬 설치와 초기 설정

Linux 컨테이너를 실행할 수 있는 Docker Engine, BuildKit 및 Compose 플러그인이 필요합니다. 검증 조합은 Docker Engine 29.5.2, Buildx 0.39.1, Compose 5.8.1입니다. 실행 환경에서 `docker version`, `docker buildx version`, `docker compose version`을 확인합니다. Docker를 사용하지 않는 개발 방법은 [기존 pnpm 가이드](../examples/blog/README.md)를 따릅니다.

저장소 밖에 관리자 토큰 파일을 한 번 생성합니다. 디렉터리를 소유자 전용으로 보호하고, 파일은 컨테이너의 비루트 사용자가 읽을 수 있게 합니다.

```sh
install -d -m 0700 "$HOME/.config/lexical-tufte"
export TUFTE_BLOG_ADMIN_TOKEN_PATH="$HOME/.config/lexical-tufte/admin-token"
(umask 077; set -C; openssl rand -hex 32 > "$TUFTE_BLOG_ADMIN_TOKEN_PATH")
chmod 0444 "$TUFTE_BLOG_ADMIN_TOKEN_PATH"
docker compose up --build -d --wait
```

[관리자](http://127.0.0.1:5192/admin/)에서 파일의 토큰 값으로 로그인합니다. `TUFTE_BLOG_HOST_PORT`로 호스트 포트를 변경할 수 있습니다. Docker가 VM에서 실행될 때는 토큰 파일이 Docker 데몬에서 읽을 수 있도록 해당 전용 디렉터리를 공유합니다. Compose는 이 파일을 읽기 전용 secret으로 마운트합니다. [Docker Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/)

## 백업·복원과 업데이트

아래 명령은 서버를 멈춘 상태에서 named volume을 아카이브합니다. 백업은 저장소 바깥의 제한된 디렉터리에 보관합니다.

```sh
backup_dir="$HOME/.local/share/lexical-tufte/backups"
install -d -m 0700 "$backup_dir"
backup_file="$backup_dir/tufte-$(date -u +%Y%m%dT%H%M%SZ).tar"
(
  set -e
  docker compose stop blog
  if ! (umask 077; set -C; docker compose run --rm --no-deps -T blog \
    tar -C /var/lib/tufte -cf - . > "$backup_file"); then
    printf '%s\n' '백업 실패. 이 파일을 복원에 사용하지 마세요.' >&2
    docker compose up -d --wait
    exit 1
  fi
  docker compose up -d --wait
)
```

신뢰할 수 있는 백업을 새 Compose 프로젝트의 빈 볼륨에 복원합니다. 이후 공개 글·이미지·관리 초안이 기대한 상태인지 확인합니다.

```sh
(
  export TUFTE_BLOG_HOST_PORT=5292
  export TUFTE_BLOG_ORIGIN=http://127.0.0.1:5292
  docker compose -p tufte-restore run --rm --no-deps -T blog \
    sh -ec 'test -z "$(ls -A /var/lib/tufte)"; tar -C /var/lib/tufte -xf -' < "$backup_file" &&
  docker compose -p tufte-restore up -d --wait
)
```

업데이트 전 현재 이미지 태그와 데이터 백업을 보존합니다. 깨끗한 소스의 패키지 버전과 커밋을 `TUFTE_BLOG_IMAGE_TAG`에 넣어 빌드하면 해당 이미지로 다시 돌아갈 수 있습니다. 저장 형식이 바뀌는 버전에서는 별도 복원본으로 [문서 마이그레이션](LEXICAL_MIGRATION_CONTRACT.ko.md)을 먼저 검증합니다. 롤백할 때는 이전 이미지와 호환되는 백업으로 새 볼륨을 복원합니다.

## 점검

- `docker compose ps`와 `docker compose logs blog`에서 기동 및 상태를 확인합니다. 연결이 안 되면 호스트 포트와 `TUFTE_BLOG_ORIGIN`의 일치를 확인합니다.
- secret 읽기가 실패하면 파일의 권한과 Docker 데몬의 공유 경로를 확인합니다. 데이터 저장에 실패하면 볼륨이 비루트 UID 1000에 쓰기 가능한지 확인합니다.
- `pnpm test:docker-blog`는 현재 이미지로 별도 Compose 프로젝트를 만들어 Brave의 편집·발행, 정상 종료, 강제 종료 후 재기동, 볼륨 복원을 확인합니다. macOS Brave 실행 경로는 `CHROMIUM_PATH`로 전달합니다. Colima에서는 `colima ssh --profile <프로필명> -- findmnt -t virtiofs`로 공유 경로를 확인합니다. 호스트에서 쓸 수 있고 VM에서도 같은 경로로 읽을 수 있는 소유자 전용 디렉터리를 `TUFTE_BLOG_TEST_SECRET_DIR`로 지정합니다.
- 이미지와 운영 의존성 점검은 `trivy image --scanners vuln,secret lexical-tufte-blog:local`로 실행하고 결과를 기록합니다. 빌드 입력은 기본 이미지 digest, pnpm lockfile, Debian 보안 패키지 버전에 고정합니다. Debian 저장소에서 지정 버전이 교체되면 digest와 패키지 핀을 함께 검토하고 다시 빌드·스캔합니다. [Docker 멀티스테이지 빌드](https://docs.docker.com/build/building/multi-stage/)
