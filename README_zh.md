<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  把 EPUB 技术书打开在代码旁。想不起某个词的意思时，看看作者前面是怎么写的，再回到刚才选中的那个词。
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader">在 VS Code 中安装</a> · <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">下载 VSIX</a> · <a href="#为什么选-spine">为什么选 Spine</a> · <a href="#阅读">阅读</a> ·
  <a href="#开发">开发</a>
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README.md" lang="en">English</a> ·
  <strong lang="zh-CN">简体中文</strong> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ja.md" lang="ja">日本語</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_ko.md" lang="ko">한국어</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_fr.md" lang="fr">Français</a> ·
  <a href="https://github.com/Huey97/spine-epub-reader/blob/main/README_de.md" lang="de">Deutsch</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.webp">
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">
    <source media="(prefers-reduced-motion: no-preference)" srcset="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="VS Code 中的 Spine 在当前段落旁展示前文对 journal 的解释">
  </picture>
</p>

<p align="center"><sub>VS Code 原尺寸静态图 · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">浅色 Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">深色 Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">观看演示</a></sub></p>

## 为什么选 Spine

读到第三章，忽然想不起第一章提到的 *journal* 是什么。

1. 选中 `journal`，点「看前文」。第一章的原句就出现在旁边，当前这页留在原处。
2. 想多读几段，点「打开原文」。读完点「回到原句」。即便同一段里有两个相同的词，回来时也会标出你选的那一个。
3. 如果这一句已经解开了疑惑，按 **Esc** 接着读。侧栏里的搜索结果和书签都保留着。

- **打开就能读。** 默认收起目录，滚动时提前准备相邻章节。扩展安装包约 253 KiB。
- **分屏也能读得舒服。** 阅读体为西文搭配衬线字体，为中日韩文字选择相应地区的字形，按语言调整行距。点右上角的调节杆，直接在当前页看效果。长代码和宽表格可以单独横向滚动。
- **把示例带回编辑器。** 整段代码一键复制。选中的原文可以存为摘录，也可以连同书名、章节一起复制为 Markdown。
- **离线查阅。** 阅读和查找都在 VS Code 扩展宿主上完成。Spine 不收集阅读遥测数据，也不会把选中的词发给外部服务查询。
- **我们实际测了什么。** 逐章打开 18 本本地图书的 1,134 个章节，逐页解码一份 541 页的扫描样书，页面中同时挂载的扫描图最多 5 张。另在 8 款 VS Code 主题下检查了文字对比度和换行。同一段中文在八种主题下换行一致，正文与背景的对比度为 4.75∶1 至 21∶1。

## 安装

需要带 Node.js 扩展宿主的 **VS Code 1.106 或更新版本**。可从 [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=spine-local.spine-epub-reader) 直接安装，也可以按下面的步骤手动安装 VSIX。

1. 从 [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest) 下载 `spine-epub-reader-*.vsix`。
2. 打开命令面板，运行 **扩展: 从 VSIX 安装…**（**Extensions: Install from VSIX…**），然后选择下载的文件。
3. 在资源管理器里打开 `.epub`，也可以运行 **Spine EPUB Reader: 打开 EPUB…**。

运行 **Spine EPUB Reader: 打开使用指南**，即可按 VS Code 的显示语言阅读本指南。指南提供英文、简体中文、日文、韩文、法文和德文。

如果 VS Code 默认用其他扩展打开 EPUB，在资源管理器中右键选择 **使用 Spine EPUB Reader 打开**，或在已打开的标签页选择 **重新打开编辑器的方式… → Spine EPUB Reader**。要把 Spine 设为默认 EPUB 阅读器，请将下面的配置加入 VS Code 设置。

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## 阅读

### 回查一个词，或搜遍整本书

在可重排正文的同一段中选中一个词或短语，点「看前文」。卡片从当前段落之前开始查找，最多列出距离最近的 3 处匹配。只有点「后文」才会向后查找。卡片引用的是书中原话，可能是用例，也可能是定义。

要找更远的段落，按 **Ctrl/Cmd+F** 搜索全书。搜到一章就显示一章的结果。**Ctrl/Cmd+Shift+F** 仍然搜索 VS Code 工作区。

- **查完回到原处。** 连续查看同一次搜索的多个结果后，点一次底部的弯箭头，就能回到查阅前的段落。
- **重新加载后接着搜。** VS Code 重载 EPUB 标签页时，搜索框仍会保留之前的搜索词。打开搜索面板即可恢复已经发起的搜索。
- **原位查脚注，随时接着读。** 带标记的脚注及其中的嵌套脚注均可原位预览。每本书最多保存 100 个书签，可以按章节分组复制为 Markdown。重开书籍时会回到上次读到的段落。

