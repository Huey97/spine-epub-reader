<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">VS Code で技術書 EPUB を読む。書籍全体を検索し、脚注をその場で参照し、前回の段落から読み進められます。</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX をダウンロード</a> · <a href="#spine-の特長">Spine の特長</a> · <a href="#読み方">読み方</a> · <a href="#開発">開発</a>
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README.md" lang="en">English</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_zh.md" lang="zh-CN">简体中文</a> ·
  <strong lang="ja">日本語</strong> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ko.md" lang="ko">한국어</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_fr.md" lang="fr">Français</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_de.md" lang="de">Deutsch</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.webp">
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">
    <source media="(prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="VS Code の Spine で『Database Field Notes』の目次と SQL の例を表示した画面">
  </picture>
</p>

<p align="center"><sub>VS Code の原寸画像 · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">デモを見る</a></sub></p>

## Spine の特長

- 読む章と画像だけを必要に応じて読み込みます。
- 長いコードや表はページ内で横スクロールできます。埋め込みフォント、ルビ、MathML 3 の数式に対応します。
- 書籍全体を検索しながら、準備できた章から結果を表示します。脚注はその場で確認できます。
- オフラインで読めます。読書位置、しおり、表示設定は拡張機能ホストに保存されます。

## インストール

Node.js 拡張機能ホストで動作する **VS Code 1.106 以降**が必要です。

1. [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest) から `spine-epub-reader-*.vsix` をダウンロードします。
2. コマンド パレットで **Extensions: Install from VSIX…**（VSIX からのインストール）を実行します。
3. エクスプローラーから `.epub` を開きます。別の拡張機能が既定の場合は、**エディターを再度開く方法**で **Spine EPUB Reader** を選択します。

## 読み方

- ページ最上部や最下部を越えてスクロールするか、**前のページ**・**次のページ**を選びます。キーボードでも Page Up、Page Down、Space で読み進められます。
- **Ctrl/Cmd+F** で本の中を検索します。本文や脚注で選択した文字が検索欄に入ります。
- 目次や印刷ページ番号から移動し、しおりを追加できます。タブを開き直しても前回の段落に戻れます。
- **Appearance** でテーマ、フォント、文字サイズ、行間を調整できます。透明な図を拡大したときは背景も切り替えられます。

DRM のない EPUB 2 と EPUB 3 に対応し、サイズ上限は **160 MiB** です。インストール後は、コマンド パレットの **Spine EPUB Reader: 使い方ガイドを開く** で、VS Code の表示言語に合ったガイドを開けます。

## 開発

Node.js **22.2 以降**で `npm ci` と `npm run build` を実行します。テストは `npm test`、VSIX の作成は `npm run package` で実行できます。 [テストと比較](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)

読みづらい箇所や欲しい機能があれば、読書環境とあわせてお知らせください。 [フィードバックを送る](https://github.com/Huey97/spine-epub-reader/issues/new/choose)

[MIT License](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE)
