<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  VS Code でコードの隣に EPUB の技術書を開けます。用語が出てきたら、前の章で著者がどう説明していたかを確かめ、選んだ言葉のところから読み進められます。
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="VS Code の Spine で、読んでいる段落の横に journal が出てきた前の章の一節を表示した画面">
  </picture>
</p>

<p align="center"><sub>VS Code の原寸スクリーンショット · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">デモを見る</a></sub></p>

## Spine の特長

第 3 章まで読み進めたところで、第 1 章に出てきた *journal* の意味を忘れてしまいました。

1. `journal` を選択し、**Look back** を押します。今のページを開いたまま、第 1 章の一文を確認できます。
2. 前後も読みたいときは **Open passage** で該当箇所へ。**Back to selection** で戻ると、同じ段落にその単語が 2 回あっても、選択したほうが強調されます。
3. 一文で十分なら **Esc** で閉じて続きをどうぞ。サイドバーの検索結果やブックマークはそのままです。

- **本を開いたら、すぐ本文へ。** 目次は必要なときだけ開けます。スクロールに合わせて前後の章を先読みします。拡張機能のサイズは約 253 KiB です。
- **分割表示でも読みやすく。** Reading では欧文にセリフ体、日本語・中国語・韓国語には各言語に適した字形を使い、行間も調整します。スライダーのアイコンから今のページで見え方を試せます。長いコードや幅の広い表は個別に横スクロールできます。
- **例をそのままエディターへ。** コードはブロックごとコピーできます。選択した文章は抜粋として保存するか、書名と章を添えて Markdown でコピーできます。
- **本の中だけで調べられます。** 閲覧と検索は VS Code の拡張機能ホストで処理します。読書の利用状況は収集せず、選択した言葉を外部サービスに送ることもありません。
- **実際の検証範囲。** 手元の 18 冊、全 1,134 章を開き、別のスキャン本は 541 ページすべてをデコードしました。同時に読み込み先を設定したページ画像は最大 5 枚です。VS Code の 8 種類のテーマで文字のコントラストと改行位置も確認しました。同じ中国語の段落で改行位置は変わらず、文字と背景のコントラスト比は 4.75∶1 から 21∶1 でした。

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

## 読み方

### 気になる言葉を前の章や本全体から探す

リフロー形式の本文で、ひとつの段落から短い語句を選びます。**Look back** で今の段落より前にある用例を近い順に 3 件まで表示します。先の内容は **Later** を選ぶまで表示しません。引用は本の原文なので、定義のほかに用例が出てくることもあります。

離れた箇所も探すには **Ctrl/Cmd+F** で本全体を検索します。結果は章ごとに順次表示されます。**Ctrl/Cmd+Shift+F** では引き続きワークスペースを検索できます。

- **検索前の箇所に戻る。** 同じ検索結果を何件たどっても、画面下部の曲がった矢印を 1 回クリックすれば、元の段落に戻れます。
- **前の検索を再開する。** VS Code が EPUB タブを読み込み直しても、検索欄には検索語句が残ります。すでに実行した検索は、検索パネルを表示すると再開します。
- **その場で脚注を確認し、読書に戻る。** 目印の付いた脚注を開いて、そこから参照されている別の脚注も読めます。しおりは書籍ごとに最大 100 件保存でき、章ごとにまとめて Markdown 形式でコピーできます。本を開き直しても、最後に読んだ段落から再開できます。

### 今のページで読み心地を調整する

- **書体と文字サイズ。** 初回は Reading が選ばれ、更新時には保存済みの設定を引き継ぎます。スライダーのアイコンを押すと Reading と Book default を切り替えたり、セリフ体、サンセリフ体、インストール済みのフォントを選んだりできます。テーマと文字サイズ（75～200%）も変更できます。
- **行間と行の長さ。** Spacing & layout で行間を自動または手動に設定できます。横書きの行の長さは 3 段階です。固定レイアウトとスキャンページでは倍率とテーマを選べます。
- **見開きで読む。** 初期設定はスクロールです。横書きの本で Spacing & layout から Pages を選ぶと、ホイール、左右のボタン、Page Up / Page Down でページをめくれます。広い画面では見開きになり、エディターの分割や文字の拡大で幅が足りなくなると 1 ページ表示に切り替わります。複雑なレイアウトではスクロール表示に戻ることがあります。
- **本文に集中する。** 四隅のアイコンでナビゲーションを隠しても、表示設定や元の箇所に戻る操作は使えます。設定を開いている場合、Esc で閉じ、もう一度押すと集中モードを終了します。
- **サイズを変更しても読書位置を保つ。** エディターを縦に広げると、読んでいた段落が上端に達する前に章の末尾が表示されることがあります。Spine はその段落を覚えており、次にサイズを変えたりタブを再読み込みしたりしたときも、その位置から読めます。
- **読みやすい紙面の色を選ぶ。** Light と Sepia では、書籍の文字組みを保ちながら、出版社が淡い色に設定したキャプションにテーマに合わせた文字色とリンク色を適用します。
- **背景に色が付いた箇所も Dark で読みやすく。** Dark やハイコントラストのテーマでは、出版社が指定したグラデーションを背景にした箇所でも文章とリンクを読みやすく表示します。画像のみに適用されるグラデーション、埋め込み画像、固定レイアウトのページは元のスタイルを保ちます。

