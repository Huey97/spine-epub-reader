<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">VS Code에서 기술 EPUB을 읽으세요. 책 전체를 검색하고, 읽던 자리에서 각주를 확인하고, 마지막으로 읽은 문단으로 돌아갈 수 있습니다.</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX 다운로드</a> · <a href="#spine의-장점">Spine의 장점</a> · <a href="#읽기">읽기</a> · <a href="#개발">개발</a>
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

- 읽는 장과 삽화만 필요할 때 불러옵니다.
- 긴 코드와 표는 페이지 안에서 가로로 스크롤할 수 있습니다. 내장 글꼴, 루비 주석, MathML 3 수식을 지원합니다.
- 책 전체를 검색하면서 준비된 장부터 결과를 표시합니다. 읽던 자리에서 각주를 미리 볼 수 있습니다.
- 오프라인으로 읽을 수 있습니다. 읽던 위치, 책갈피, 표시 설정은 확장 호스트에 저장됩니다.

## 설치

Node.js 확장 호스트와 **VS Code 1.106 이상**이 필요합니다.

1. [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest)에서 `spine-epub-reader-*.vsix`를 내려받습니다.
2. 명령 팔레트에서 **Extensions: Install from VSIX…**(VSIX에서 설치)를 실행합니다.
3. 탐색기에서 `.epub`을 엽니다. 다른 확장이 기본값이면 **다른 편집기로 다시 열기**에서 **Spine EPUB Reader**를 선택합니다.

## 읽기

- 페이지 위나 아래 끝에서 계속 스크롤하거나 **이전 페이지**, **다음 페이지**를 사용합니다. Page Up, Page Down, Space로도 읽을 수 있습니다.
- **Ctrl/Cmd+F**로 책을 검색합니다. 본문이나 각주에서 선택한 텍스트가 검색창에 입력됩니다.
- 목차나 인쇄된 페이지 번호로 이동하고 책갈피를 저장할 수 있습니다. 탭을 다시 열면 마지막으로 읽은 문단으로 돌아갑니다.
- **Appearance**에서 테마, 글꼴, 크기, 줄 간격을 조정합니다. 투명한 삽화를 확대할 때는 배경을 바꿀 수 있습니다.

최대 **160 MiB**의 DRM 없는 EPUB 2 및 EPUB 3을 지원합니다. 설치 후 명령 팔레트의 **Spine EPUB Reader: 사용 안내서 열기**로 VS Code의 표시 언어에 맞는 안내서를 열 수 있습니다.

## 개발

Node.js **22.2 이상**에서 `npm ci` 및 `npm run build`를 실행합니다. `npm test`로 테스트하고 `npm run package`로 VSIX를 빌드합니다. [테스트 및 비교](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)

읽기 어려운 부분이나 필요한 기능이 있으면 사용 환경과 함께 알려 주세요. [의견 보내기](https://github.com/Huey97/spine-epub-reader/issues/new/choose)

[MIT License](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE)
