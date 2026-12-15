<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  VS Code でコードの隣に EPUB の技術書を開けます。検索したサンプルを丸ごとコピーしたり、出典付きで本文を抜き出したりした後は、ワンクリックで元の箇所に戻れます。
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader">VS Code にインストール</a> · <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">VSIX をダウンロード</a> · <a href="#spine-の特長">Spine の特長</a> · <a href="#読み方">読み方</a> ·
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="VS Code の Spine で表示した『Database Field Notes』の章一覧と SQL のサンプル">
  </picture>
</p>

<p align="center"><sub>VS Code の原寸スクリーンショット · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">デモを見る</a></sub></p>

## Spine の特長

- **本からエディターへ。** 整形済みのサンプルをワンクリックで丸ごとコピーできます。選択した本文はしおりに保存するか、書名と章名を添えて Markdown 形式でコピーできます。
- **ダウンロードは約 240 KiB。スクロールに合わせて前後の章を先読み。** ページの端に近づくと前後の章を先読みし、リーダー内に少量のデータを保持します。
- **スキャンした本も、スクロールに合わせて読み込めます。** 1 章に 541 ページを収めたテスト書籍では、本文に同時に読み込む画像を最大 5 枚に抑えながら、全ページをデコードできました。
- **技術書に合わせた表示。** 原文を選択してコピーできます。中国語や日本語の本文とラテン文字・数字の境目には、わずかな間隔を設けます。横幅の広いコードや表は、ページ内で横にスクロールできます。埋め込みフォントや日本語の縦書きに対応し、ルビも検索できます。MathML 3 の数式では、括弧や区切り記号もそのまま表示します。
- **章をまたいで検索。** Ctrl/Cmd+F で書籍全体を検索すると、検索が終わった章から順に結果が表示されます。結果を開くと、本文の該当箇所が強調表示されます。印刷ページ番号からの移動や脚注のプレビューができ、読んでいた段落にも戻れます。Ctrl/Cmd+Shift+F は、引き続き VS Code のワークスペース検索に使えます。
- **オフラインで読書。読書位置や設定はローカルに保存。** 読書位置、しおり、文字組みの設定は拡張機能ホストに保存されます。Spine はテレメトリを収集しません。

## インストール

Node.js 拡張機能ホストを備えた **VS Code 1.106 以降**が必要です。[Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader) からインストールできます。VSIX を手動でインストールする場合は、以下の手順に従ってください。

1. [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest) から `spine-epub-reader-*.vsix` をダウンロードします。
2. コマンド パレットから **拡張機能: VSIX からのインストール...**（Extensions: Install from VSIX…）を実行し、ダウンロードしたファイルを選択します。
3. エクスプローラーから `.epub` を開くか、**Spine EPUB Reader: EPUB を開く…**（Open EPUB…）を実行します。

インストール後に **Spine EPUB Reader: 使い方ガイドを開く**（Open Guide）を実行すると、VS Code の表示言語でこのガイドが開きます。英語、簡体字中国語、日本語、韓国語、フランス語、ドイツ語に対応しています。

別の拡張機能が EPUB の既定のエディターになっている場合は、エクスプローラーで **Spine EPUB Reader で開く**（Open with Spine EPUB Reader）を選びます。開いているタブでは **エディターを再度開くアプリケーションの選択...**（Reopen Editor With…）から **Spine EPUB Reader** を選べます。Spine を既定にするには、VS Code の設定に以下を追加してください。

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## 本文の対応言語

- **中国語、日本語、韓国語。** 中国語（簡体字・繁体字）、韓国語、日本語の本文を読めます。日本語は横書き・縦書きともにルビを表示できます。中国語や日本語の本文にラテン文字や数字が混ざる場合は、その境目にわずかな間隔を設けます。
- **ラテン文字、キリル文字、ギリシャ文字。** 英語、フランス語、ドイツ語、スペイン語、ポルトガル語、ベトナム語、トルコ語、ウェールズ語、マオリ語、スワヒリ語、ロシア語、ウクライナ語、ギリシャ語でテスト済みです。
- **右から左に書く文字とその他の文字体系。** アラビア語、ヘブライ語、ペルシャ語、ウルドゥー語のほか、ベンガル語、ヒンディー語、ネパール語、タミル語、タイ語、ラオ語、クメール語、ビルマ語、アムハラ語、ジョージア語、アルメニア語、チェロキー語、イヌクティトゥット語で使われる文字でも動作を確認しました。