### コードのコピー、抜粋、参照

- **サンプルを丸ごとコピー。** リフロー形式の本文で `pre` ブロックにポインターを合わせ、コピーアイコンをクリックします。ブロックにフォーカスを移し、文字を選択せずに Ctrl/Cmd+C を押しても、画面に収まらない部分までコピーできます。
- **出典付きで本文を抜き出す。** リフロー形式の本文で最大 2,000 文字を選びます。**Save excerpt** で保存すると、1 冊につき 100 件までのしおりを 1 件使います。**Copy Markdown** なら保存せずにコピーできます。整形済みブロック内で選択した部分はコードフェンスで囲まれます。しおりから抜粋を開くと該当箇所が強調表示されます。原文との一致を確認できない場合は、保存した位置に戻ります。
- **メモを整理する。** ブックマークの Open in editor を選ぶと、章ごとにまとめたブックマークと抜粋が新しい Markdown タブで開きます。保存するタイミングと保存先は自分で選べます。
- **指定した箇所に移動して戻る。** 画面下の進捗表示をクリックし、章番号と章内の位置をパーセントで指定します。スキャン画像の章では、章内の画像番号を入力します。曲がった矢印で元の位置に戻れます。スキャン画像をクリックすると拡大できます。
- **目次や参照先から読みたい箇所に移動する。** 最初に目次が閉じている場合は、目次を初めて開いたときに章一覧と印刷ページ番号のメニューが作られます。長い目次を絞り込んでも上位の見出しは残ります。同じ印刷ページ番号が繰り返されても、別々のラベルで見分けられます。折りたたまれた例への参照をたどると、その例が展開されて参照先に移動します。
- **版を確認する。** 目次の Book details を開くと、言語と章数のほか、書籍に記録されている出版社、発行日、EPUB のバージョン、識別子を確認できます。
- **分割表示で本文を広く表示する。** 分割したエディターの幅が狭いときは、閉じるボタンを押すか、本文側をクリックするとサイドバーが閉じます。
- **分割表示で挿絵を詳しく見る。** 埋め込みラスター画像の横にある **Enlarge**（拡大）を選ぶと、キャプションを確認しながら拡大できます。透明な図は **Background**（背景）で明るい背景と暗い背景を切り替えられます。Tab キーで画像ビューにフォーカスを移し、矢印キーで表示範囲を動かします。Esc キーを押すと本文に戻ります。

| 操作 | ショートカット |
| --- | --- |
| 書籍内のテキストを検索 | **Ctrl+F** または **Cmd+F**。本文や脚注で選択した文字列が検索欄に入ります。 |
| 検索結果を前後に移動 | 一致箇所が表示されたら、検索欄で **Enter** または **Shift+Enter** を押します。 |
| 本文や脚注から VS Code のクイックオープンまたはコマンドパレットを開く | **Ctrl/Cmd+P** または **Ctrl/Cmd+Shift+P** |
| 前後のページに移動 | ページの上端か下端を越えてスクロールするか、本文にフォーカスがある状態で **←** または **→** を押します。 |
| キーボードでスクロール | **Page Down** または **Space** で下へ、**Page Up** または **Shift+Space** で上へスクロールします。ページの端でもう一度押すと、前後のページに移動します。 |
| 表示中の挿絵、脚注、表示設定パネル、サイドバーを閉じる | **Esc** |

EPUB の読み順で同じ章が複数回指定されている場合、読書位置としおりは章が現れる位置ごとに保存されます。書籍内のリンクは、本文の読み順で最初に現れる箇所を開きます。