### 把当前这页调舒服

- **选字体和字号。** 首次使用默认选「阅读体」，升级时沿用已保存的偏好。点右上角的调节杆，在「阅读体」和「原书字体」间切换，或选衬线、无衬线、本机字体。主题单独选择，字号可以从 75% 调到 200%。
- **调行距和行宽。** 展开「行距与版式」，可以沿用自动行距，也可以自己指定。横排正文提供三档行宽。固定版式和扫描页只显示缩放与主题选项。
- **像翻书一样读。** 默认上下滚动。读横排正文时，在「行距与版式」里选「翻页」，用滚轮、左右按钮或 Page Up / Page Down 翻动。宽屏左右各一页，分屏或放大字号后，空间不足时自动变为单页。遇到容易裁切的复杂版式，会回到滚动阅读。
- **专心读一段。** 点四角图标隐藏导航，仍然可以调排版、返回原句。打开排版面板时，第一次按 Esc 收起面板，再按一次退出专注阅读。
- **调整编辑器大小时记住原段落。** 编辑器变高后，有时会在当前段落滚到阅读区顶部之前就到达章末。Spine 会记住该段落，下次调整大小或重新加载标签页时恢复到这里。
- **浅色和护眼米色主题下也看得清浅色图注。** 主题会为低对比度的图注使用自己的正文和链接颜色，同时保留原书字形和排版。
- **深色主题下也能读有渐变底色的段落。** 深色和高对比度主题会让渐变背景上的正文、链接保持清晰。仅用于插图的渐变、内嵌图片和固定版式页面保留原样式。

### 复制示例、记摘录、查资料

- **完整复制示例。** 在可重排正文中，把鼠标移到 `pre` 文本块上，点击复制图标。也可以让文本块获得焦点，在未选中文字时按 Ctrl/Cmd+C。即使部分内容在屏幕外，也能整段复制。
- **摘录时保留出处。** 在可重排正文中选取最多 2,000 个字符。选择「保存摘录」会占用每本书 100 个书签名额中的一个。选择「复制为 Markdown」则只复制，不保存。在预格式化文本块内选取的内容会用代码围栏包裹。打开摘录时，Spine 会高亮对应的原文。若无法确认匹配，就回到保存的位置。
- **整理笔记。** 在书签面板点「在编辑器中打开」，按章节整理好的书签和摘录会出现在新的 Markdown 标签页里。何时保存、存在哪里，都由你决定。
- **跳到指定位置，再回到原处。** 点击底部阅读进度，输入章节序号和章内百分比。在扫描章节中，直接输入本章扫描页序号即可。点击弯箭头返回，点击扫描页可放大查看。
- **从目录、印刷页码或引用跳转。** 如果目录面板默认收起，Spine 会在首次打开时生成章节列表和书籍页码菜单。筛选长目录时会保留上级标题，相同的印刷页码也有不同的标签。点击指向折叠示例的引用会展开示例，并定位到对应内容。
- **核对版本。** 在目录里展开「书籍信息」，可以查看语言、章节数，以及书中提供的出版社、出版日期、EPUB 版本和标识符。
- **窄分屏也能留出正文空间。** 点击关闭按钮或点回正文，即可收起侧栏。
- **在分屏里放大插图。** 点内嵌位图旁的 **放大** 可以看图注和细节。查看透明插图时，用 **背景** 切换深浅底色。按 Tab 把焦点移到插图区，再用方向键平移，按 Esc 回到正文。

| 操作 | 快捷键 |
| --- | --- |
| 搜索全书 | **Ctrl+F** 或 **Cmd+F**。选中的正文或脚注文字会自动填入搜索框。 |
| 在搜索框里切换结果 | 匹配结果出现后按 **Enter** 或 **Shift+Enter** |
| 从正文或脚注打开 VS Code 的快速打开框或命令面板 | **Ctrl/Cmd+P** 或 **Ctrl/Cmd+Shift+P** |
| 上一页或下一页 | 继续向上或向下滚过页面边缘，也可在正文中按 **左方向键** 或 **右方向键** |
| 键盘滚动阅读 | **Page Down** 或 **空格** 向下滚动，**Page Up** 或 **Shift+空格** 向上滚动。到达页边缘后再按一次即可接续。 |
| 关闭当前插图、脚注、排版面板或侧栏 | **Esc** |