検索やコピーでも、原文の文字が保たれます。Spine は EPUB の埋め込みフォントや、システムにインストールされているフォントを使います。リーダーの操作画面は英語と簡体字中国語に対応しています。 [対応言語とフォントのテスト](docs/testing.md#多语言正文)

## ベンチマーク

Linux x64 マシン 1 台と VS Code 1.106.3 を使用し、**挿絵入りの全 72 章からなる 74.3 MiB の EPUB** で測定しました。

| リーダー | クイック オープンから最初の挿絵のデコード完了まで |
| --- | ---: |
| **Spine 0.6.0** | **363 ms** |
| Zovo EPUB Viewer | 575 ms |
| Office Viewer | 3,022 ms |

Spine で章を 10 回切り替え、切り替え操作から画像のデコード完了までを測ると、**中央値は 116 ms、95 パーセンタイル（P95）は 151 ms** でした。最初の挿絵のテストは、同じマシン上でリーダーごとに VS Code のプロファイルを分けて 1 回ずつ実施しました。 [テスト構成と結果](docs/testing.md#060-性能对照)

容量の小さい DAISY のテスト書籍 3 冊では、表紙のデコードが最も速かったのは、いずれも Zovo でした。各リーダーで各書籍を 5 回ずつ開きました。書籍ごとの中央値は、Zovo が **286–311 ms**、Spine が **307–321 ms**、Office Viewer が **660–699 ms** の範囲でした。 [公開テスト書籍と測定結果](docs/testing.md#daisy-公开样书复测)

別のベンチマークでは、Node.js を使って同じ挿絵入り EPUB で 12 回測定しました。最初の検索結果がまとまって届くまでの時間は **中央値 0.2 ms**、書籍全体の検索が終わるまでの時間は **中央値 13.7 ms** でした。測定対象は EPUB エンジンです。 [ベンチマーク用スクリプト](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

## 読み方

- **サンプルを丸ごとコピー。** リフロー形式の本文で `pre` ブロックにポインターを合わせ、コピーアイコンをクリックします。ブロックにフォーカスを移し、文字を選択せずに Ctrl/Cmd+C を押しても、画面に収まらない部分までコピーできます。
- **出典付きで本文を抜き出す。** リフロー形式の本文で最大 2,000 文字を選びます。**Save excerpt** で保存すると、1 冊につき 100 件までのしおりを 1 件使います。**Copy Markdown** なら保存せずにコピーできます。整形済みブロック内で選択した部分はコードフェンスで囲まれます。しおりから抜粋を開くと該当箇所が強調表示されます。原文との一致を確認できない場合は、保存した位置に戻ります。
- **検索前の箇所に戻る。** 同じ検索結果を何件たどっても、画面下部の曲がった矢印を 1 回クリックすれば、元の段落に戻れます。
- **本文に集中する。** 右上の四隅をかたどったアイコンをクリックすると、ツールバー、サイドバー、フッターが隠れます。Esc キーを押すと、読んでいる箇所を保ったまま元の表示に戻ります。集中モードでも Ctrl/Cmd+F で書籍全体を検索できます。
- **指定した箇所に移動して戻る。** 画面下の進捗表示をクリックし、章番号と章内の位置をパーセントで指定します。スキャン画像の章では、章内の画像番号を入力します。曲がった矢印で元の位置に戻れます。スキャン画像をクリックすると拡大できます。
- **目次や参照先から読みたい箇所に移動する。** 最初に目次が閉じている場合は、目次を初めて開いたときに章一覧と印刷ページ番号のメニューが作られます。長い目次を絞り込んでも上位の見出しは残ります。同じ印刷ページ番号が繰り返されても、別々のラベルで見分けられます。折りたたまれた例への参照をたどると、その例が展開されて参照先に移動します。
- **分割表示で本文を広く表示する。** 分割したエディターの幅が狭いときは、閉じるボタンを押すか、本文側をクリックするとサイドバーが閉じます。
- **その場で脚注を確認し、読書に戻る。** 目印の付いた脚注を開いて、そこから参照されている別の脚注も読めます。しおりは書籍ごとに最大 100 件保存でき、章ごとにまとめて Markdown 形式でコピーできます。本を開き直しても、最後に読んだ段落から再開できます。
- **サイズを変更しても読書位置を保つ。** エディターを縦に広げると、読んでいた段落が上端に達する前に章の末尾が表示されることがあります。Spine はその段落を覚えており、次にサイズを変えたりタブを再読み込みしたりしたときも、その位置から読めます。
- **前の検索を再開する。** VS Code が EPUB タブを読み込み直しても、検索欄には検索語句が残ります。すでに実行した検索は、検索パネルを表示すると再開します。
- **分割表示で挿絵を詳しく見る。** 埋め込みラスター画像の横にある **Enlarge**（拡大）を選ぶと、キャプションを確認しながら拡大できます。透明な図は **Background**（背景）で明るい背景と暗い背景を切り替えられます。Tab キーで画像ビューにフォーカスを移し、矢印キーで表示範囲を動かします。Esc キーを押すと本文に戻ります。
- **本文の書体を選ぶ。** 本の文字組みをそのまま使うことも、**Appearance → Text font**（表示設定 → 本文フォント）からセリフ体、サンセリフ体、インストール済みのフォントを選ぶこともできます。テーマ、文字サイズ、行間はそれぞれ調整できます。
- **読みやすい紙面の色を選ぶ。** Light と Sepia では、書籍の文字組みを保ちながら、出版社が淡い色に設定したキャプションにテーマに合わせた文字色とリンク色を適用します。
- **背景に色が付いた箇所も Dark で読みやすく。** Dark やハイコントラストのテーマでは、出版社が指定したグラデーションを背景にした箇所でも文章とリンクを読みやすく表示します。画像のみに適用されるグラデーション、埋め込み画像、固定レイアウトのページは元のスタイルを保ちます。

| 操作 | ショートカット |
| --- | --- |
| 書籍内のテキストを検索 | **Ctrl+F** または **Cmd+F**。本文や脚注で選択した文字列が検索欄に入ります。 |
| 検索結果を前後に移動 | 一致箇所が表示されたら、検索欄で **Enter** または **Shift+Enter** を押します。 |
| 本文や脚注から VS Code のクイックオープンまたはコマンドパレットを開く | **Ctrl/Cmd+P** または **Ctrl/Cmd+Shift+P** |
| 前後のページに移動 | ページの上端か下端を越えてスクロールするか、本文にフォーカスがある状態で **←** または **→** を押します。 |
| キーボードでスクロール | **Page Down** または **Space** で下へ、**Page Up** または **Shift+Space** で上へスクロールします。ページの端でもう一度押すと、前後のページに移動します。 |
| 表示中の挿絵、脚注、表示設定パネル、サイドバーを閉じる | **Esc** |

EPUB の読み順で同じ章が複数回指定されている場合、読書位置としおりは章が現れる位置ごとに保存されます。書籍内のリンクは、本文の読み順で最初に現れる箇所を開きます。

Spine は最初に書籍のインデックスを読み、章とリソースは必要になったときに読み込みます。ディスク上の **DRM フリーの EPUB 2、EPUB 3** は **1,024 MiB（1 GiB）** まで開けます。拡張機能ホストにファイル全体を読み込む仮想ファイルシステムでは、上限は **160 MiB** です。章はスクロールして読めます。基本的な単ページの固定レイアウトは拡大できます。通常の章で読み込む埋め込みリソースの上限は **20 MiB** です。上限を超えたローカルのラスター画像は **View illustration** で個別に開けます。画像だけの単純な構成の章で、幅と高さが明示された縦長または正方形に近い大きな画像が 3 枚以上あれば、スクロールに合わせて読み込めます。画像番号は章内での順番で、印刷ページ番号と異なる場合があります。画像 1 枚の上限は **12 MiB** です。OCR には対応していません。ページ分割、見開き表示、音声、動画、メディアオーバーレイは現在の対応範囲外です。

ページの端に近づくと、Spine が隣の章を先読みします。トラックパッドで同じ方向に続けてスクロールしても、1 回の操作で章をまたぐのは一度までです。逆向きにスクロールしてページの端を越えると、前のページの末尾に戻ります。章を読み込めないときは、閲覧ペインから再試行するか、次のページに進めます。

書籍は読み取り専用で開きます。読書位置、しおり、表示設定は VS Code の拡張機能ホストに保存されます。書籍内のスクリプトや外部から読み込む埋め込みコンテンツはブロックします。外部の HTTP・HTTPS リンクを選ぶとブラウザーで開きます。Spine はテレメトリを収集しません。

## 他の VS Code リーダーとの比較

[**Office Viewer 4.2.3**](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) は多くの文書形式を開け、EPUB の読書位置も記憶します。Spine は章を必要に応じて読み込み、上記の挿絵入り EPUB のテストでは最初の画像のデコードがより早く終わりました。

[**Zovo EPUB Viewer**](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) はページ表示、スクロール表示、2 段組みのレイアウトに加え、脚注のプレビューやキーボードでの検索結果の移動に対応しています。Spine は出版社が指定した CSS、埋め込みフォント、インライン SVG をそのまま使い、単ページの固定レイアウトをエディター内に収まるように表示します。

[**VSRead**](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) には本棚、ページ分割、読書履歴があります。Spine では原文を選択でき、幅の広いコードや表をページ内で横にスクロールできます。最後に読んだ段落からの再開にも対応しています。

[**renkun EPUB Reader**](https://marketplace.visualstudio.com/items?itemName=renkun.reader) はキーボードですばやく開け、本棚やリーダー専用のフォント設定を利用できます。Spine は VS Code のエディタータブで EPUB を開きます。ワークスペース検索を引き続き使え、エディターのハイコントラストテーマにも対応しています。

[**Book Reader**](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) はハイライト、メモ、画像ツール、読み上げに対応しています。Spine なら、順次結果が表示される書籍内検索や印刷ページ番号へのリンクを使って、技術書の参照先を調べられます。

[**PDF & EPUB Book Reader**](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) にはワークスペースの書籍ライブラリがあり、注釈としおりを Markdown に書き出せます。Spine は書籍内の一致箇所を検索中から表示し、しおりは章ごとにまとめて Markdown 形式でコピーできます。

### デスクトップリーダーとの比較

[**calibre**](https://manual.calibre-ebook.com/viewer.html) は書籍ライブラリの管理、ページ表示や連続スクロール、ハイライト、読み上げに対応しています。Spine では、いつものエディターのショートカットを使いながら、コードと技術書の EPUB を並べて読めます。

[**Thorium Reader**](https://www.edrlab.org/software/thorium-reader/) は EPUB のアクセシビリティ機能、メディアオーバーレイ、注釈、ライブラリのカタログに対応しています。Spine はローカルの EPUB をエディタータブで開いたままにでき、コードやターミナルに切り替えても読んでいた段落を覚えています。

[**Foliate**](https://github.com/johnfactotum/foliate/releases) は細やかな文字組みに加え、ジェスチャーでのページめくり、注釈、読み上げに対応しています。Spine は幅の広い表やコードをエディター内に収め、脚注をその場で確認でき、しおりを章ごとにまとめてコピーできます。

[比較に使った資料、問題報告、実装メモ](docs/research.md)

W3C の EPUB テストから選んだ 4 件では、Spine と Office Viewer で MathML、埋め込み SVG、WOFF2 フォント、データ URL の画像を表示できました。Zovo では MathML とデータ URL の画像を表示できました。 [テストケースと確認結果](docs/testing.md#w3c-epub-公开用例)

## フィードバックと開発への参加

VS Code でいちばん使いやすい EPUB リーダーを目指して、Spine を一緒に育てましょう。気に入ったところ、使いづらかったところ、こんな機能がほしいといった声をお寄せください。プルリクエストも歓迎します。スクリーンショット、再現手順、共有できる小さな EPUB があると、いただいた情報をテストに反映しやすくなります。 [フィードバックを送る](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [開発に参加する](#開発) · [開発ロードマップ](https://github.com/Huey97/spine-epub-reader/blob/main/docs/roadmap.md)

## 開発

拡張機能のビルドとパッケージ化には Node.js **22.2 以降**が必要です。

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

`npm run package` を実行すると、`release/` 以下に VSIX が作成されます。

パーサーと拡張機能ホストをテストするには、`npm test` を実行します。Webview のテストは、`npx playwright-core install chromium` で Chromium をインストールしてから `npm run test:ui` を実行します。

- [テストとベンチマーク](docs/testing.md)
- [EPUB リーダーの比較](docs/research.md)
- [Marketplace への公開](docs/publishing.md)

`test/fixtures.mjs` で小さな EPUB を作ると、出版社が指定したスタイルに起因する問題を再現しやすくなります。

[MIT ライセンス](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [サードパーティーに関する通知](THIRD_PARTY_NOTICES.md)