Spine は最初に書籍のインデックスを読み、章とリソースは必要になったときに読み込みます。ディスク上の **DRM フリーの EPUB 2、EPUB 3** は **1,024 MiB（1 GiB）** まで開けます。拡張機能ホストにファイル全体を読み込む仮想ファイルシステムでは、上限は **160 MiB** です。章はスクロールして読めます。基本的な単ページの固定レイアウトは拡大できます。通常の章で読み込む埋め込みリソースの上限は **20 MiB** です。上限を超えたローカルのラスター画像は **View illustration** で個別に開けます。画像だけの単純な構成の章で、幅と高さが明示された縦長または正方形に近い大きな画像が 3 枚以上あれば、スクロールに合わせて読み込めます。画像番号は章内での順番で、印刷ページ番号と異なる場合があります。画像 1 枚の上限は **12 MiB** です。OCR には対応していません。見開き表示はリフロー形式の本文で使えます。出版社が指定した固定レイアウトの見開き、音声、動画、メディアオーバーレイには対応していません。

**章をまたいでスクロール。** 横書きのリフロー型 EPUB では、章末の段落と次の章の見出しを同じ画面で読めます。前の段落を読み返すには、少し上にスクロールするだけです。Spine は前後の章をあらかじめレイアウトし、閲覧ペインに保持する章を最大 3 章に抑えます。章のデータが大きい場合や回線が遅い場合は、少し時間がかかることがあります。ページ表示、縦書き、スキャン画像、固定レイアウト、独自のスクロール領域を持つ章では、従来の操作方法を使えます。章を読み込めない場合は、再試行するか次の章に進めます。

**オフラインで読み上げる。** ヘッドホンのボタンを押すと、現在の段落から読み上げます。先に範囲を選択すれば、その部分だけを聴けます。中国語（普通話）と英語の声を選べるほか、一時停止や速度の調整もできます。読み上げ中の段落は強調表示され、章を読み進めるときはコードブロックを飛ばします。選択範囲または章の末尾で停止します。初回は、音声用の圧縮ファイルが 2 つ入ったフォルダーを指定するか、約 360 MiB のダウンロードを許可してください（GitHub の Kokoro モデルと npm の sherpa-onnx ランタイム）。Remote SSH では接続先で音声を合成し、手元の VS Code で再生します。本文が音声サービスに送られることはありません。人名や専門用語の読み方を誤ることがあります。

書籍は読み取り専用で開きます。読書位置、しおり、表示設定は VS Code の拡張機能ホストに保存されます。書籍内のスクリプトや外部から読み込む埋め込みコンテンツはブロックします。外部の HTTP・HTTPS リンクを選ぶとブラウザーで開きます。Spine はテレメトリを収集しません。

## 本文の対応言語

- **中国語、日本語、韓国語。** 中国語（簡体字・繁体字）、韓国語、日本語の本文を読めます。日本語は横書き・縦書きともにルビを表示できます。中国語や日本語の本文にラテン文字や数字が混ざる場合は、その境目にわずかな間隔を設けます。
- **ラテン文字、キリル文字、ギリシャ文字。** 英語、フランス語、ドイツ語、スペイン語、ポルトガル語、ベトナム語、トルコ語、ウェールズ語、マオリ語、スワヒリ語、ロシア語、ウクライナ語、ギリシャ語でテスト済みです。
- **右から左に書く文字とその他の文字体系。** アラビア語、ヘブライ語、ペルシャ語、ウルドゥー語のほか、ベンガル語、ヒンディー語、ネパール語、タミル語、タイ語、ラオ語、クメール語、ビルマ語、アムハラ語、ジョージア語、アルメニア語、チェロキー語、イヌクティトゥット語で使われる文字でも動作を確認しました。