如果书中同一章在阅读顺序里出现多次，Spine 会为每一次出现分别保存进度和书签。书内链接会打开它在正文阅读顺序中第一次出现的位置。

Spine 先读书籍索引，再按需加载章节与资源。支持打开磁盘上不超过 **1,024 MiB（1 GiB）** 的 **无 DRM EPUB 2 和 EPUB 3**。需要把整个文件读入扩展宿主的虚拟文件系统仍使用 **160 MiB** 上限。章节以滚动方式阅读，基础单页固定版式可缩放。普通章节最多内嵌 **20 MiB** 的资源。超出预算的本地位图可以点击 **查看插图** 单独打开。仅含图片的简单章节中，如果至少有 3 张标明宽高的大幅竖版或近方形图片，Spine 可随滚动按需读取。扫描页按章内图片顺序编号，可能与印刷页码不同。单张图片上限为 **12 MiB**，不提供 OCR 文字识别。双页阅读适用于可重排正文。暂不支持出版社指定的固定跨页、音视频和媒体叠加。

**上下滚动，连续阅读。** 横排可重排正文中，上一章的末段和下一章的标题可以同时出现在屏幕上。想回看上一段，往上滚一点就行。Spine 会提前排版相邻章节，阅读区最多同时保留三章。遇到大章节或网络较慢时，可能仍需稍等。翻页模式、竖排正文、扫描页、固定版式和自带滚动区域的章节沿用各自的导航方式。章节加载失败时，可以重试或跳过。

**离线听书。** 点击耳机从当前段落开始朗读，也可以先选中一段文字，只听选中的内容。支持普通话和英语，可切换声音、暂停和调整语速。朗读时会标出当前段落，整章朗读会跳过代码块，读完选区或本章即停止。首次使用时，选择存放两个语音压缩包的文件夹，或确认下载约 360 MiB 的语音包（GitHub 上的 Kokoro 模型和 npm 上的 sherpa-onnx 运行库）。使用 Remote SSH 时，远程主机负责合成，电脑上的 VS Code 负责播放。正文不会发送给语音服务。人名和技术术语偶尔会读错。

EPUB 以只读方式打开。进度、书签和排版设置保存在 VS Code 扩展宿主。Spine 会阻止书内脚本和远程嵌入内容，外部 HTTP 或 HTTPS 链接在点击后由浏览器打开。扩展不收集遥测数据。

## 正文语言

- **中文、日文和韩文。** 支持简体和繁体中文、韩文，以及日文横排和竖排，两种日文排版都支持注音。中日文与拉丁字母或数字混排时，字形之间会留出少许间距。
- **拉丁字母、西里尔字母和希腊字母。** 实测英语、法语、德语、西班牙语、葡萄牙语、越南语、土耳其语、威尔士语、毛利语、斯瓦希里语、俄语、乌克兰语和希腊语。
- **从右向左排版与其他文字。** 实测阿拉伯语、希伯来语、波斯语、乌尔都语，以及孟加拉语、印地语、尼泊尔语、泰米尔语、泰语、老挝语、高棉语、缅甸语、阿姆哈拉语、格鲁吉亚语、亚美尼亚语、切罗基语和因纽特语。

