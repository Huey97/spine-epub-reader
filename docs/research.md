# VS Code EPUB 阅读器调研

## 0.7.0 阅读体验对照

[Zovo 的 Marketplace 介绍](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader)展示了宽屏双页、滚动、脚注预览、书籍信息和带图的章节导出。我们把这些场景拆成读者在编辑器里的具体动作。

| 场景 | Spine 0.7.0 的做法 | 取舍 |
| --- | --- | --- |
| 合上代码分屏，继续读一章 | 在「行距与版式」选「翻页」，足够宽时自动左右各一页。放大字号后可以回到单页 | 默认仍为滚动。固定版式、竖排和扫描页沿用原有布局 |
| 遇到已经读过的术语 | 选词并点「看前文」，按距离显示三处原文。点击出处后可以回到原句 | 不自动查后文。全文搜索仍可查看其他匹配 |
| 比较手上的不同版本 | 从目录展开书籍信息，查看出版日期、标识符及 EPUB 版本 | 只读取本地书籍元数据。省略缺失字段 |
| 整理例子和出处 | 将书签和摘录按章分组，在未保存的 Markdown 编辑器打开 | Zovo 可导出附带图片的整章。Spine 此版本支持选定的笔记和代码块 |
| 打开小书或图文大书 | 在 VS Code 创建阅读界面期间准备起始章节。已就绪且不超过预取预算的章节随目录一起发送 | 大样书和三本 DAISY 样书的领先者不同，见[测量条件与结果](testing.md#070-性能对照) |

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

## 0.3.0 复核与改进

2026 年 12 月 3 日由三位 Codex 6.2 Astra Ultra 和三位 Codex 6.2 Sol Ultra 分别复核 VS Code 扩展、独立 EPUB 阅读器、维护者反馈和阅读系统规范。用 Spine 的生成样书和实际 VS Code 核实适用的场景。

| 场景 | 上游依据 | Spine 改进 |
| --- | --- | --- |
| 工作区搜索与书内搜索 | VS Code 将 Ctrl/Cmd+Shift+F 分配给工作区搜索。Office Viewer 的 EPUB 内嵌框架也处理修饰键的转发。 [VS Code 快捷键](https://code.visualstudio.com/docs/reference/default-keybindings#_search) · [Office Viewer 阅读器](https://github.com/cweijan/vscode-office/blob/main/src/react/view/epub/Epub.tsx) | 在书页和脚注内保留工作区搜索，在正文中用 Ctrl/Cmd+F 查全书。已在安装后的 VS Code 中检查真实文件搜索结果。 |
| 搜索等待与反馈 | epub.js 有大书生成全量位置时的等待反馈。WCAG 的搜索示例要求状态消息表达完成结果。 [epub.js 反馈](https://github.com/futurepress/epub.js/issues/1110) · [搜索状态](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) | 首次搜索按需读正文。单本书最多缓存 512 章和约 4 MiB 的归一化段落文本，搜索取消时终止在读归档流。结果按段落列出，摘录标出匹配文字，状态区播报数量。 |
| 找回章内位置 | Office Viewer 用位置事件更新当前目录项。Thorium 的快捷键支持定位到最近章节标题。Plain Sight Reader 提供章节快速跳转。 [Office Viewer](https://github.com/cweijan/vscode-office/blob/main/src/react/view/epub/Epub.tsx) · [Thorium](https://github.com/edrlab/thorium-reader/wiki/Keyboard-shortcuts) · [Plain Sight Reader](https://github.com/saad-works/plain-sight-reader#commands) | 滚动和恢复时更新当前小节。目录较长时提供按标题筛选，保留父级上下文。键盘跟随引用后，焦点进入目标位置。 |
| 出版社页码 | EPUB 阅读系统规范建议提供跳转到 `page-list` 的能力。Thorium 有学术读者希望更容易找到印刷页码。Foliate 同时处理 EPUB 3 和 NCX 的页列表。 [阅读系统规范](https://www.w3.org/TR/epub-rs-33/#sec-nav) · [读者反馈](https://github.com/edrlab/thorium-reader/issues/3449) · [Foliate 实现](https://github.com/johnfactotum/foliate-js/blob/main/epub.js) | 书籍提供页列表时，在目录里可选出版社标注的页码。保留罗马数字、非数字标签及重复标签的不同目标，允许返回原位置。 |
| 对比度和文字显示 | renkun.reader 有正文颜色不易调整的反馈。Readium CSS 提供按语言使用系统字体的排版方案。 [阅读器反馈](https://github.com/rrfruit/read-vscode-e/issues/27) · [Readium 字体栈](https://readium.org/css/docs/CSS09-default_fonts.html) | 修复深色 VS Code 与浅色阅读主题混用时的工具栏配色。高对比度提高受出版社透明度影响的正文可读性，保留插图和固定版式。按段落语言选择已安装的东亚字体，字号和字体切换时保留代码的等宽字形。 |
| EPUB 与 SVG 渲染 | EPUB 核心媒体类型包含 `application/font-sfnt`。SVG 规定用标题与说明为图形提供文本替代。CSS 定义了可选断行用的软连字符。 [EPUB 媒体类型](https://www.w3.org/TR/epub-33/#sec-core-media-types) · [SVG 标题与说明](https://www.w3.org/TR/SVG2/struct.html#DescriptionAndTitleElements) · [软连字符](https://www.w3.org/TR/css-text-3/#hyphenation) | 支持无扩展名的 SFNT 内嵌字体、合法 XHTML 空元素写法、SVG 标题及链接和图形目录标签。全文搜索可跨过软连字符匹配同一个词。 |

## 0.4.0 对照与复核

2026 年 12 月 3 日，三位 Codex 6.2 Astra Ultra 和三位 Codex 6.2 Sol Ultra 分别核对 Marketplace、开源实现和 EPUB 规范。此轮 Marketplace 快照包括 Office Viewer 4.2.3、Zovo 0.2.7、Book Reader 1.5.5、PDF & EPUB Book Reader 0.6.2、VSRead 1.0.7 和 renkun EPUB Reader 1.1.7。插件能力来自发布者说明和源码。Office Viewer 列入同机桌面对照。 [英文对照](../README.md#compared-with-other-vs-code-readers) · [中文对照](../README_zh.md#与主流-vs-code-epub-插件对照) · [测试与计时范围](testing.md)

| 场景 | 上游用法 | Spine 验证 |
| --- | --- | --- |
| 搜索能否尽早使用 | Readium 的搜索设计按资源提供结果，可延后提供总数。foliate-js 可以按章节产生结果。 [Readium Search Service](https://readium.org/architecture/proposals/007-search-service.html) · [Foliate 源码](https://github.com/johnfactotum/foliate-js/blob/78914aef4466eb960965702401634c2cb348e9b1/view.js#L511-L521) | 查询持续扫描时可打开已有结果。追加内容保留键盘焦点，修改查询会取消旧任务。 |
| 匹配词能否在正文定位 | Zovo 和 Thorium 都提供正文高亮，Zovo 支持 Enter 和 Shift+Enter 切换结果。 [Zovo](https://marketplace.visualstudio.com/items?itemName=zovo.zovo-epub-reader) · [Thorium](https://support.thoriumreader.com/hc/en-us/articles/26749951794460-Reading-Desktop#search) | 按段落列出结果。高亮跨行内标记、组合字符与软连字符的匹配，切换时滚到该行，保留原书正文结构。 |
| 书签和插图能否在编辑器内复用 | PDF & EPUB Book Reader 提供 Markdown 导出。Book Reader 提供图片查看，Thorium 支持键盘缩放。 [Markdown 导出](https://marketplace.visualstudio.com/items?itemName=MilanGarmora.pdf-epub-book-reader) · [图片查看](https://marketplace.visualstudio.com/items?itemName=lindacong.vscode-book-reader) · [Thorium 变更记录](https://github.com/edrlab/thorium-reader/blob/develop/changelogs/CHANGELOG-v2.3.0.md) | 书签以阅读顺序分章复制。位图可在窄分屏放大，保留图注、原图链接和关闭后的阅读位置。 |
| 技术 EPUB 能否保留原意 | MathML 3 定义公式括号和分隔符。EPUB 阅读系统规范规定重复线性章节的跳转与阅读位置。 [MathML 3](https://www.w3.org/TR/MathML3/chapter3.html#presm.mfenced) · [EPUB spine](https://www.w3.org/TR/epub-rs-33/#sec-spine) | 验证区间与函数公式、重复章节的独立书签与续读，以及出版商链接到首次线性章节。 |
| 大目录与窄分屏 | Chromium 的性能指南建议在用户需要时创建初始不可见的 DOM。 [Chrome 性能指南](https://web.dev/articles/dom-size-and-interactivity#consider_an_additive_approach) | 目录收起时先请求正文。首次打开目录时构建目录和页码控件。生成样书覆盖 4,000 条目录和重开后的当前小节。 |

## README 演示排版

Readium CSS 按所选字体估算适合阅读的行长，Foliate 也控制每列的正文宽度。演示采用单列正文、正常字距和留白，在真实 VS Code 的 Light Modern 主题中录制。书页保留乳白色，搜索、脚注和书签均使用扩展的实际界面。 [Readium CSS](https://blog.readium.org/release-note-readium-css-v2/) · [Foliate 排版](https://github.com/johnfactotum/foliate-js#the-paginator) · [VS Code 主题](https://code.visualstudio.com/updates/v1_78#_new-default-color-themes)

## 0.5.0 主题与操作复核

六位 Codex 评审重新核对了 VS Code 插件、开源 EPUB 阅读器和浏览器原生操作，并在 Spine 本身验证可以复现的差异。

| 场景 | 对照与修复 |
| --- | --- |
| 浅色与护眼 | Office Viewer 提供多套纸色与文字配色。Spine 的测试 EPUB 在原有浅色主题下，淡色图注对比度为 1.11:1。主题配色应用后，浅色达到 15.03:1，护眼米色达到 10.82:1。 [Office Viewer 配色](https://github.com/cweijan/vscode-office/blob/2755c6fb1c17bd35c11295af38a648f4f9917be7/src/react/view/epub/epubConfig.ts#L3-L10) · [W3C 对比度准则](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| 深色正文与透明图片 | Readium 记录了书内渐变和文字填色对夜间阅读的影响。Thorium 收到过透明插图与主题颜色冲突的报告。Spine 针对正文调整这些样式，插图查看器单独切换底色。 [Readium CSS](https://readium.org/css/docs/CSS21-epub_compat.html#background-color-and-gradients) · [Thorium](https://github.com/edrlab/thorium-reader/issues/3030) |
| 键盘和搜词 | Zovo 提供 Page Up、Page Down 和空格翻页，Foliate 支持查找选中文本。Spine 保留页内原生滚动，在页边接续阅读，并支持直接选中正文或脚注后查全书。 [Zovo](https://github.com/theluckystrike/epub-reader-vscode#what-you-can-do) · [Foliate](https://github.com/johnfactotum/foliate/releases/tag/2.0.0) |
| 编辑器重排 | KOReader 和 Readium 都使用内容锚点保存阅读位置。Spine 的回归覆盖原本会丢失近章末段落的 700 × 360 到 700 × 1100 尺寸变化，以及嵌图异步解码后的恢复。 [KOReader](https://github.com/koreader/koreader/blob/master/frontend/apps/reader/modules/readerrolling.lua#L36-L49) · [Readium](https://readium.org/architecture/models/locators/best-practices/format.html#epub) |