検索やコピーでも、原文の文字が保たれます。Spine は EPUB の埋め込みフォントや、システムにインストールされているフォントを使います。リーダーの操作画面は英語と簡体字中国語に対応しています。 [対応言語とフォントのテスト](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#多语言正文)

## ベンチマーク

Linux x64 マシン 1 台と VS Code 1.106.3 を使用し、**挿絵入りの全 72 章からなる 74.3 MiB の EPUB** で測定しました。

| リーダー | クイック オープンから最初の挿絵のデコード完了まで |
| --- | ---: |
| **Spine 0.7.1** | **400 ms** |
| Zovo EPUB Viewer | 666 ms |
| Office Viewer | 2,841 ms |

Spine で章を 10 回切り替え、切り替え操作から画像のデコード完了までを測ると、**中央値は 142 ms、95 パーセンタイル（P95）は 165 ms** でした。最初の挿絵のテストは、同じマシン上でリーダーごとに VS Code のプロファイルを分けて 1 回ずつ実施しました。 [テスト構成と結果](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

容量の小さい DAISY のテスト書籍 3 冊では、表紙のデコードが最も速かったのは、いずれも Zovo でした。各リーダーで各書籍を 5 回ずつ開きました。書籍ごとの中央値は、Zovo が **278–299 ms**、Spine が **332–386 ms**、Office Viewer が **668–679 ms** の範囲でした。 [公開テスト書籍と測定結果](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

別のベンチマークでは、Node.js を使って同じ挿絵入り EPUB で 12 回測定しました。最初の検索結果がまとまって届くまでの時間は **中央値 0.2 ms**、書籍全体の検索が終わるまでの時間は **中央値 16.4 ms** でした。測定対象は EPUB エンジンです。 [ベンチマーク用スクリプト](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

第 72 章から Look back を 12 回実行し、毎回段落のキャッシュを空にしました。最初の 1 件が見つかるまでの中央値は 0.5 ms、3 件がそろうまでの中央値は 0.9 ms でした。エンジンの処理時間のみを測定し、VS Code との通信や画面描画の時間は含めていません。

## 他の VS Code リーダーとの比較

[**Office Viewer 4.2.3**](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) は多くの文書形式を開け、EPUB の読書位置も記憶します。Spine は章を必要に応じて読み込み、上記の挿絵入り EPUB のテストでは最初の画像のデコードがより早く終わりました。

[**Zovo EPUB Viewer**](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) は章を画像付きの Markdown として書き出せます。どちらのリーダーもスクロール、見開き表示、脚注のプレビュー、キーボードによる検索結果の移動に対応しています。Spine では今のページを離れずに前の用例を確認でき、埋め込みフォントとインライン SVG も表示できます。

[**VSRead**](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) には本棚、ページ分割、読書履歴があります。Spine では原文を選択でき、幅の広いコードや表をページ内で横にスクロールできます。最後に読んだ段落からの再開にも対応しています。

[**renkun EPUB Reader**](https://marketplace.visualstudio.com/items?itemName=renkun.reader) はキーボードですばやく開け、本棚やリーダー専用のフォント設定を利用できます。Spine は VS Code のエディタータブで EPUB を開きます。ワークスペース検索を引き続き使え、エディターのハイコントラストテーマにも対応しています。

[**Book Reader**](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) はハイライト、メモ、画像ツール、読み上げに対応しています。Spine なら、順次結果が表示される書籍内検索や印刷ページ番号へのリンクを使って、技術書の参照先を調べられます。

[**PDF & EPUB Book Reader**](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) にはワークスペースの書籍ライブラリがあり、注釈としおりを Markdown に書き出せます。Spine は書籍内の一致箇所を検索中から表示し、しおりは章ごとにまとめて Markdown 形式でコピーできます。

### デスクトップリーダーとの比較

[**calibre**](https://manual.calibre-ebook.com/viewer.html) は書籍ライブラリの管理、ページ表示や連続スクロール、ハイライト、読み上げに対応しています。Spine では、いつものエディターのショートカットを使いながら、コードと技術書の EPUB を並べて読めます。

[**Thorium Reader**](https://www.edrlab.org/software/thorium-reader/) は EPUB のアクセシビリティ機能、メディアオーバーレイ、注釈、ライブラリのカタログに対応しています。Spine はローカルの EPUB をエディタータブで開いたままにでき、コードやターミナルに切り替えても読んでいた段落を覚えています。

[**Foliate**](https://github.com/johnfactotum/foliate/releases) は細やかな文字組みに加え、ジェスチャーでのページめくり、注釈、読み上げに対応しています。Spine は幅の広い表やコードをエディター内に収め、脚注をその場で確認でき、しおりを章ごとにまとめてコピーできます。

[比較に使った資料、問題報告、実装メモ](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)

W3C の EPUB テストから選んだ 4 件では、Spine と Office Viewer で MathML、埋め込み SVG、WOFF2 フォント、データ URL の画像を表示できました。Zovo では MathML とデータ URL の画像を表示できました。 [テストケースと確認結果](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#w3c-epub-公开用例)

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

- [テストとベンチマーク](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)
- [EPUB リーダーの比較](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)
- [Marketplace への公開](https://github.com/Huey97/spine-epub-reader/blob/main/docs/publishing.md)

`test/fixtures.mjs` で小さな EPUB を作ると、出版社が指定したスタイルに起因する問題を再現しやすくなります。

[MIT ライセンス](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [サードパーティーに関する通知](THIRD_PARTY_NOTICES.md)