搜索和复制都保留原文字符。Spine 使用 EPUB 内嵌字体或系统字体，阅读器界面提供英文和简体中文。 [语言覆盖与字体测试](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#多语言正文)

## 性能实测

我们在同一台 Linux x64 主机上使用 VS Code 1.106.3，测试了一本 **74.3 MiB、含 72 个图文章节的 EPUB**。

| 阅读器 | 从 Quick Open 打开到首图解码完成 |
| --- | ---: |
| **Spine 0.7.1** | **400 ms** |
| Zovo EPUB Viewer | 666 ms |
| Office Viewer | 2,841 ms |

Spine 连续切换 10 次章节，从切章到插图解码完成，耗时中位数为 **142 ms**，第 95 百分位数（P95）为 **165 ms**。首图测试中，每款阅读器在同一台机器上的独立 VS Code 配置中各测一次。 [测试方法与结果](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

三本体积较小的 DAISY 公开样书中，Zovo 的封面解码都最快。每款阅读器对每本书各打开五次。三本书的耗时中位数范围为 Zovo **278–299 ms**、Spine **332–386 ms**、Office Viewer **668–679 ms**。 [公开样书与测试数据](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#071-性能对照)

我们还用同一本图文 EPUB 单独测了 12 轮 Node.js 引擎性能。首批搜索结果的耗时中位数为 **0.2 ms**，扫完全书的耗时中位数为 **16.4 ms**。 [基准脚本](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

我们从第 72 章发起「看前文」，每次清空段落缓存，共测 12 轮。找到第一处前文的耗时中位数为 0.5 ms，找齐三处为 0.9 ms。这里仅计算引擎耗时，不含 VS Code 消息传递和界面绘制。

## 与主流 VS Code EPUB 插件对照

[**Office Viewer 4.2.3**](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) 可打开多种文档格式，并保存 EPUB 阅读进度。Spine 按需加载章节，在上面的图文样书测试中更早完成了首图解码。

[**Zovo EPUB Viewer**](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) 支持把章节连同图片导出为 Markdown。两款阅读器都支持滚动、双页阅读、脚注预览和用键盘切换搜索结果。Spine 还能在当前页查看前文，并保留书中的内嵌字体和内联 SVG。

[**VSRead**](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) 有书架、分页阅读和阅读历史。用 Spine 可以直接选取原文，在页内横向滚动宽代码块和表格，重新打开书时从上次读到的段落继续。

[**renkun EPUB Reader**](https://marketplace.visualstudio.com/items?itemName=renkun.reader) 可用快捷键打开阅读器，也提供书架和独立的字体设置。Spine 在 VS Code 编辑器标签页里打开 EPUB，保留工作区搜索，并适配编辑器的高对比度主题。

[**Book Reader**](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) 有高亮、笔记、图片工具和朗读功能。用 Spine 查技术资料时，可以按印刷页码跳转，也可以在全书搜索还在进行时打开已有结果。

[**PDF & EPUB Book Reader**](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) 提供工作区书库，支持将批注和书签导出为 Markdown。Spine 可按章节分组复制 Markdown 书签，搜索全书时会陆续显示匹配结果。

### 与独立桌面阅读器对照

[**calibre**](https://manual.calibre-ebook.com/viewer.html) 可管理书库，支持分页和连续滚动，也提供高亮和朗读。用 Spine 可以把技术书和代码并排打开，沿用熟悉的 VS Code 快捷键。

[**Thorium Reader**](https://www.edrlab.org/software/thorium-reader/) 支持 EPUB 无障碍阅读、媒体叠加、批注和书库目录。Spine 把本地 EPUB 留在编辑器标签页里，切到代码或终端后，回来还能接着读刚才的段落。

[**Foliate**](https://github.com/johnfactotum/foliate/releases) 注重排版细节，支持手势翻页、批注和朗读。用 Spine 可以在编辑器内横向滚动宽表格和代码，原位预览脚注，并按章节分组复制书签。

[查看功能来源、公开问题与实现记录](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)

四个选定的 W3C EPUB 用例中，Spine 和 Office Viewer 均显示了 MathML、嵌入式 SVG、WOFF2 字体和 data URL 图片。Zovo 显示了 MathML 和 data URL 图片。 [用例与观察结果](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md#w3c-epub-公开用例)

## 欢迎反馈与共建

欢迎一起把 Spine 做成 VS Code 里最好用的 EPUB 阅读器。哪些地方顺手、哪里用起来费劲，都欢迎告诉我们。你也可以建议新功能，或提交 Pull Request 一起维护。截图、复现步骤或可分享的小 EPUB，能帮我们把你遇到的问题写成测试用例。 [提供反馈](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [参与开发](#开发) · [产品路线图](https://github.com/Huey97/spine-epub-reader/blob/main/docs/roadmap.md)

## 开发

构建与打包需要 Node.js **22.2+**。

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

执行 `npm run package` 可在 `release/` 中生成 VSIX。

运行 `npm test` 测试解析器和扩展宿主。Webview 测试需要先运行 `npx playwright-core install chromium`，再运行 `npm run test:ui`。

- [测试与性能数据](https://github.com/Huey97/spine-epub-reader/blob/main/docs/testing.md)
- [EPUB 阅读器调研](https://github.com/Huey97/spine-epub-reader/blob/main/docs/research.md)
- [Marketplace 发布说明](https://github.com/Huey97/spine-epub-reader/blob/main/docs/publishing.md)

遇到特定书籍的排版问题时，可用 `test/fixtures.mjs` 生成小体积 EPUB 来复现。

[MIT 许可证](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
