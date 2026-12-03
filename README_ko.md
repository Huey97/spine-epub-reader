<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  VS Code에서 기술 EPUB을 읽으세요. 책 전체를 검색하고, 읽던 자리에서 각주를 미리 보고, 마지막으로 읽은 문단으로 돌아갈 수 있습니다.
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX 다운로드</a> · <a href="#spine의-장점">Spine의 장점</a> · <a href="#읽기">읽기</a> ·
  <a href="#개발">개발</a>
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README.md" lang="en">English</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_zh.md" lang="zh-CN">简体中文</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ja.md" lang="ja">日本語</a> ·
  <strong lang="ko">한국어</strong> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_fr.md" lang="fr">Français</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_de.md" lang="de">Deutsch</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.webp">
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">
    <source media="(prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="VS Code의 Spine에서 Database Field Notes의 목차와 SQL 예제를 보여 주는 화면">
  </picture>
</p>

<p align="center"><sub>VS Code 원본 크기 스크린샷 · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">데모 보기</a></sub></p>

## Spine의 장점

- **다운로드 크기는 약 200 KiB이며 스크롤하는 동안 다음 읽기를 준비합니다.** 페이지 가장자리에 다가가면 앞뒤 장을 미리 불러오고 소량의 데이터를 읽기 화면에 보관합니다.
- **기술 서적에 맞춘 기능.** 원문을 선택하고 복사할 수 있습니다. 중국어와 일본어 본문에서 라틴 문자나 숫자가 나란히 나오면 약간의 시각적 여백을 둡니다. 폭이 넓은 코드와 표는 페이지 안에서 가로로 스크롤할 수 있습니다. 내장 글꼴, 검색 가능한 루비 주석, 일본어 세로쓰기, 괄호와 구분 기호를 보존하는 MathML 3을 지원합니다.
- **장 전체를 넘나드는 검색.** Ctrl/Cmd+F를 누르면 처리가 끝난 장부터 일치 항목이 표시됩니다. 결과를 열면 책에서 일치하는 단어가 강조됩니다. 인쇄 페이지 번호로 이동하고, 각주를 미리 보고, 읽던 문단으로 돌아갈 수 있습니다. Ctrl/Cmd+Shift+F는 계속 VS Code 작업 영역 검색에 사용됩니다.
- **오프라인 읽기와 로컬 상태 저장.** 읽던 위치, 책갈피, 타이포그래피 설정은 확장 호스트에 저장됩니다. Spine은 원격 분석 데이터를 수집하지 않습니다.

## 설치

Node.js 확장 호스트를 사용하는 **VS Code 1.106 이상**이 필요합니다.

1. [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest)에서 `spine-epub-reader-*.vsix`를 다운로드합니다.
2. 명령 팔레트에서 **VSIX에서 설치…**(**Extensions: Install from VSIX…**)를 실행하고 다운로드한 파일을 선택합니다.
3. 탐색기에서 `.epub`을 열거나 **Spine EPUB Reader: EPUB 열기…** 명령을 실행합니다.

설치한 뒤 **Spine EPUB Reader: 사용 안내서 열기**를 실행하면 VS Code 표시 언어에 맞춰 이 안내서를 엽니다. English, 简体中文, 日本語, 한국어, Français, Deutsch를 지원합니다.

다른 확장이 EPUB의 기본 편집기라면 탐색기에서 **Spine EPUB Reader로 열기**를 선택하거나, 열린 탭에서 **다른 편집기로 다시 열기… → Spine EPUB Reader**를 선택하세요. Spine을 기본값으로 지정하려면 VS Code 설정에 다음을 추가하세요.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## 본문 언어

- **중국어, 일본어, 한국어.** 중국어 간체와 번체, 한국어, 루비 주석이 있는 일본어 가로쓰기와 세로쓰기를 읽을 수 있습니다. 중국어와 일본어 본문에 라틴 문자나 숫자가 섞이면 약간의 시각적 여백을 둡니다.
- **라틴 문자, 키릴 문자, 그리스 문자.** 영어, 프랑스어, 독일어, 스페인어, 포르투갈어, 베트남어, 튀르키예어, 웨일스어, 마오리어, 스와힐리어, 러시아어, 우크라이나어, 그리스어로 테스트했습니다.
- **오른쪽에서 왼쪽으로 쓰는 문자와 기타 문자.** 아랍어, 히브리어, 페르시아어, 우르두어와 함께 벵골어, 힌디어, 네팔어, 타밀어, 태국어, 라오어, 크메르어, 버마어, 암하라어, 조지아어, 아르메니아어, 체로키어, 이누크티투트어에 쓰이는 문자도 테스트했습니다.

