<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  VS Code에서 코드 옆에 EPUB 기술서를 펼쳐 보세요. 낯선 용어가 나오면 앞 장에서 저자가 어떻게 설명했는지 확인하고, 방금 선택한 단어부터 이어 읽을 수 있습니다.
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader">VS Code에 설치</a> · <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX 다운로드</a> · <a href="#spine의-장점">Spine의 장점</a> · <a href="#읽기">읽기</a> ·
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="VS Code의 Spine에서 읽던 문단 옆에 journal이 나온 앞 장의 구절을 띄운 모습">
  </picture>
</p>

<p align="center"><sub>원본 크기의 VS Code 스크린샷 · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">데모 보기</a></sub></p>

## Spine의 장점

3장을 읽다 보니 1장에서 나온 ‘journal’이 무슨 뜻이었는지 가물가물합니다.

1. `journal`을 선택하고 **Look back** 버튼을 누르세요. 지금 읽는 페이지에서 바로 1장의 문장을 볼 수 있습니다.
2. 더 읽고 싶다면 **Open passage** 버튼으로 해당 부분을 여세요. **Back to selection** 버튼으로 돌아오면 한 문단에 같은 단어가 두 번 나와도 처음에 선택한 쪽에 표시됩니다.
3. 한 문장으로 충분하다면 Esc를 누르고 계속 읽으세요. 사이드바의 검색 결과와 책갈피는 그대로 남습니다.

- **책을 열고 바로 읽으세요.** 목차는 필요할 때 펼칠 수 있습니다. 스크롤하면 앞뒤 장을 미리 불러옵니다. 확장 프로그램의 크기는 약 253 KiB입니다.
- **분할 화면에서도 편하게 읽으세요.** Reading은 라틴 문자에는 세리프체를, 한국어·중국어·일본어에는 각 언어에 맞는 글꼴을 적용하고 줄 간격을 조절합니다. 슬라이더 아이콘을 누르면 읽던 페이지에서 바로 바꿔 볼 수 있습니다. 긴 코드와 넓은 표만 따로 가로 스크롤할 수도 있습니다.
- **예제를 편집기로 가져오세요.** 코드 블록을 통째로 복사하거나 선택한 문장을 발췌문으로 저장하세요. 책 제목과 장을 포함해 Markdown으로 복사할 수도 있습니다.
- **책 안에서만 찾습니다.** 본문 표시와 검색은 VS Code 확장 호스트에서 처리합니다. Spine은 독서 활동을 수집하지 않으며 선택한 단어를 외부 서비스에 보내지 않습니다.
- **직접 확인한 범위.** 로컬 도서 18권의 1,134개 장을 모두 열었습니다. 스캔본 541쪽을 차례로 디코딩하면서 문서에 동시에 연결된 페이지 이미지는 최대 5장이었습니다. VS Code 테마 8종에서 본문 대비와 줄바꿈도 확인했습니다. 같은 중국어 문단에서 줄바꿈 위치는 그대로였고 글자와 배경의 명암비는 4.75∶1에서 21∶1 사이였습니다.

## 설치

Node.js 확장 호스트를 사용하는 **VS Code 1.106 이상**이 필요합니다. [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader)에서 바로 설치할 수 있습니다. VSIX로 직접 설치하려면 아래 단계를 따르세요.

