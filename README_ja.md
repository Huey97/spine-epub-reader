<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  VS Code で技術書の EPUB を読めます。書籍全体を検索し、脚注をその場で確認し、最後に読んだ段落から再開できます。
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX をダウンロード</a> · <a href="#spine-の特長">Spine の特長</a> · <a href="#読み方">読み方</a> ·
  <a href="#開発">開発</a>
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="VS Code の Spine で『Database Field Notes』の章一覧と SQL の例を表示した画面">
  </picture>
</p>

<p align="center"><sub>VS Code の原寸キャプチャ · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">デモを見る</a></sub></p>

## Spine の特長

- **ダウンロードは約 200 KiB。スクロールに合わせて章を先読み。** ページの端に近づくと隣の章を準備し、少量のデータをリーダー内に保持します。
- **技術書に適した表示。** 原文を選択してコピーできます。中国語や日本語の本文では、ラテン文字や数字との間に見た目上の小さな間隔を設けます。幅の広いコードや表はページ内でスクロールできます。埋め込みフォント、検索できるルビ、日本語の縦書きに対応し、MathML 3 では括弧や区切り記号も表示します。
- **章をまたいで調べる。** Ctrl/Cmd+F では、章ごとに検索が終わるたびに一致箇所を表示します。結果を開くと本の中で該当語句が強調表示されます。印刷ページ番号への移動、脚注のプレビュー、読んでいた段落への復帰ができます。Ctrl/Cmd+Shift+F は引き続き VS Code のワークスペース検索に使えます。
- **オフラインで読めて、設定もローカルに保存。** 読書位置、しおり、文字組みの設定は拡張機能ホストに保存されます。Spine はテレメトリを収集しません。

## インストール

Node.js 拡張機能ホストで動作する **VS Code 1.106 以降**を使用してください。

1. [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest) から `spine-epub-reader-*.vsix` をダウンロードします。
2. コマンド パレットで **Extensions: Install from VSIX…**（VSIX からインストール）を実行して、ファイルを選択します。
3. エクスプローラーから `.epub` を開くか、**Spine EPUB Reader: EPUB を開く…**（Open EPUB…）を実行します。

インストール後、**Spine EPUB Reader: 使い方ガイドを開く**（Open Guide）を実行すると、VS Code の表示言語に合わせてこのガイドが開きます。English、简体中文、日本語、한국어、Français、Deutsch に対応しています。

別の拡張機能が EPUB の既定になっている場合は、エクスプローラーで **Spine EPUB Reader で開く**（Open with Spine EPUB Reader）を選ぶか、開いているタブで **Reopen Editor With… → Spine EPUB Reader** を選びます。Spine を既定にするには、VS Code の設定に以下を追加してください。

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## 本文の対応言語

- **中国語、日本語、韓国語。** 簡体字・繁体字の中国語、韓国語と、ルビ付きの横書き・縦書きの日本語を読めます。中国語や日本語の本文にラテン文字や数字が混在する場合は、その境目に見た目上の小さな間隔を設けます。
- **ラテン文字、キリル文字、ギリシャ文字。** 英語、フランス語、ドイツ語、スペイン語、ポルトガル語、ベトナム語、トルコ語、ウェールズ語、マオリ語、スワヒリ語、ロシア語、ウクライナ語、ギリシャ語でテスト済みです。
- **右から左に書く文字とその他の文字体系。** アラビア語、ヘブライ語、ペルシャ語、ウルドゥー語のほか、ベンガル語、ヒンディー語、ネパール語、タミル語、タイ語、ラオ語、クメール語、ビルマ語、アムハラ語、ジョージア語、アルメニア語、チェロキー語、イヌクティトゥット語で使われる文字体系もテスト済みです。

