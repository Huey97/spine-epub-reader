<p align="center"><img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  在 VS Code 里读技术 EPUB。搜索全书、就地预览脚注，重开时回到上次读到的段落。
</p>

<p align="center">
  <a href="https://github.com/Huey97/spine-epub-reader/releases/latest">下载 VSIX</a> · <a href="#为什么选-spine">为什么选 Spine</a> · <a href="#阅读">阅读</a> ·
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
    <img src="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png" width="896" alt="VS Code 中的 Spine 显示《Database Field Notes》的章节目录和 SQL 示例">
  </picture>
</p>

<p align="center"><sub>VS Code 原尺寸静态图 · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader.png">浅色 Light Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-dark.png">深色 Dark Modern</a> · <a href="https://raw.githubusercontent.com/Huey97/spine-epub-reader/main/docs/reader-demo.webp">观看演示</a></sub></p>

## 为什么选 Spine

- **安装包约 200 KiB，滚动时预读后续内容。** 滚动接近页边时，Spine 会提前准备相邻章节，并在阅读器中保留少量缓存。
- **照顾技术书排版。** 正文可直接选中和复制，汉字、假名与拉丁字母或数字交界处留出少许间距。宽代码和表格可在页内横向滚动。支持嵌入字体、注音搜索、日文竖排和 MathML 3，并保留公式的括号与分隔符。
- **跨章查阅后回到原段落。** Ctrl/Cmd+F 搜索全书，结果随章节处理陆续出现。打开结果时，正文会高亮匹配文字。可按印刷页码跳转、就地查脚注并返回原段落。Ctrl/Cmd+Shift+F 仍可搜索 VS Code 工作区。
- **离线阅读，状态保存在扩展宿主。** 进度、书签和排版偏好由扩展宿主保存。Spine 没有遥测。

## 安装

使用带 Node.js 扩展宿主的 **VS Code 1.106+**。