1. [GitHub 릴리스](https://github.com/Huey97/spine-epub-reader/releases/latest)에서 `spine-epub-reader-*.vsix`를 내려받습니다.
2. 명령 팔레트에서 **확장: VSIX에서 설치...**(영어 UI에서는 **Extensions: Install from VSIX…**)를 실행하고 내려받은 파일을 선택합니다.
3. 탐색기에서 `.epub`을 열거나 **Spine EPUB Reader: EPUB 열기…** 명령을 실행합니다.

설치 후 **Spine EPUB Reader: 사용 안내서 열기**를 실행하면 VS Code의 표시 언어에 맞는 안내서가 열립니다. 안내서는 영어, 중국어 간체, 일본어, 한국어, 프랑스어, 독일어로 제공됩니다.

다른 확장이 EPUB의 기본 편집기라면 탐색기에서 **Spine EPUB Reader로 열기**를 선택하세요. 이미 열린 탭에서는 **편집기 다시 열기... → Spine EPUB Reader**를 선택하면 됩니다. Spine을 기본 편집기로 쓰려면 VS Code 설정에 아래 내용을 추가하세요.

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## 읽기

### 읽던 곳을 놓치지 않고 찾기

본문이 화면 너비에 맞춰 흐르는 책에서 한 문단 안의 짧은 구절을 선택하세요. **Look back** 버튼을 누르면 앞 문단들에서 같은 표현이 나온 곳을 가까운 순서로 최대 3개까지 보여 줍니다. 뒤의 내용은 **Later** 버튼을 눌러야 보입니다. 책의 원문을 인용하므로 정의 외에 용례도 나올 수 있습니다.

더 멀리 떨어진 구절은 Ctrl/Cmd+F로 책 전체에서 찾으세요. 각 장의 검색이 끝나는 대로 결과가 표시됩니다. Ctrl/Cmd+Shift+F로는 계속 작업 영역을 검색할 수 있습니다.

- **검색을 마치고 돌아가기.** 한 번의 검색으로 나온 결과를 몇 개나 열어 보든 하단의 굽은 화살표를 한 번 클릭하면 처음 읽던 문단으로 돌아갑니다.
- **이전 검색 이어가기.** VS Code에서 EPUB 탭을 새로고침해도 검색창에 검색어가 남습니다. 이미 실행한 검색은 검색 패널이 표시될 때 이어집니다.
- **각주를 확인하고 이어 읽기.** 각주 표시를 눌러 내용을 보고, 각주 안에 연결된 다른 각주도 읽던 자리에서 확인할 수 있습니다. 책마다 책갈피를 최대 100개 저장하고, 장별로 묶어 Markdown으로 복사할 수 있습니다. 책을 다시 열면 마지막으로 읽던 문단부터 이어 읽을 수 있습니다.

### 읽던 페이지에서 보기 설정 바꾸기

- **글꼴과 크기.** 처음 열면 Reading이 적용되고 업데이트하면 저장된 설정이 유지됩니다. 슬라이더 아이콘을 눌러 Reading과 Book default를 비교하거나 세리프체, 산세리프체, 설치된 글꼴 중에서 고르세요. 테마와 글자 크기(75~200%)도 바꿀 수 있습니다.
- **줄 간격과 너비.** Spacing & layout에서 줄 간격을 자동으로 두거나 직접 맞추세요. 가로쓰기에서는 줄 너비를 세 단계로 조절할 수 있습니다. 고정 레이아웃과 스캔본에는 확대·축소와 테마 설정만 표시됩니다.
- **두 쪽을 펼쳐 읽기.** 기본은 스크롤 방식입니다. 가로쓰기 책에서 Spacing & layout을 열고 Pages를 선택하면 휠, 좌우 버튼, Page Up / Page Down으로 책장을 넘길 수 있습니다. 넓은 편집기에서는 두 쪽씩 보입니다. 화면을 분할하거나 글자를 키워 폭이 좁아지면 자동으로 한 쪽씩 보입니다. 복잡한 레이아웃에서는 스크롤 방식으로 돌아갈 수 있습니다.
- **읽기에 집중하기.** 네 모서리 아이콘을 눌러 탐색 메뉴를 숨겨도 글꼴 설정과 원문으로 돌아가는 버튼은 사용할 수 있습니다. 설정이 열려 있다면 Esc를 한 번 눌러 닫고 다시 눌러 집중 모드에서 나오세요.
- **편집기 크기를 바꿔도 읽던 자리 유지하기.** 편집기 높이를 늘리면 읽던 문단이 화면 맨 위로 올라가기 전에 장의 끝에 닿을 수 있습니다. 나중에 편집기 크기를 다시 바꾸거나 탭을 새로고침할 때도 읽던 위치를 찾을 수 있도록 Spine이 해당 문단을 기억합니다.
- **읽기 편한 종이색으로 보기.** Light와 Sepia는 책에서 지정한 본문 서식을 유지하면서 옅게 표시되는 그림 설명에 테마의 글자색과 링크 색을 적용합니다.
- **Dark에서도 그라데이션 배경 위의 글자 읽기.** Dark와 고대비 테마에서는 책에 지정된 그라데이션 위에서도 본문과 링크가 잘 보입니다. 이미지에만 적용되는 그라데이션과 내장 이미지, 고정 레이아웃 페이지는 원래 모양을 유지합니다.

### 예제 복사, 발췌, 참고 자료 확인

- **예제 전체 복사하기.** 본문이 화면 너비에 맞춰 재배치되는 책에서 `pre` 블록 위에 마우스를 올리고 복사 아이콘을 클릭하세요. 블록에 포커스를 두고 텍스트를 선택하지 않은 상태에서 Ctrl/Cmd+C를 눌러도 화면 밖의 내용까지 모두 복사됩니다.
- **출처와 함께 발췌하기.** 화면에 맞춰 재배치되는 본문에서 최대 2,000자를 선택하세요. **Save excerpt** 버튼으로 저장하면 책 한 권당 100개까지 쓸 수 있는 책갈피 중 하나를 사용합니다. **Copy Markdown** 버튼을 누르면 저장하지 않고 복사합니다. 서식이 지정된 블록 안에서 선택한 내용은 Markdown 코드 블록으로 복사됩니다. 발췌문을 열면 해당 원문이 강조 표시됩니다. 원문과 일치하는지 확인할 수 없으면 저장한 위치로 이동합니다.
- **메모 정리하기.** 책갈피 패널에서 Open in editor를 선택하면 장별로 정리된 책갈피와 발췌문이 새 Markdown 탭에서 열립니다. 언제 어디에 저장할지는 직접 정할 수 있습니다.
- **원하는 곳으로 이동한 뒤 돌아오기.** 아래쪽 진행률을 누르고 장 번호와 해당 장 안에서의 위치를 백분율로 입력하세요. 스캔한 장에서는 그 장의 스캔 페이지 번호를 입력합니다. 굽은 화살표를 누르면 읽던 곳으로 돌아갑니다. 스캔 이미지를 누르면 확대됩니다.
- **책에서 원하는 위치 찾기.** 목차가 닫힌 상태로 책을 열면, 목차를 처음 열 때 장 목록과 인쇄본 쪽 번호 메뉴를 채웁니다. 긴 목차에서 항목을 걸러도 상위 제목은 그대로 표시됩니다. 같은 쪽 번호가 반복되면 표기를 달리해 구분합니다. 접힌 예제 안을 가리키는 링크를 따라가면 예제가 펼쳐지고 해당 위치로 이동합니다.
- **판본 확인하기.** 목차에서 Book details를 펼치면 언어와 장 수를 볼 수 있습니다. 책에 출판사, 발행일, EPUB 버전, 식별자가 기록되어 있으면 함께 표시됩니다.
- **편집기를 나눠 써도 읽을 공간 확보하기.** 분할한 편집기의 폭이 좁다면 닫기 버튼을 누르거나 본문을 클릭해 사이드바를 닫으세요.
- **분할 편집기에서 삽화 자세히 보기.** 내장 비트맵 이미지 옆의 **Enlarge**를 선택하면 그림 설명을 보고 확대할 수 있습니다. 배경이 투명한 그림은 **Background**에서 밝은 배경과 어두운 배경을 바꿔 가며 볼 수 있습니다. Tab으로 이미지 보기 영역에 포커스를 옮긴 뒤 방향키로 보이는 범위를 옮기세요. Esc를 누르면 본문으로 돌아갑니다.

| 작업 | 단축키 |
| --- | --- |
| 책에서 검색하기 | **Ctrl+F** 또는 **Cmd+F**. 본문이나 각주에서 선택한 글자가 검색창에 자동으로 입력됩니다. |
| 검색창에서 다음 또는 이전 결과로 이동하기 | 결과가 나오면 **Enter** 또는 **Shift+Enter** |
| 본문이나 각주에서 VS Code 빠른 열기 또는 명령 팔레트 열기 | **Ctrl/Cmd+P** 또는 **Ctrl/Cmd+Shift+P** |
| 이전 또는 다음 페이지로 넘어가기 | 페이지 위아래 끝을 지나 스크롤하거나, 본문에 포커스가 있을 때 **왼쪽 화살표** 또는 **오른쪽 화살표** |
| 키보드로 읽기 | **Page Down** 또는 **Space**로 아래로, **Page Up** 또는 **Shift+Space**로 위로 스크롤합니다. 페이지 끝에서 같은 키를 한 번 더 누르면 이어서 읽을 수 있습니다. |
| 열린 삽화, 각주, 표시 설정 패널 또는 사이드바 닫기 | **Esc** |

EPUB의 읽기 순서에 같은 장이 여러 번 나오면 등장 위치마다 읽던 자리와 책갈피를 따로 저장합니다. 책 안의 링크를 누르면 본문 읽기 순서에서 해당 장이 처음 나오는 위치가 열립니다.

Spine은 먼저 책의 색인을 읽고, 필요한 장과 리소스만 그때 불러옵니다. 디스크에 저장한 파일 중 최대 **1,024 MiB(1 GiB)** 크기의 **DRM 없는 EPUB 2와 3** 파일을 열 수 있습니다. 파일 전체를 확장 호스트로 전달하는 가상 파일 시스템에서는 **160 MiB**까지 지원합니다. 장을 스크롤해 읽거나 기본 단일 페이지 고정 레이아웃을 확대할 수 있습니다. 일반 장에 포함된 리소스는 최대 **20 MiB**까지 불러옵니다. 한도를 넘는 로컬 비트맵 이미지는 **View illustration**을 눌러 하나씩 열 수 있습니다. 이미지만으로 구성된 단순한 장에 너비와 높이가 명시된 세로형 또는 정사각형에 가까운 큰 이미지가 3장 이상 있으면 스크롤에 맞춰 불러옵니다. 스캔 페이지 번호는 장 안의 이미지 순서이므로 인쇄본 쪽 번호와 다를 수 있습니다. 이미지 한 장의 용량 제한은 **12 MiB**입니다. OCR은 지원하지 않습니다. 화면 너비에 따라 줄이 바뀌는 본문은 두 쪽씩 볼 수 있습니다. 출판사가 지정한 고정형 펼침면과 오디오, 비디오, 미디어 오버레이는 지원하지 않습니다.

**장과 장 사이를 이어서 읽으세요.** 화면 너비에 맞춰 줄이 바뀌는 가로쓰기 본문에서는 한 장의 마지막 문단과 다음 장의 제목을 한 화면에서 볼 수 있습니다. 앞 문단을 다시 읽으려면 위로 조금만 스크롤하세요. Spine은 앞뒤 장의 본문을 미리 배치하고 읽기 화면에 최대 세 장만 열어 둡니다. 장의 용량이 크거나 연결 속도가 느리면 잠시 기다려야 할 수 있습니다. 페이지 모드, 세로쓰기, 스캔한 페이지, 고정 레이아웃, 별도 스크롤 영역이 있는 장에서는 기존 방식으로 이동합니다. 장을 불러오지 못하면 다시 시도하거나 다음 장으로 넘어갈 수 있습니다.

**오프라인으로 듣기.** 헤드폰 버튼을 누르면 현재 문단부터 읽어 줍니다. 듣고 싶은 부분만 먼저 선택해도 됩니다. 중국어 표준어와 영어 음성 중에서 선택하고, 재생을 잠시 멈추거나 속도를 조절할 수 있습니다. 읽고 있는 문단이 강조되며, 장을 읽을 때는 코드 블록을 건너뜁니다. 선택한 부분이나 장이 끝나면 재생이 멈춥니다. 처음에는 음성 압축 파일 두 개가 든 폴더를 선택하거나 약 360 MiB의 다운로드를 허용하세요. GitHub에서 Kokoro 모델을, npm에서 sherpa-onnx 런타임을 받습니다. Remote SSH로 연결하면 원격 호스트에서 음성을 합성하고 내 컴퓨터의 VS Code에서 재생합니다. 본문은 음성 서비스로 전송되지 않습니다. 사람 이름이나 전문 용어를 잘못 읽을 수 있습니다.

책은 읽기 전용으로 열립니다. 읽던 위치, 책갈피, 표시 설정은 VS Code 확장 호스트에 저장합니다. 책에 들어 있는 스크립트와 외부에서 불러오는 삽입 콘텐츠는 차단합니다. 외부 HTTP 또는 HTTPS 링크를 누르면 브라우저에서 열립니다. 확장은 원격 분석 데이터를 수집하지 않습니다.

## 읽을 수 있는 언어

- **중국어, 일본어, 한국어.** 중국어 간체·번체와 한국어를 읽을 수 있습니다. 일본어는 루비 주석이 있는 가로쓰기와 세로쓰기를 모두 지원합니다. 중국어와 일본어 본문에서 라틴 문자나 숫자와 맞닿는 곳의 간격을 조금 넓혀 표시합니다.
- **라틴 문자, 키릴 문자, 그리스 문자.** 영어, 프랑스어, 독일어, 스페인어, 포르투갈어, 베트남어, 튀르키예어, 웨일스어, 마오리어, 스와힐리어, 러시아어, 우크라이나어, 그리스어로 테스트했습니다.
- **오른쪽에서 왼쪽으로 쓰는 문자와 그 밖의 문자 체계.** 아랍어, 히브리어, 페르시아어, 우르두어를 테스트했습니다. 벵골어, 힌디어, 네팔어, 타밀어, 태국어, 라오어, 크메르어, 버마어, 암하라어, 조지아어, 아르메니아어, 체로키어, 이누크티투트어에 쓰이는 문자도 테스트했습니다.

검색하거나 복사할 때 원문 글자가 바뀌지 않습니다. EPUB에 내장된 글꼴이나 시스템에 설치된 글꼴을 사용합니다. 읽기 화면의 버튼과 메뉴는 영어와 중국어 간체로 제공됩니다. [지원 언어와 글꼴 테스트](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#多语言正文)

## 벤치마크

Linux x64 컴퓨터 한 대에서 VS Code 1.106.3으로 **총 72개 장에 삽화가 든 74.3 MiB EPUB**을 열어 측정했습니다.

| 리더 | 빠른 열기부터 첫 삽화 디코딩이 끝날 때까지 |
| --- | ---: |
| **Spine 0.7.1** | **400 ms** |
| Zovo EPUB Viewer | 666 ms |
| Office Viewer | 2,841 ms |

Spine에서 장을 전환하는 테스트는 별도로 10번 진행했습니다. 전환한 장의 이미지 디코딩이 끝날 때까지 **중앙값 142 ms, P95 165 ms**가 걸렸습니다. 위의 첫 삽화 디코딩 시간은 같은 컴퓨터에서 리더별로 독립된 VS Code 프로필을 사용해 책을 한 번씩 열어 측정했습니다. [테스트 환경과 결과](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

용량이 작은 DAISY 테스트 도서 세 권에서는 Zovo가 가장 빨랐습니다. 리더마다 각 책을 5번씩 열고 표지 이미지의 디코딩이 끝날 때까지 걸린 시간을 쟀습니다. 책별 중앙값의 범위는 Zovo **278–299 ms**, Spine **332–386 ms**, Office Viewer **668–679 ms**였습니다. [공개 테스트 도서와 측정 결과](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

삽화가 든 같은 EPUB으로 Node.js에서 별도 벤치마크를 12회 실행했습니다. 첫 검색 결과 묶음이 나오기까지 **중앙값 0.2 ms**, 책 전체를 검색하는 데 **중앙값 16.4 ms**가 걸렸습니다. 두 수치는 EPUB 엔진의 처리 시간을 나타냅니다. [벤치마크 스크립트](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

72장에서 Look back을 12회 실행했습니다. 매번 문단 캐시를 비운 상태에서 첫 번째 구절을 찾는 데 걸린 시간의 중앙값은 0.5 ms, 세 구절을 모두 찾기까지는 0.9 ms였습니다. 엔진 처리 시간만 측정했으며 VS Code와의 메시지 교환 및 화면 표시 시간은 제외했습니다.

## 다른 VS Code 리더와 비교

[**Office Viewer 4.2.3**](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office)에서는 여러 형식의 문서 파일을 열 수 있으며, EPUB에서 읽던 위치도 저장됩니다. Spine은 필요한 장만 불러오며, 위의 삽화 EPUB 테스트에서 첫 이미지를 더 빠르게 디코딩했습니다.

[**Zovo EPUB Viewer**](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader)는 이미지가 포함된 장을 Markdown으로 내보낼 수 있습니다. 두 리더 모두 스크롤과 두 쪽 보기, 각주 미리 보기, 키보드를 이용한 검색 결과 이동을 지원합니다. Spine에서는 페이지를 떠나지 않고 앞부분의 용례를 확인할 수 있으며 책에 포함된 글꼴과 인라인 SVG도 볼 수 있습니다.

[**VSRead**](https://marketplace.visualstudio.com/items?itemName=vsread.vsread)는 책장과 페이지 나누기, 읽기 기록을 제공합니다. Spine에서는 원문을 선택하고 긴 코드 줄이나 넓은 표를 페이지 안에서 가로로 스크롤할 수 있습니다. 다시 열 때는 마지막으로 읽던 문단부터 이어집니다.

[**renkun EPUB Reader**](https://marketplace.visualstudio.com/items?itemName=renkun.reader)는 키보드로 빠르게 열 수 있으며 책장과 리더 내 글꼴 설정을 제공합니다. Spine은 EPUB을 VS Code 편집기 탭에서 열고 편집기의 고대비 테마를 따릅니다. VS Code의 작업 영역 검색도 그대로 사용할 수 있습니다.

[**Book Reader**](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader)는 하이라이트, 메모, 이미지 도구, 소리 내어 읽기를 지원합니다. Spine에서는 책 전체 검색 결과를 나오는 대로 확인하거나 인쇄본 쪽 번호로 이동해 기술서의 참고 내용을 찾을 수 있습니다.

[**PDF & EPUB Book Reader**](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader)는 작업 영역에 서재를 만들고 주석과 책갈피를 Markdown으로 내보낼 수 있습니다. Spine은 책을 검색하면서 찾은 결과부터 보여 주며 책갈피를 장별로 묶어 Markdown으로 복사할 수 있습니다.

### 데스크톱 리더와 비교

[**calibre**](https://manual.calibre-ebook.com/viewer.html)는 서재 관리, 페이지 보기와 연속 스크롤, 하이라이트, 소리 내어 읽기를 지원합니다. Spine에서는 코드 옆에 EPUB 기술서를 열어 두고 평소 쓰던 편집기 단축키로 읽을 수 있습니다.

[**Thorium Reader**](https://www.edrlab.org/software/thorium-reader/)는 EPUB 접근성 기능, 미디어 오버레이, 주석, 도서 목록을 지원합니다. Spine은 로컬 EPUB을 편집기 탭에 열어 두고 코드나 터미널로 옮겨 가도 읽던 문단을 기억합니다.

[**Foliate**](https://github.com/johnfactotum/foliate/releases)는 정교한 본문 조판, 제스처로 페이지 넘기기, 주석, 소리 내어 읽기를 지원합니다. Spine에서는 넓은 표와 긴 코드 줄을 편집기 안에서 보고, 각주를 읽던 자리에서 미리 보고, 책갈피를 장별로 묶어 복사할 수 있습니다.

[비교 자료, 이슈 보고, 구현 기록](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)

W3C EPUB 테스트 중 4개를 골라 확인했습니다. Spine과 Office Viewer는 MathML, 내장 SVG, WOFF2 글꼴, 데이터 URL 이미지를 표시했습니다. Zovo에서는 MathML과 데이터 URL 이미지가 표시됐습니다. [테스트 사례와 관찰 결과](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#w3c-epub-公开用例)

## 피드백과 기여

VS Code에서 EPUB을 가장 편하게 읽을 수 있도록 Spine을 함께 만들어 주세요. 좋았던 점이나 불편했던 점을 알려 주시고, 필요한 기능을 제안하거나 풀 리퀘스트를 보내 주세요. 스크린샷이나 재현 방법, 공유할 수 있는 작은 EPUB 파일을 함께 보내 주시면 제보 내용을 테스트로 만드는 데 도움이 됩니다. [피드백 보내기](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [개발에 기여하기](#개발) · [제품 로드맵](https://github.com/Huey97/spine-epub-reader/blob/main/docs/roadmap.md)

## 개발

확장을 빌드하거나 패키징하려면 Node.js **22.2 이상**을 설치하세요.

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

`npm run package`를 실행하면 `release/`에 VSIX가 생성됩니다.

파서와 확장 호스트는 `npm test`로 테스트합니다. Webview를 테스트하려면 `npx playwright-core install chromium`으로 Chromium을 설치한 뒤 `npm run test:ui`를 실행하세요.

- [테스트와 벤치마크](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)
- [EPUB 리더 비교](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)
- [Marketplace에 게시하기](https://github.com/Huey97/spine-epub-reader/blob/main/docs/publishing.md)

`test/fixtures.mjs`로 만든 소용량 EPUB은 책에 지정된 스타일과 관련된 문제를 재현할 때 유용합니다.

[MIT 라이선스](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [제3자 고지](THIRD_PARTY_NOTICES.md)
