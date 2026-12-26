# F01–F22 기능 쇼케이스

저장소에서 공개 HTML과 편집용 JSON 세 파일을 생성합니다. 출력 폴더는 새 경로를 지정합니다.

```sh
pnpm upstream:assets:sync
pnpm --filter @lexical-tufte/blog-example... build
pnpm --filter @lexical-tufte/blog-example showcase /tmp/tufte-showcase
python3 -m http.server 5193 --bind 127.0.0.1 --directory /tmp/tufte-showcase
```

[쇼케이스 열기](http://127.0.0.1:5193/)에서 HTML을 읽고 원하는 JSON을 내려받습니다. [Playground](http://127.0.0.1:5173/)에서 **Open JSON**을 눌러 같은 문서를 편집합니다. 추가 JSON을 **Preview Articles**에 넣으면 합본 발행도 확인할 수 있습니다.

| 작업 ID | 확인할 표본과 동작 |
| --- | --- |
| F01–F05 | 공식 Tufte 예제의 글 배치와 ET Book, 추가 예제의 한글·라틴, 제목·부제목의 코드, H2 앵커 링크와 인라인 스타일을 확인합니다. |
| F06–F09 | 추가 예제의 중첩 글머리표·번호·정의 목록, 구분선, 인용 출처와 인용 안 노트를 확인합니다. 제사와 복수 인용은 공식 예제에 있습니다. |
| F10–F13 | 표·노트 예제에서 번호 있는 노트, 마진노트, 노트 속 이미지, 본문 그림과 캡션을 확인합니다. 공식 예제의 그림 속 노트도 비교합니다. |
| F14–F19 | 표·노트 예제에서 본문 폭·전체 폭·가로 스크롤 표 및 헤더를 확인합니다. 추가 예제에는 전체 폭 블록, 코드와 본문·전체 폭 ImageQuilt가 있으며 공식 예제에는 영상 임베드가 있습니다. |
| F20–F22 | 759·760·761px 사이에서 노트를 Tab과 Space로 열어 보고 밝은·어두운 테마를 비교합니다. 같은 페이지의 각 글에서 노트 번호와 앵커가 독립적인지 확인합니다. |

실제 글의 작성·백업·발행 흐름은 [블로그 운영 예제 설치 가이드](../examples/blog/README.md)를 사용합니다. 브라우저와 실제 장치의 검증 상태는 [P6 수락 증거표](P6_VERIFICATION.ko.md)에 있습니다.

표본을 갱신할 때는 두 ImageQuilt가 로드된 뒤 브라우저의 원본 이미지 치수와 HTML에 저장된 치수가 일치하는지 확인합니다. 세 JSON을 다시 열어 편집기에서 지원하지 않는 구조가 추가되지 않았는지 확인합니다.