1. 从 [GitHub Releases](https://github.com/Huey97/spine-epub-reader/releases/latest) 下载 `spine-epub-reader-*.vsix`。
2. 在命令面板运行 **扩展: 从 VSIX 安装…**（**Extensions: Install from VSIX…**），选择下载的文件。
3. 从文件树打开 `.epub`，或运行 **Spine EPUB Reader: 打开 EPUB…**。

安装后，命令面板中的 **Spine EPUB Reader: 打开使用指南** 会根据 VS Code 的显示语言打开文档。提供 English、简体中文、日本語、한국어、Français 和 Deutsch。

如果 EPUB 默认由其他扩展打开，可以在文件树右键选择 **使用 Spine EPUB Reader 打开**，也可以在已打开的标签页中选择 **重新打开编辑器的方式… → Spine EPUB Reader**。将以下条目加入 VS Code 设置，即可让 Spine 默认打开 EPUB。

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## 正文语言

- **中文、日文和韩文。** 支持简繁中文、韩文，以及带注音的日文横排和竖排。中文、日文与拉丁字母或数字混排时留出少许视觉间距。
- **拉丁字母、西里尔字母和希腊字母。** 实测英语、法语、德语、西班牙语、葡萄牙语、越南语、土耳其语、威尔士语、毛利语、斯瓦希里语、俄语、乌克兰语和希腊语。
- **从右向左排版与其他文字。** 实测阿拉伯语、希伯来语、波斯语、乌尔都语，以及孟加拉语、印地语、尼泊尔语、泰米尔语、泰语、老挝语、高棉语、缅甸语、阿姆哈拉语、格鲁吉亚语、亚美尼亚语、切罗基语和因纽特语。

搜索和复制保留原文字符。字形来自 EPUB 内嵌字体或系统字体。阅读器界面提供英文和简体中文。 [语言覆盖与字体测试](docs/testing.md#多语言正文)

## 性能实测

同一台 Linux x64 主机，VS Code 1.106.3，使用同一本 **74.3 MiB、共 72 章的图文 EPUB**。

| 阅读器 | 从 Quick Open 打开到首图解码完成 |
| --- | ---: |
| **Spine 0.5.2** | **329 ms** |
| Zovo EPUB Viewer | 559 ms |
| Office Viewer | 2,619 ms |

连续测 10 次切章到插图解码完成，Spine 中位数为 **100 ms**，P95 为 **133 ms**。首图表格每款阅读器各测一轮，使用同一台机器上的独立 VS Code 配置。 [测试方法与结果](docs/testing.md#052-性能对照)

三本较小的 DAISY 公开样书上，Zovo 更快完成封面解码。每本书打开五次，中位数为 Zovo **281–311 ms**、Spine **298–323 ms**、Office Viewer **624–707 ms**。 [公开样书与测试数据](docs/testing.md#daisy-公开样书对照)

同一本图文 EPUB 的 Node.js 引擎基准测了 12 次。首批搜索结果的中位数为 **0.2 ms**，完成搜索为 **11.8 ms**。 [基准脚本](https://github.com/Huey97/spine-epub-reader/blob/main/scripts/measure.mjs)

## 阅读

- **浏览长目录与正文引用。** 目录面板初始收起时，首次打开才生成章节列表和书籍页码菜单。筛选目录时保留上级标题，重名的印刷页码也可以区分。点击指向折叠示例的引用，会展开示例并定位到对应内容。
- **给窄分屏留出正文空间。** 点击侧栏的关闭按钮或点回正文，即可收起覆盖阅读区的侧栏。
- **就地查看注释和保存书签。** 标注的脚注以及其中的嵌套脚注可就地预览。每本书支持 100 个书签，可按章节复制为 Markdown。重开书籍时从上次阅读的段落继续。
- **调整窗口时保留阅读位置。** 编辑器变高时，可能在当前段落到达阅读区顶部前就已滚到章末。Spine 会记住该段落，以便下次调整大小或重新加载标签页时恢复。
- **重新加载后继续查找。** VS Code 重新加载已打开的 EPUB 标签页后，搜索框会保留关键词。已提交的搜索会在搜索面板可见时恢复。
- **在分屏中看清插图。** 点击内嵌位图旁的 **放大** 查看图注与细节，透明插图可通过 **背景** 切换深浅底色。按 Tab 进入插图区，用方向键平移，按 Esc 回到正文。
- **调整阅读排版。** 可以保留原书字体，也可以在 **排版 → 正文字体** 选择衬线、无衬线或输入系统已安装的字体。主题、字号和行距都可独立调整。
- **看清浅色图注与链接。** 「浅色」和「护眼米色」使用各自的正文与链接颜色，同时保留原书字体和排版。
- **深色背景下也能看清标注。** 深色和高对比度主题让正文与链接在书内渐变处保持清晰，并保留插图渐变、内嵌图片和固定版式。

| 操作 | 快捷键 |
| --- | --- |
| 搜索全书 | **Ctrl+F** 或 **Cmd+F**。选中的正文或脚注文字会自动填入搜索框。 |
| 在搜索框里切换结果 | 匹配结果出现后按 **Enter** 或 **Shift+Enter** |
| 上一页或下一页 | 继续向上或向下滚过页面边缘，也可在正文中按 **左方向键** 或 **右方向键** |
| 键盘滚动阅读 | **Page Down** 或 **空格** 向下滚动，**Page Up** 或 **Shift+空格** 向上滚动。到达页边缘后再按一次即可接续。 |
| 关闭当前插图、脚注、排版面板或侧栏 | **Esc** |

如果 EPUB 在阅读顺序中重复列出同一章，每次出现都会独立记录进度和书签。书内链接跳转到正文阅读顺序中首次出现的位置。

Spine 先读取书籍索引，再按需加载章节和资源。支持不超过 **160 MiB** 的**无 DRM EPUB 2 和 EPUB 3**，可按章滚动，基础单页固定版式可缩放。每章的内嵌资源预算为 **20 MiB**，超出预算的插图会显示占位提示。分页、固定双页版式、音视频和媒体叠加超出当前版本的范围。

Spine 会在接近页面边缘时准备相邻章节，触控板一段惯性滚动停在新打开的一页。向上滚过页首时，会接续到上一页末尾。章节加载失败时可在阅读区重试，也可继续阅读下一页。

EPUB 以只读方式打开。阅读进度、书签和排版偏好由 VS Code 扩展宿主保存在本地。扩展会阻止书内脚本和远程嵌入资源，点击外部 HTTP 或 HTTPS 链接会在浏览器打开。扩展没有遥测。

## 与主流 VS Code EPUB 插件对照

**[Office Viewer 4.2.3](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office)** 支持多种文档格式，也会记住 EPUB 阅读进度。Spine 按需加载章节，上方图文样书的首图测试中更早完成解码。

**[Zovo EPUB Viewer](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader)** 支持分页、滚动、双栏、脚注预览和键盘切换搜索结果。Spine 保留原书 CSS、嵌入字体和内联 SVG，也能将单页固定版式缩放至适合编辑器的大小。

**[VSRead](https://marketplace.visualstudio.com/items?itemName=vsread.vsread)** 提供书架、分页和阅读历史。Spine 可以直接选中原文，在页内横向滚动宽代码和表格，并从上次读到的段落继续。

**[renkun EPUB Reader](https://marketplace.visualstudio.com/items?itemName=renkun.reader)** 支持快捷键进入阅读器，提供书架和字体设置。Spine 直接用 VS Code 编辑器标签打开 EPUB，保留工作区搜索快捷键，并适配编辑器的高对比度主题。

**[Book Reader](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader)** 支持高亮、笔记、图片工具和朗读。用 Spine 查技术书时，可以边搜边看全书匹配结果，也可以跳到原书的印刷页码。

**[PDF & EPUB Book Reader](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader)** 提供工作区书库，并可将标注和书签导出为 Markdown。Spine 在扫描全书时就会显示匹配结果，也能把书签按章节复制为 Markdown。

### 与独立桌面阅读器对照

**[calibre](https://manual.calibre-ebook.com/viewer.html)** 管理书库，提供分页、滚动、高亮和朗读功能。Spine 可以把技术 EPUB 和代码并排打开，沿用 VS Code 的操作和快捷键。

**[Thorium Reader](https://www.edrlab.org/software/thorium-reader/)** 支持 EPUB 无障碍阅读、媒体叠加、批注和目录服务。Spine 把本地 EPUB 放在编辑器标签里，切去终端或代码后还能回到刚才的段落。

**[Foliate](https://github.com/johnfactotum/foliate/releases)** 注重排版，支持手势翻页、标注和朗读。Spine 能在编辑器内呈现长代码和宽表格，就地预览脚注，还能按章节复制书签。

[查看功能来源、公开问题与实现记录](docs/research.md)

四个选定的 W3C EPUB 用例中，Spine 和 Office Viewer 均显示了 MathML、嵌入式 SVG、WOFF2 字体和 data URL 图片。Zovo 显示了 MathML 和 data URL 图片。 [用例与观察结果](docs/testing.md#w3c-epub-公开用例)

## 欢迎反馈与共建

一起把 Spine 做成 VS Code 里最好用的 EPUB 阅读器。欢迎分享真实阅读体验、反馈问题、提出功能建议，也欢迎提交 Pull Request 一起维护和迭代。截图、复现步骤或可分享的小 EPUB，能帮助我们把意见变成回归用例。 [提供反馈](https://github.com/Huey97/spine-epub-reader/issues/new/choose) · [参与开发](#开发)

## 开发

构建与打包需要 Node.js **22.2+**。

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

执行 `npm run package` 可在 `release/` 中生成 VSIX。

运行 `npm test` 测试解析器和扩展宿主。Webview 测试需要先运行 `npx playwright-core install chromium`，再运行 `npm run test:ui`。

- [测试与性能数据](docs/testing.md)
- [EPUB 阅读器调研](docs/research.md)
- [Marketplace 发布说明](docs/publishing.md)

用 `test/fixtures.mjs` 生成的小样书有助于复现书内样式问题。

[MIT 许可证](https://github.com/Huey97/spine-epub-reader/blob/main/LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
