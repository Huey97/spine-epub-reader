# VS Code EPUB 阅读器调研

## GitHub 阅读器调研

2026 年 11 月 25 日使用 GitHub 的仓库搜索 API 分页读取 `topic:epub-reader archived:false fork:false` 的全部 633 个结果。另查阅 `epub reader in:name,description stars:>=100 archived:false fork:false` 的 81 个命中，以及 `epub vscode in:name,description archived:false fork:false` 的 31 个命中。结果中也有书库、编辑器和其他工具。将 VS Code 扩展、桌面与电子墨水设备阅读器、浏览器阅读器及渲染库的代表项目纳入源码、文档和 issue 级别的对照。查询范围以 GitHub 当时公开可搜索的索引和项目标签为准。 [EPUB Reader 主题](https://github.com/topics/epub-reader) · [VS Code 检索式](https://github.com/search?q=epub+vscode+in%3Aname%2Cdescription+archived%3Afalse+fork%3Afalse&type=repositories)

| 场景 | 从现有项目获得的证据 | Spine 的实现与验证 |
| --- | --- | --- |
| 脚注内容和返回位置 | Foliate 及 foliate-js 提供脚注预览。KOReader 收到过跨文件脚注弹出整页和弹窗字号设置未生效的报告。Readest 有脚注弹窗被侧栏遮挡的反馈。 [Foliate](https://github.com/johnfactotum/foliate) · [foliate-js](https://github.com/johnfactotum/foliate-js) · [整页脚注](https://github.com/koreader/koreader/issues/13514) · [脚注字号](https://github.com/koreader/koreader/issues/16401) · [Readest 遮挡问题](https://github.com/readest/readest/issues/7898) | 从正文引用定位单条脚注，支持跨章节和出版社隐藏的脚注。使用模态弹窗，继承阅读器的主题、字号和行距。Esc 关闭后焦点回到原链接。可进入章节查看上下文。测试覆盖相邻注释隔离、窄分屏、缺失目标，以及关闭后到达的异步响应。 |
| 多个阅读锚点 | calibre 的阅读器可管理并回跳多个书签。Thorium 的键盘操作会反馈书签状态。VS Code 的 Book Reader 也支持保存书签。 [calibre 手册](https://manual.calibre-ebook.com/viewer.html) · [Thorium 快捷键](https://github.com/edrlab/thorium-reader/wiki/Keyboard-shortcuts) · [Book Reader](https://github.com/jinhuan138/vscode-book-reader) | 每本 EPUB 有独立的本地书签。保存时记录当前段落和摘要，跨重启可回跳，重复添加同段会提示，并可删除。状态提示使用供屏幕阅读器播报的实时区域。书签使用明确的按钮，Ctrl+B 仍可用于 VS Code 侧栏。 |
| 原书排版、字体和自定义 | ReadAny 的回归涉及嵌入字体、插图尺寸、书内样式和脚注。CrossPoint 记录了重 CSS 的兼容问题，并提供书籍样式开关。Readium CSS 将可重排样式和固定版式区分处理。 [ReadAny](https://github.com/codedogQBY/ReadAny/issues/613) · [CrossPoint](https://github.com/crosspoint-reader/crosspoint-reader/discussions/851) · [Readium CSS](https://github.com/readium/css) | 修正 Spine 自己的默认样式优先级，让出版社设置的正文默认字体和行距实际生效。保留主题、字体和行距覆盖。用浏览器计算样式做回归，也检查关闭书籍样式后技术排版仍可阅读。 |
| 开书和滚动位置 | epub.js 的公开问题涉及全书定位生成慢，以及连续滚动定位回弹。Office Viewer 的首次加载流程会等待定位与目录页码。 [epub.js 定位性能](https://github.com/futurepress/epub.js/issues/1110) · [滚动定位](https://github.com/futurepress/epub.js/issues/1416) · [Office Viewer 打开流程](https://github.com/cweijan/vscode-office/blob/main/src/react/view/epub/Epub.tsx) | 继续按需加载每章；同章脚注复用当前章内容。书签与章节续读共享段落锚点。保留大书首图、切章和真实重启的回归测试。 |
| VS Code 阅读操作 | EpubView 把打开 EPUB 融入文件树，并提供排版控制。VSRead 保留分页和续读。专用 EPUB Viewer 和 Book Reader 可在 VS Code 中阅读。 [EpubView](https://github.com/Jemeni11/EpubView) · [VSRead](https://github.com/isnl/vsread) · [VS Code EPUB Viewer](https://github.com/vscode-ext-studio/vscode-epub-viewer) | 继续使用只读自定义编辑器、主题跟随和章节控件。正文选择、脚注弹窗与前后章导航有各自明确的入口。保留与 Office Viewer 同时安装的测试。 |

Spine 结合这些公开的使用场景独立实现，项目源码按 MIT 授权。打包依赖的条款见[第三方声明](../THIRD_PARTY_NOTICES.md)。

## VS Code 基线对照

调研日期为 2026 年 11 月 24 日。范围是 VS Code 内直接阅读 EPUB，着重看点击文件到第一屏、结构与媒体展示、找回阅读位置、与现有编辑器共存。

| 扩展 | 体验和实现 | 本版验收场景 |
| --- | --- | --- |
| Office Viewer（`cweijan.vscode-office`） | 通用查看器，已注册 `*.epub`。EPUB 有目录、搜索、主题、字号、行距和续读。当前公开源码依次读取整本文件、显示正文、生成或读缓存的定位、建立目录页码，之后结束加载状态。长书首次打开的等待范围随全书定位和目录规模扩大，属于源码推断。 [Marketplace](https://marketplace.visualstudio.com/items?itemName=cweijan.vscode-office) · [打开流程](https://github.com/cweijan/vscode-office/blob/main/src/react/view/epub/Epub.tsx) · [定位实现](https://github.com/cweijan/vscode-office/blob/main/src/react/view/epub/epubConfig.ts) | 大书首章可读、快速连续切章、直接打开与配置默认编辑器 |
| epub reader（`renkun.reader`） | 快捷键进入阅读器。公开反馈报告了切换焦点后翻页失效，以及设置字体颜色后只有部分文字生效。维护者在翻页问题中确认按键依赖阅读视图焦点。所给仓库默认分支最近提交是 2021 年 11 月 10 日的 README 更新。 [Marketplace](https://marketplace.visualstudio.com/items?itemName=renkun.reader) · [翻页问题](https://github.com/rrfruit/read-vscode-e/issues/3) · [字体问题](https://github.com/rrfruit/read-vscode-e/issues/27) · [仓库提交](https://github.com/rrfruit/read-vscode-e/commit/a41d2937d35a957337bc8445dc899a568080c270) | 正文焦点下键盘切章，按钮始终可达，固定颜色的正文在深色主题下可读 |
| EPUB Reader for VS Code（`Vamsi-Hari.epub-reader-vscode`） | 支持在文件树直接打开、目录和主题。发布者明确列出相对路径图片有时显示失败、复杂 CSS 还原有限。 [Marketplace](https://marketplace.visualstudio.com/items?itemName=Vamsi-Hari.epub-reader-vscode) | 多级目录中的图片和 CSS、带空格与中文的路径、缺图时正文继续阅读 |
| VSRead（`vsread.vsread`） | 提供分页、阅读进度和书架。阅读时页面左右各 40% 的区域承担翻页，双击切换老板键，选字与页面导航共用点击区域。 [Marketplace](https://marketplace.visualstudio.com/items?itemName=vsread.vsread) | 文字可选，章节跳转有明确控件，窄分屏目录可收起 |
| EPUB Viewer（`zovo.zovo-epub-reader`）和 Book Reader（`lindacong.vscode-book-reader`） | 两者都提供全文搜索和多种显示方式。EPUB Viewer 还提供脚注弹窗，Book Reader 提供图片查看、书签、标注和朗读。 [EPUB Viewer](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) · [Book Reader](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) | 正文全文搜索、跳到段落、脚注返回和跨会话续读 |

0.1.0 基线测试使用 Marketplace 发布的 Office Viewer 4.2.3。相同技术样书的插图、代码块、表格和斜体样式在两款扩展中都能展示。74.3 MiB 样书的差异集中在首次加载，Office Viewer 的首图约 2.65 秒，加载状态约 10.99 秒结束，Spine 约 0.31 秒即可阅读并操作。两款都保留在同一 VS Code 配置中，验证了切换编辑器。 [测试记录](testing.md)

epub.js 的用户曾在一部超过 800 节的大书上报告全书定位生成耗时过长，也有切章后样式地址没有重写的报告。Office Viewer 和其他采用 epub.js 的应用各自有不同的缓存和集成方式。加载耗时会受发布版本、缓存和样书影响。 [定位生成反馈](https://github.com/futurepress/epub.js/issues/1110) · [切章 CSS 反馈](https://github.com/futurepress/epub.js/issues/1380)

Spine 首版采用按章滚动。它索引 ZIP、读取 OPF 和目录，再从归档读取当前章及其资源。图文书的后续图片在相应章节出现时读取，全文搜索由用户触发。正文 CSS 可以独立关闭，字体缩放和窗口重排会以阅读段落作锚。固定版式采用单页缩放。