検索とコピーでは原文の文字が保たれます。Spine は EPUB に埋め込まれたフォントか、システムにあるフォントを使います。リーダーの操作画面は英語と簡体字中国語に対応しています。 [対応言語とフォントのテスト](docs/testing.md#多语言正文)

## ベンチマーク

1 台の Linux x64 ホストで VS Code 1.106.3 を使い、**挿絵入りの 72 章からなる 74.3 MiB の EPUB** を測定しました。

| リーダー | クイック オープンから最初の挿絵のデコード完了まで |
| --- | ---: |
| **Spine 0.5.2** | **329 ms** |
| Zovo EPUB Viewer | 559 ms |
| Office Viewer | 2,619 ms |

Spine で章を 10 回切り替えたとき、画像のデコード完了までの時間は **中央値 100 ms、95 パーセンタイル 133 ms** でした。デスクトップ上のこの単回測定では、同じホストで VS Code のプロファイルを分けました。 [テスト構成と結果](docs/testing.md#052-性能对照)

DAISY の小容量のテスト書籍 3 冊では、Zovo が最速でした。各書籍を 5 回ずつ開いたときの表紙表示時間の中央値は、Zovo が **281–311 ms**、Spine が **298–323 ms**、Office Viewer が **624–707 ms** の範囲でした。 [公開テスト書籍と測定結果](docs/testing.md#daisy-公开样书对照)

同じ挿絵入り EPUB を別の Node.js ベンチマークで 12 回測定したところ、最初の検索結果のバッチが届くまでの中央値は **0.2 ms**、全体の検索が完了するまでの中央値は **11.8 ms** でした。これは EPUB エンジンの処理時間です。 [ベンチマーク用スクリプト](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

## 読み方

- **目次や参照から移動する。** 目次が閉じた状態から始まる場合、章一覧と印刷ページ番号のメニューは目次を初めて開いたときに作成されます。長い目次を絞り込んでも、親見出しが残ります。同じ印刷ページ番号が繰り返される場合は、それぞれに区別できるラベルが付きます。折りたたまれた例の中への参照をたどると、その例が開き、参照先が表示されます。
- **分割エディターで本文を広く表示する。** 分割したエディターの幅が狭いときは、サイドバーの閉じるボタンを押すか、ページ内をクリックしてサイドバーを閉じます。
- **脚注を確認して読書に戻る。** 印の付いた脚注を開き、脚注内の別の注もその場でたどれます。書籍ごとにしおりを最大 100 件保存し、章ごとにまとめた Markdown としてコピーできます。セッションをまたいで最後に読んだ段落から再開できます。
- **サイズを変えても読書位置を保つ。** エディターを縦に広げると、今の段落を画面上端に置く前に章末に達することがあります。Spine は次にサイズを変えたりタブを再読み込みしたりするときのために、その段落を記憶します。
- **検索に戻る。** VS Code が開いている EPUB タブを再読み込みしても、検索欄には検索語句が残ります。実行済みの検索は検索パネルが表示されると再開します。
- **分割エディターで挿絵を詳しく見る。** 埋め込みラスター画像の横にある **Enlarge**（拡大）を選ぶと、キャプションを確認してズームできます。透明な図では **Background**（背景）で明るい背景と暗い背景を切り替えられます。Tab で画像ビューにフォーカスし、矢印キーで表示範囲を移動できます。Esc でページに戻ります。
- **本文の書体を選ぶ。** 本の文字組みを維持するか、**Appearance → Text font**（表示設定 → 本文フォント）でセリフ体、サンセリフ体、またはインストール済みのフォントを選べます。テーマ、文字サイズ、行間は個別に調整できます。
- **読みやすい紙面の色を選ぶ。** Light と Sepia は、本の文字組みを保ちながら、出版社が設定した淡いキャプションにテーマの文字色とリンク色を適用します。
- **Dark でも背景にグラデーションのある文章を読む。** Dark とハイコントラストのテーマは、出版社が背景に指定したグラデーションの上でも本文とリンクを読みやすく表示します。画像だけに使われるグラデーション、埋め込み画像、固定レイアウトのページは元のスタイルを保ちます。

| 操作 | ショートカット |
| --- | --- |
| 書籍内のテキストを検索 | **Ctrl+F** または **Cmd+F**。本文や脚注で選択した文字列が検索欄に入ります。 |
| 検索欄から結果を切り替える | 一致箇所が表示されてから **Enter** または **Shift+Enter** を押します。 |
| 前または次のページへ移動 | ページの上端または下端を越えてスクロールするか、本文にフォーカスして **←** または **→** を押します。 |
| キーボードでスクロールして読む | **Page Down** または **Space** で下に、**Page Up** または **Shift+Space** で上にスクロールします。ページの端でもう一度押すと続きに進みます。 |
| 開いている挿絵、脚注、表示設定パネル、サイドバーを閉じる | **Esc** |

EPUB の読み順に同じ章が複数回現れる場合、読書位置としおりは出現箇所ごとに保存されます。本の中のリンクは、主要な読み順で最初に現れる箇所を開きます。

Spine は最初に書籍のインデックスを読み、章とそのリソースは必要になったときに読み込みます。**DRM フリーの EPUB 2 と 3** に対応し、上限は **160 MiB** です。章はスクロールでき、基本的な単ページの固定レイアウトではズームできます。各章の埋め込みリソースには **20 MiB** の上限があります。上限を超えた画像には代替表示が出ます。ページ分割、見開き表示、音声、動画、メディアオーバーレイは現在の対応範囲外です。

ページの端に近づくと、Spine が隣の章を準備します。1 回のトラックパッド操作で移動した先のページに留まり、端を越えて逆向きにスクロールすると前のページの末尾から再開します。章を読み込めない場合は、閲覧ペインから再試行するか、次のページに進めます。

書籍は読み取り専用で開きます。読書位置、しおり、表示設定は VS Code の拡張機能ホストに保存されます。書籍内のスクリプトとリモートの埋め込みコンテンツはブロックされます。外部の HTTP または HTTPS リンクを選ぶとブラウザーで開きます。この拡張機能はテレメトリを収集しません。

## 他の VS Code リーダーとの比較

**[Office Viewer 4.2.3](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office)** は多くの文書形式を開け、EPUB の読書位置を記憶します。Spine は章を必要に応じて読み込み、上記のテストでは挿絵入り EPUB の最初の画像をより早く表示しました。

**[Zovo EPUB Viewer](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader)** はページ分割、スクロール、2 段組みのレイアウト、脚注のプレビュー、キーボードでの検索結果の移動に対応しています。Spine は出版社の CSS、埋め込みフォント、インライン SVG を維持し、単ページの固定レイアウトをエディターに収まるように表示します。

**[VSRead](https://marketplace.visualstudio.com/items?itemName=vsread.vsread)** には本棚、ページ分割、読書履歴があります。Spine では原文を選択でき、幅の広いコードや表はページ内でスクロールでき、最後に読んだ段落から再開できます。

**[renkun EPUB Reader](https://marketplace.visualstudio.com/items?itemName=renkun.reader)** ではキーボードで素早くアクセスでき、本棚とリーダー内のフォント設定も使えます。Spine は EPUB を VS Code のエディタータブで開き、ワークスペース検索をそのまま利用でき、エディターのハイコントラストテーマに対応します。

**[Book Reader](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader)** はハイライト、メモ、画像ツール、読み上げに対応しています。Spine では、順次結果が出る書籍内検索や印刷ページ番号へのリンクを使って技術資料を調べられます。

**[PDF & EPUB Book Reader](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader)** にはワークスペースの書籍ライブラリがあり、注釈としおりを Markdown にエクスポートできます。Spine は書籍内検索の進行に合わせて一致箇所を表示し、しおりを章ごとにまとめて Markdown としてコピーできます。

### デスクトップリーダーとの比較

**[calibre](https://manual.calibre-ebook.com/viewer.html)** は書籍ライブラリの管理、ページ分割と連続表示、ハイライト、読み上げに対応しています。Spine では、普段のエディターのショートカットを使いながらコードの隣で技術書の EPUB を読めます。

**[Thorium Reader](https://www.edrlab.org/software/thorium-reader/)** はアクセシビリティに配慮した EPUB 閲覧、メディアオーバーレイ、注釈、ライブラリのカタログに対応しています。Spine はローカルの EPUB をエディタータブで開いたままにでき、コードやターミナルに切り替えても読んでいた段落を覚えています。

**[Foliate](https://github.com/johnfactotum/foliate/releases)** は細かな文字組み、ジェスチャーによるページめくり、注釈、読み上げに対応しています。Spine は幅の広い表やコードをエディター内に収め、脚注をその場でプレビューし、しおりを章ごとにまとめてコピーできます。

[比較資料、問題報告、実装メモ](docs/research.md)

W3C の EPUB テストから選んだ 4 件では、Spine と Office Viewer は MathML、埋め込み SVG、WOFF2 フォント、データ URL の画像を表示できました。Zovo は MathML とデータ URL の画像を表示できました。 [テストケースと確認結果](docs/testing.md#w3c-epub-公开用例)

## フィードバックと開発への参加

VS Code で EPUB を読むための一番使いやすいリーダーを目指して、Spine を一緒に育てましょう。気に入った点、扱いにくい箇所、機能の提案をお寄せください。プルリクエストも歓迎します。スクリーンショット、再現手順、共有可能な小さな EPUB があれば、いただいた報告をテストに反映しやすくなります。 [フィードバックを送る](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [開発に参加する](#開発)

## 開発

拡張機能のビルドやパッケージ化には、Node.js **22.2 以降**をインストールしてください。

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

`npm run package` を実行すると、`release/` 以下に VSIX が作成されます。

パーサーと拡張機能ホストのテストには `npm test` を実行します。Webview のテストには `npx playwright-core install chromium` を実行してから `npm run test:ui` を実行します。

- [テストとベンチマーク](docs/testing.md)
- [EPUB リーダーの比較](docs/research.md)
- [Marketplace への公開](docs/publishing.md)

`test/fixtures.mjs` で作成できる小さな EPUB は、出版社のスタイルに起因する問題の再現に役立ちます。

[MIT ライセンス](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [サードパーティに関する通知](THIRD_PARTY_NOTICES.md)