검색과 복사 시 원문 문자가 유지됩니다. Spine은 EPUB에 내장된 글꼴이나 시스템 글꼴을 사용합니다. 읽기 화면의 조작 요소는 영어와 중국어 간체로 제공됩니다. [지원 언어 및 글꼴 테스트](docs/testing.md#多语言正文)

## 벤치마크

Linux x64 호스트 한 대에서 VS Code 1.106.3을 사용해 **삽화가 포함된 72장, 74.3 MiB EPUB**을 측정했습니다.

| 리더 | 빠른 열기부터 첫 삽화 디코딩 완료까지 |
| --- | ---: |
| **Spine 0.5.2** | **329 ms** |
| Zovo EPUB Viewer | 559 ms |
| Office Viewer | 2,619 ms |

장을 10회 전환해 삽화 디코딩까지 걸린 시간을 측정한 결과, Spine은 **중앙값 100 ms, P95 133 ms**였습니다. 이 단일 실행 데스크톱 측정은 같은 호스트에서 별도의 VS Code 프로필을 사용했습니다. [테스트 환경과 결과](docs/testing.md#052-性能对照)

용량이 작은 DAISY 테스트 도서 세 권에서는 Zovo가 가장 빨랐습니다. 책 한 권당 5회씩 열었을 때 표지 표시 시간의 중앙값 범위는 Zovo **281–311 ms**, Spine **298–323 ms**, Office Viewer **624–707 ms**였습니다. [공개 테스트 도서와 측정 결과](docs/testing.md#daisy-公开样书对照)

같은 삽화 EPUB을 별도의 Node.js 벤치마크에서 12회 측정했습니다. 첫 검색 결과 묶음은 **중앙값 0.2 ms**에 도착했고, 전체 검색은 **중앙값 11.8 ms**에 완료됐습니다. 이 수치는 EPUB 엔진을 측정한 결과입니다. [벤치마크 스크립트](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

## 읽기

- **책 안에서 원하는 위치 찾기.** 목차가 처음에 닫혀 있으면 목차를 처음 열 때 장 목록과 인쇄 페이지 메뉴를 만듭니다. 긴 목차를 필터링할 때도 상위 제목이 유지됩니다. 중복 인쇄 페이지 번호는 서로 다른 레이블로 구분합니다. 접힌 예제를 가리키는 참조를 따라가면 해당 예제가 펼쳐지고 목표 위치로 이동합니다.
- **분할 편집기에서 읽기 공간 확보하기.** 좁은 분할 편집기에서는 닫기 버튼을 누르거나 본문을 클릭해 사이드바를 닫을 수 있습니다.
- **필요한 내용을 확인하고 계속 읽기.** 표시된 각주와 그 안의 중첩 각주를 읽던 자리에서 확인할 수 있습니다. 책마다 최대 100개의 책갈피를 저장하고 장별로 묶어 Markdown으로 복사할 수 있습니다. 책을 다시 열면 마지막으로 읽은 문단부터 이어 읽을 수 있습니다.
- **편집기 크기를 바꿔도 읽던 자리 유지하기.** 편집기가 높아지면 현재 문단이 화면 맨 위에 닿기 전에 장 끝에 도달할 수 있습니다. Spine은 편집기 크기를 다시 조정하거나 탭을 다시 불러올 때까지 해당 문단을 기억합니다.
- **이전 검색으로 돌아가기.** VS Code에서 열린 EPUB 탭을 다시 불러오면 검색창에 이전 검색어가 남아 있습니다. 실행한 검색은 검색 패널이 표시되면 이어집니다.
- **분할 편집기에서 삽화 살펴보기.** 내장 래스터 이미지 옆의 **Enlarge**를 선택하면 이미지 설명을 보고 확대할 수 있습니다. 투명한 삽화는 **Background**에서 밝은 배경과 어두운 배경을 전환할 수 있습니다. Tab으로 이미지 보기 영역에 초점을 맞춘 뒤 방향키로 이동하고, Esc를 눌러 본문으로 돌아갑니다.
- **본문 글꼴 설정하기.** 책의 타이포그래피를 유지하거나 **Appearance → Text font**에서 세리프체, 산세리프체 또는 설치된 글꼴을 선택할 수 있습니다. 테마, 글자 크기, 줄 간격은 각각 조절할 수 있습니다.
- **읽기 편한 배경색 사용하기.** Light와 Sepia는 책의 타이포그래피를 유지하면서 색이 옅은 발행사 캡션에 테마의 텍스트와 링크 색을 적용합니다.
- **Dark 테마에서 배경색이 있는 본문 읽기.** Dark와 고대비 테마는 책에 지정된 그라데이션 위에서도 텍스트와 링크를 읽기 쉽게 표시합니다. 이미지에만 적용된 그라데이션, 내장 이미지, 고정 레이아웃 페이지는 원래 스타일을 유지합니다.

| 동작 | 단축키 |
| --- | --- |
| 책에서 텍스트 찾기 | **Ctrl+F** 또는 **Cmd+F**. 본문이나 각주에서 선택한 텍스트가 검색창에 채워집니다. |
| 검색창에서 결과 간 이동 | 일치 항목이 표시되면 **Enter** 또는 **Shift+Enter** |
| 이전 또는 다음 페이지 | 위쪽이나 아래쪽 가장자리를 지나 계속 스크롤하거나, 본문에 초점을 두고 **왼쪽** 또는 **오른쪽 화살표** |
| 키보드로 읽기 | **Page Down** 또는 **Space**로 아래로 스크롤하고, **Page Up** 또는 **Shift+Space**로 위로 스크롤합니다. 페이지 끝에서 한 번 더 누르면 계속 읽을 수 있습니다. |
| 현재 삽화, 각주, 표시 설정 패널 또는 사이드바 닫기 | **Esc** |

EPUB의 읽기 순서에 같은 장이 여러 번 나오면 위치마다 진행 상태와 책갈피를 따로 기록합니다. 책 내부의 링크는 본문 읽기 순서에서 처음 등장하는 위치를 엽니다.

Spine은 먼저 책의 색인을 읽고 필요한 장과 리소스를 그때 불러옵니다. 최대 **160 MiB**의 **DRM 없는 EPUB 2 및 3**을 지원하며, 장을 스크롤하고 기본적인 단일 페이지 고정 레이아웃을 확대할 수 있습니다. 장마다 내장 리소스는 **20 MiB**까지 사용할 수 있습니다. 한도를 초과하는 이미지는 자리 표시자로 표시됩니다. 페이지 매김, 펼침면, 오디오, 비디오, 미디어 오버레이는 현재 지원 범위에 포함되지 않습니다.

페이지 가장자리에 가까워지면 Spine은 앞뒤 장을 준비합니다. 한 번의 트랙패드 제스처는 새로 열린 페이지에서 멈춥니다. 다시 가장자리를 넘어 위로 스크롤하면 이전 페이지 끝에서 이어 읽을 수 있습니다. 장을 불러오지 못하면 읽기 화면에서 다시 시도하거나 다음 페이지로 넘어갈 수 있습니다.

책은 읽기 전용으로 열립니다. 진행 상태, 책갈피, 표시 설정은 VS Code 확장 호스트에 저장됩니다. 책에 포함된 스크립트와 원격 임베드는 차단됩니다. 외부 HTTP 및 HTTPS 링크를 선택하면 브라우저에서 열립니다. 확장은 원격 분석 데이터를 수집하지 않습니다.

## 다른 VS Code 리더와 비교

**[Office Viewer 4.2.3](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office)**는 여러 문서 형식을 열고 EPUB 읽기 진행 상태를 기억합니다. Spine은 필요한 장만 불러오며, 위의 삽화 EPUB 테스트에서 첫 이미지를 더 빨리 디코딩했습니다.

**[Zovo EPUB Viewer](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader)**는 페이지 방식, 스크롤 방식, 2단 보기, 각주 미리 보기, 키보드 검색 결과 탐색을 지원합니다. Spine은 발행사의 CSS, 내장 글꼴, 인라인 SVG를 보존하고 단일 페이지 고정 레이아웃을 편집기에 맞춥니다.

**[VSRead](https://marketplace.visualstudio.com/items?itemName=vsread.vsread)**는 책장, 페이지 매김, 읽기 기록을 제공합니다. Spine에서는 원문을 선택하고, 폭이 넓은 코드와 표를 페이지 내부에서 가로로 스크롤하고, 마지막으로 읽은 문단에서 이어 읽을 수 있습니다.

**[renkun EPUB Reader](https://marketplace.visualstudio.com/items?itemName=renkun.reader)**는 키보드로 빠르게 열 수 있으며, 책장과 리더 전용 글꼴 설정을 제공합니다. Spine은 EPUB을 VS Code 편집기 탭으로 열고, 작업 영역 검색을 그대로 사용할 수 있으며, 편집기의 고대비 테마를 적용합니다.

**[Book Reader](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader)**는 강조 표시, 노트, 이미지 도구, 읽어 주기를 지원합니다. Spine은 책 검색 결과를 순차적으로 보여 주고 인쇄 페이지 번호로 이동해 기술 서적의 참고 내용을 찾아볼 수 있게 합니다.

**[PDF & EPUB Book Reader](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader)**는 작업 영역에 서재를 제공하고 주석과 책갈피를 Markdown으로 내보낼 수 있습니다. Spine은 책을 검색하는 도중에 일치 항목을 표시하고 책갈피를 장별로 묶어 Markdown으로 복사합니다.

### 데스크톱 리더와 비교

**[calibre](https://manual.calibre-ebook.com/viewer.html)**는 서재를 관리하며 페이지 방식과 연속 스크롤 방식, 강조 표시, 읽어 주기를 제공합니다. Spine에서는 평소 쓰는 편집기 단축키로 코드 옆에 기술 EPUB을 열어 읽을 수 있습니다.

**[Thorium Reader](https://www.edrlab.org/software/thorium-reader/)**는 EPUB 접근성 기능, 미디어 오버레이, 주석, 도서관 카탈로그를 지원합니다. Spine은 로컬 EPUB을 편집기 탭에 열어 두고 코드나 터미널로 전환해도 읽던 문단을 기억합니다.

**[Foliate](https://github.com/johnfactotum/foliate/releases)**는 세밀한 타이포그래피, 제스처를 이용한 페이지 넘기기, 주석, 읽어 주기를 제공합니다. Spine은 편집기 안에 폭이 넓은 표와 코드를 표시하고, 읽던 자리에서 각주를 미리 보여 주며, 책갈피를 장별로 묶어 복사합니다.

[비교 출처, 이슈 보고서와 구현 기록](docs/research.md)

선별한 W3C EPUB 테스트 4개에서 Spine과 Office Viewer는 MathML, 내장 SVG, WOFF2 글꼴, 데이터 URL 이미지를 렌더링했습니다. Zovo는 MathML과 데이터 URL 테스트를 렌더링했습니다. [테스트 사례와 관찰 결과](docs/testing.md#w3c-epub-公开用例)

## 피드백과 기여

Spine을 VS Code에서 EPUB을 읽는 가장 좋은 방법으로 만드는 데 함께해 주세요. 만족스러웠던 점이나 불편했던 점을 알려 주고, 기능을 제안하거나 풀 리퀘스트를 보내 주세요. 스크린샷, 재현 단계 또는 공유 가능한 작은 EPUB 파일을 첨부하면 피드백을 테스트로 옮기는 데 도움이 됩니다. [피드백 보내기](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [개발에 기여하기](#개발)

## 개발

확장을 빌드하거나 패키징하려면 Node.js **22.2 이상**을 설치하세요.

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

`npm run package`를 실행하면 `release/`에 VSIX가 생성됩니다.

파서와 확장 호스트를 테스트하려면 `npm test`를 실행합니다. Webview 테스트는 `npx playwright-core install chromium`을 실행한 뒤 `npm run test:ui`를 실행합니다.

- [테스트와 벤치마크](docs/testing.md)
- [EPUB 리더 비교](docs/research.md)
- [Marketplace 게시](docs/publishing.md)

`test/fixtures.mjs`로 만든 작은 EPUB을 사용하면 발행사의 EPUB 스타일과 관련된 문제를 재현하는 데 도움이 됩니다.

[MIT 라이선스](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [제3자 고지](THIRD_PARTY_NOTICES.md)
