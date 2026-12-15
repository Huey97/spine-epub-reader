# 测试与验收

0.5.5 使用 Linux x64、VS Code 桌面版 1.106.3、Chromium 159 与 Node.js 24.22.3。VSIX 安装和运行使用独立的 VS Code 用户配置。VS Code Server 1.147.0 也验证了扩展包安装。

## 检查范围

0.2.0 的验证包括 13 项核心测试、10 项 Webview 测试和 4 项桌面安装与集成测试。VSIX 完整性检查通过，本次生产依赖审计未报告漏洞。

| 检查 | 用例 |
| --- | --- |
| EPUB 解析与资源 | EPUB 3 的分层目录、EPUB 2 的 NCX、RTL 阅读顺序、无目录回退、Unicode 与百分号编码路径、CSS 导入和图片、字体混淆、固定版式与 SVG |
| 阅读界面 | 中文、ruby、MathML、长代码横向滚动、窄分屏表格、内嵌图片、缺图提示、隐藏和跨章节脚注、弹窗键盘焦点、同章样式、书签增删、全文搜索、切章抢占、排版调整后保留段落 |
| 错误与归档边界 | 损坏的 ZIP、无 OPF、超过限额、单章损坏不妨碍读其他章节、远程嵌入资源被阻止、书内脚本未运行 |
| 桌面端和共存 | 安装打包的 VSIX、用 Quick Open 打开大写扩展名 EPUB、含图正文、关闭并重开、重启 VS Code 后续读和书签回跳、与另一默认编辑器以及实际 Office Viewer 包切换 |

界面自动化额外使用 468 px 宽的编辑区。真实桌面测试捕获了 VS Code Webview 消息传输图片字节的兼容性问题，已修正并回归。MathML 单字母变量测试也覆盖了没有数学字母字形的环境。

公共样书读取了《Children’s Literature》的全部 3 个章节文件和《EPUB 3.0 Specification》的全部 11 个章节文件。两书合计解析出 11 项章节资源，加载时没有标记缺失图片。桌面端另外打开了《Children’s Literature》。 [EPUB 3 Samples](https://idpf.github.io/epub3-samples/30/samples.html)

## 0.2.1 回归验证

加入扩展宿主测试后，验证包含 21 项解析与宿主测试、14 项 Chromium Webview 测试和 4 项 VS Code 安装与桌面测试。新增场景包括直接从文件树打开、标签页恢复时隔离旧响应、图片在分栏尺寸变化后恢复、图像脚注、同段落多处书签，以及 182 px 高分栏中的排版面板。桌面共存测试使用实际的 Office Viewer 4.2.3 包。

最后一轮性能复测使用 2,500 个章节的自制 EPUB。首章包含 12,000 个指向同一个辅助章节锚点的链接。每个版本预热两次后交替采样九次，计时从书籍打开后开始，到首章准备完成为止。复用章节路径索引后，中位数从 421 ms 降到 108 ms。两版生成的 12,000 个链接均保留章节路径与片段，计时范围为 Node.js 章节处理。

## 0.3.0 发布验证

发布包通过 29 项解析与扩展宿主测试、22 项 Chromium 阅读器测试、5 项 Linux VS Code 桌面测试。桌面测试安装并运行打包的 VSIX，包含实际 Office Viewer 4.2.3 对照。附件为 371,876 字节（363 KiB）。[GitHub Release](https://github.com/Huey97/spine-epub-reader/releases/tag/v0.3.0)

在 Linux x64 的 VS Code 1.106.3 上，用同一本 74.3 MiB 生成图文 EPUB 进行一轮对照。从 Quick Open 选中文件开始计时，到首章插图解码完成为止。Spine 0.3.0 为 325 ms，Office Viewer 4.2.3 为 2,624 ms。Spine 随后切换 10 个首次访问的章节，直到各章插图解码完成，中位数为 117 ms，P95 为 151 ms。数值随书籍、硬件和文件缓存变化。

Node.js 全书搜索基准使用 200 章、6,000 段文本。每个版本预热两次后采七次，在同一本已打开的书中更换关键词，二次搜索中位数从 0.2.1 的 106.9 ms 降为 0.3.0 的 1.9 ms。初次查询从 103.5 ms 增至 115.1 ms。计时范围是搜索处理。

## 0.4.0 搜索与目录性能

对照 0.3.0 和逐章返回结果的实现。200 章共 6,000 段，关键词只在首章命中。Node.js 24.22.3 下各预热两次，交替采七次，首条结果中位数从 107.7 ms 降至 0.7 ms，完整扫描中位数从 107.7 ms 增至 116.2 ms。这里计量的是搜索引擎返回结果的时间。Chromium 回归用例单独验证首条结果可提前打开、后续结果追加时焦点保持，以及已过期查询的响应会被丢弃。

目录对照使用 468 × 780 的 Chromium Webview、4,000 条目录和 4,000 个页码选项。两版各预热两次，交替测七次。从 Webview 收到已解析的书籍元数据到请求首章，关闭目录时的中位数由 26.6 ms 降至 1.1 ms。首次打开目录时创建这些控件。测试覆盖窄分屏、恢复为搜索面板的宽窗口，以及目录首次打开与重新打开。计时范围在 Webview 内，归档解析和消息传输在该测量之外。

## 加载速度与 Office Viewer 对照

在同一台 Linux x64 主机上，从已启动的 VS Code 中打开样书。74.3 MiB 的自制 EPUB 有 72 章，每章包含一张约 1 MiB 的内嵌 PNG。计时开始于 Quick Open 中点击文件。含图时间取首章图片解码完成，操作就绪时间还等待阅读面板的加载状态结束。

| 同机一轮测试 | Spine 0.2.0 | Office Viewer 4.2.3 |
| --- | ---: | ---: |
| 中文技术样书首章含图、面板可操作 | 516 ms | 1,929 ms |
| 74.3 MiB 样书首章插图解码完成 | 328 ms | 2,792 ms |
| 74.3 MiB 样书首章含图、面板可操作 | 328 ms | 11,135 ms |

Spine 在大样书上连续切换 10 个首次访问的章节，直到各章插图解码完成。中位数 117 ms，P95 为 167 ms。桌面数值包含编辑器界面和图片解码，文件系统缓存按测试环境自然保留。

两款扩展都显示了同一技术样书的中文、插图、代码块和表格，并保留了原书的斜体样式。实测了在同一 VS Code 配置中由 Office Viewer 打开，再通过 **Reopen Editor With…** 切到 Spine。另测了同一书籍关闭、重开和重启 VS Code 后的段落恢复，以及书签的回跳和删除。

## 0.5.5 性能对照

在同一台 Linux x64 主机上用 VS Code 1.106.3 为每个阅读器创建独立配置。以 Quick Open 点选文件为起点，计时到首张插图解码完成。图文样书由 `largeEntries()` 生成，共 72 章、77,883,754 字节（74.3 MiB），每章含一张 600 × 600 PNG。每款阅读器各测一次，保留文件系统缓存。结果受机器负载、文件布局和缓存影响。

| 测量 | Spine 0.5.5 | Zovo 0.2.7 | Office Viewer 4.2.3 |
| --- | ---: | ---: | ---: |
| 大样书首图 | 438 ms | 921 ms | 2,806 ms |
| 大样书切章中位数 | 100 ms | — | — |
| 大样书切章 P95 | 167 ms | — | — |

切章测试在 Spine 中连续点 10 次「下一页」，逐次计时到目标章插图解码完成。横线表示未测。Office Viewer 的加载提示在 11,141 ms 时消失，首张图片更早显示。

[Node.js 引擎基准](../scripts/measure.mjs)对同一图文样书执行 12 轮，每轮重新打开文件，查询 `Chapter 1`，命中 11 个段落。以下数字不含 Webview 绘制与界面交互时间。

| 操作 | 样本数 | 中位数 | P95 |
| --- | ---: | ---: | ---: |
| 打开归档并准备首章 | 12 | 10.3 ms | 37.6 ms |
| 读取未缓存的下一章及其插图 | 60 | 1.5 ms | 2.6 ms |
| 返回首批搜索结果 | 12 | 0.2 ms | 1.3 ms |
| 扫完整本书 | 12 | 13.2 ms | 22.5 ms |

### DAISY 公开样书复测

使用上述环境和扩展版本，轮换打开三本 [DAISY 样书](https://epubtest.org/test-books)，每次关闭标签页后再打开下一本。每个单元格是五次从 Quick Open 到封面解码的中位数。

| 公开样书 | Spine 0.5.5 | Zovo 0.2.7 | Office Viewer 4.2.3 |
| --- | ---: | ---: | ---: |
| Basic Functionality 2.0.0 | 314 ms | 311 ms | 680 ms |
| Visual Adjustments 2.0.0 | 330 ms | 307 ms | 685 ms |
| Mathematics 1.1.1 | 321 ms | 301 ms | 660 ms |

### 扫描页与大章节

在真实 VS Code 中安装 VSIX，打开一份生成的 297,773,200 字节（约 284 MiB）EPUB。单个 XHTML 包含 541 张本地 PNG，前 540 张复用相同的测试像素，末页用不同尺寸验证没有显示旧图。一次从 Quick Open 到第一张图解码用时 711 ms。测试直接跳到末页，进入并退出专注阅读，回翻一页，再返回起点逐页滚动。541 张图片全部解码，正文中同时带有 `src` 的扫描图最多 5 张。该指标统计图片元素，未测浏览器解码缓存或进程内存。

扫描章节需要简单的纯图片结构，至少 3 张本地位图。每张图都有数字宽高，宽度至少 300，高度至少为宽度的 80%，宽高各不超过 20,000。含正文、响应式图片、交互链接或固定版式的章节沿用普通渲染。单个图片资源上限为 12 MiB。扫描页序号按章内图片顺序计算，扫描图中的文字不参与全文检索。

另外，使用本地的 18 本 EPUB 回归解析与搜索，1,134 个章节均完成解析。两本书里的 358 张图片超出了普通章节的内嵌预算，逐一验证了按需读取和 ZIP 校验。真实 VS Code 中另查了三个受影响章节，358 个查看入口均可见，各章首尾两张按需插图均打开并解码。测试书籍不随扩展或仓库分发。

可使用以下命令在可用的桌面会话中复测生成的扫描样书。默认桌面测试使用体积较小的 541 页样书，验证首尾跳转及返回。

```sh
SPINE_SCAN_STRESS=1 VSCODE_EXECUTABLE=/path/to/code node --test --test-name-pattern=541-page test/integration.test.mjs
```

## 0.5.3 性能对照

在同一台 Linux x64 主机上使用 VS Code 1.106.3 和分开的用户配置，测试 Spine 0.5.3、Zovo 0.2.7 和 Office Viewer 4.2.3。使用同一生成器制作的 74.3 MiB EPUB 含 72 章，每章有一张 600 × 600 PNG。首图计时从 Quick Open 选中文件到第一张插图解码完成，每款阅读器测一次。Spine 的切章计时从点击「下一页」到目标章的图片解码完成，共切换 10 次。

| 测量 | Spine 0.5.3 | Zovo EPUB Viewer | Office Viewer |
| --- | ---: | ---: | ---: |
| 大样书首图 | 356 ms | 673 ms | 2,555 ms |
| 大样书切章中位数 | 100 ms | — | — |
| 大样书切章 P95 | 134 ms | — | — |

Office Viewer 的加载状态在 10,892 ms 时结束。首图解码和加载状态分别记录。横线表示该项未测。文件系统缓存自然保留，实际耗时会随书籍结构、硬件和缓存而变化。

Node.js 24.22.3 的引擎基准对同一 EPUB 测了 12 轮。查询 `Chapter 1` 命中 11 个段落。首批结果的中位数为 0.2 ms，P95 为 1.1 ms。完整扫描的中位数为 12.5 ms，P95 为 21.7 ms。打开归档并准备首章的中位数为 10.1 ms，P95 为 36.0 ms。 [基准脚本](../scripts/measure.mjs)

### 0.5.3 DAISY 公开样书复测

同一主机、VS Code 版本和扩展版本下复测 Basic Functionality 2.0.0、Visual Adjustments 2.0.0 和 Mathematics 1.1.1。每款阅读器对每本书各打开五次，轮换顺序，并在两次打开之间关闭标签页。下表记从 Quick Open 点选样书到封面解码的中位数。 [DAISY 样书](https://epubtest.org/test-books)

| 公开样书 | Spine 0.5.3 | Zovo EPUB Viewer | Office Viewer |
| --- | ---: | ---: | ---: |
| Basic Functionality | 313 ms | 279 ms | 653 ms |
| Visual Adjustments | 297 ms | 289 ms | 665 ms |
| Mathematics | 314 ms | 296 ms | 661 ms |

## 0.5.2 性能对照

在同一 Linux x64 主机、VS Code 1.106.3 上安装 Spine 0.5.2、Zovo 0.2.7 和 Office Viewer 4.2.3。各自使用独立配置，操作系统文件缓存自然保留。用同一生成器创建的图文 EPUB 为 74.3 MiB，共 72 章，每章包含一张 600 × 600 的 PNG。打开计时从 Quick Open 选中文件到 Webview 内首张图片解码完成。切章计时从点击「下一页」到目标章节图像解码完成，连续测 10 次。

| 测量 | Spine 0.5.2 | Zovo EPUB Viewer | Office Viewer |
| --- | ---: | ---: | ---: |
| 大样书首图 | 329 ms | 559 ms | 2,619 ms |
| 大样书切章中位数 | 100 ms | — | — |
| 大样书切章 P95 | 133 ms | — | — |

表中每款阅读器各测一轮。Office Viewer 的加载状态在 10,957 ms 时结束，首图更早解码，因此分开记录。横线表示该项未测。书籍结构、硬件、缓存与打开顺序都会影响结果。

同一生成 EPUB 的 Node.js 24.22.3 引擎基准每轮重新打开书籍，共 12 轮。查询 `Chapter 1` 命中 11 个段落，首批结果中位数为 0.2 ms、P95 为 1.1 ms，完整扫描中位数为 11.8 ms、P95 为 22.6 ms。从打开归档到首章准备完成的中位数为 9.0 ms、P95 为 34.0 ms。 [基准脚本](../scripts/measure.mjs)

阅读器接近页边时最多准备相邻的两章。单章估算不超过 4 MiB 才提前传入 Webview。较大的章节仍可在扩展宿主缓冲。切到预备章节时直接渲染，测试覆盖避免第二次宿主请求、保留原页位置与双向跨页。

在实际中文技术 EPUB 上，VS Code 1.106.3 的深、浅主题分别验证了英文标识符前增加约 1.8 px 间距，搜索高亮和可复制文字保持原样。回归样书使用项目自制内容。

### 多语言正文

自制 EPUB 覆盖 34 个 BCP 47 语言标签。通过实际阅读器打开 35 章，包括日本语的横排和竖排。逐章核对显示、跨行排版、系统剪贴板中的原始字符、搜索结果和跳转后的正文高亮。日文另外验证了两种排版下的注音搜索。

测试包括简繁中文、日文、韩文、英文、法文、德文、西班牙文、葡萄牙文、越南文、土耳其文、威尔士文、毛利文、斯瓦希里文、希腊文、俄文和乌克兰文。从右向左的样本使用阿拉伯文、希伯来文、波斯文和乌尔都文。其余样本涵盖孟加拉文、天城文、泰米尔文、泰文、老挝文、高棉文、缅甸文、埃塞俄比亚文、格鲁吉亚文、亚美尼亚文、切罗基文与加拿大原住民音节文字。

补齐系统缺少的 Noto 字体后，35 章均显示完整字形。还在系统字体未改动的环境，用内嵌字体复测了孟加拉文、高棉文、缅甸文、老挝文、切罗基文、因纽特文和乌尔都文。用于测试的字体保存在测试环境，VSIX 体积保持约 200 KiB。

### 本地书库

同一台 Linux 主机上的 103 本技术 EPUB 中，有 101 本在 160 MiB 归档限额内。101 本的 8,932 个章节均完成解析，每本都找到正文搜索结果。阅读界面交替使用深浅主题，逐本验证打开、保存书签、搜索和跳转，另外验证了 94 本的前后页切换和 66 本长页面的滚动。超出限额的两本都显示了大小提示。测试书籍保留在本机。

从归档读取到 52,784 项章内图片资源。逐一排查的 1,941 个缺图位置中，1,734 处来自单章 20 MiB 的资源预算，202 处是转制书留下的 `kindle:embed` 引用，另有 5 张 JPEG 在原归档中缺失。单章含大量图片的书受资源预算影响更明显。

### DAISY 公开样书对照

从 DAISY 下载 Basic Functionality 2.0.0、Visual Adjustments 2.0.0 和 Mathematics 1.1.1，保持原文件内容。三款扩展各在同一台 Linux 主机的独立 VS Code 1.106.3 配置中开启一次。每轮轮换样书顺序，每本打开五次，并在两次打开之间关闭标签页。从 Quick Open 点选样书到真实封面解码计时。下表为毫秒中位数。 [DAISY 样书](https://epubtest.org/test-books)

| 公开样书 | Spine 0.5.2 | Zovo EPUB Viewer | Office Viewer |
| --- | ---: | ---: | ---: |
| Basic Functionality | 314 | 285 | 624 |
| Visual Adjustments | 298 | 281 | 707 |
| Mathematics | 323 | 311 | 641 |

此处计的是启动阅读到封面解码的耗时。完整的 DAISY 无障碍评测各有独立判据。 [DAISY 评测方法](https://epubtest.org/participate)

用 W3C 的 EPUBCheck 5.4.0 验证测试输入。Visual Adjustments 和 Mathematics 样书无错误或警告。Basic Functionality 原版的导航文档报告两个 ARIA 属性校验错误，三款扩展均能打开原文件。自制大图样书加入必需的 `dcterms:modified` 元数据后无错误或警告。 [EPUBCheck](https://www.w3.org/publishing/epubcheck/)

### W3C EPUB 公开用例

从 W3C 测试目录下载四个原始 EPUB，在 VS Code 1.106.3 的独立配置中打开。所有阅读器均打开了四本书。观察实际章节 Webview 中的公式、图形、字体加载和图像解码。 [W3C EPUB 测试目录](https://w3c.github.io/epub-tests/)

| 用例 | Spine 0.5.1 | Office Viewer 4.2.3 | Zovo 0.2.7 |
| --- | --- | --- | --- |
| `cnt-mathml-support`，MathML 上标 | 显示 | 显示 | 显示 |
| `cnt-svg-embedded`，内联 SVG 图形 | 显示 | 显示 | 未观察到 SVG 图形 |
| `cnt-css-fonts_woff2`，实际加载并应用 Macondo 字体 | 应用 | 应用 | 未观察到字体生效 |
| `pub-data-urls_browsing-context`，data URL 图片 | 解码 | 解码 | 解码 |

这些是选定的显示用例。W3C 阅读系统全套测试含其他布局、音视频和阅读行为。

## 复测命令

0.5.0 的安装回归在真实 VS Code 中切换 Light Modern 与 Dark Modern，检查书页背景随编辑器主题变化时能否保留当前段落。README 的两套演示使用 896 × 640 的窗口，以 2 倍像素密度原生录制。浏览器另测了窄宽窗口、深浅主题和减少动态效果时的图片选择及显示比例。

0.4.1 的桌面回归直接从已安装扩展的详情页解码图标和演示，并检查静态图与中文文档入口。另用真实滚轮在正文双向跨页，验证向上返回时定位到上一页末尾。正文测试验证 Office Viewer 的系统字体、13 pt 和 1.6 行距方案，以及原书样式和系统已安装字体的切换。 [Office Viewer 排版设置](https://github.com/cweijan/vscode-office/blob/main/src/react/view/epub/epubConfig.ts#L10-L35)

```sh
npm ci
npm test
npx playwright-core install chromium
npm run test:ui
npm run package
node scripts/measure.mjs
```

桌面测试需要已解压或已安装的 VS Code 和可用的显示会话。Linux 可使用 Xvfb。用 `VSCODE_EXECUTABLE` 指向实际 VS Code 可执行文件，命令行包装器默认是同目录下的 `bin/code`，也可用 `VSCODE_CLI` 指定。设置 `OFFICE_VIEWER_VSIX` 可加入真实 Office Viewer 对照，`VSCODE_SERVER_CLI` 可使用另一个 VS Code CLI 在临时目录安装对照包。

设置 `ZOVO_VSIX` 可加入 Zovo 的首图解码对照。两个对照均使用同一生成器创建的大图样书。

要复跑 DAISY 对照，将三个公开 EPUB 按原始文件名放在同一目录，然后运行 `DAISY_BENCHMARK_BOOKS=/path/to/books npm run test:integration`。环境中可同时指定 `OFFICE_VIEWER_VSIX` 与 `ZOVO_VSIX` 比较三款扩展。

```sh
VSCODE_EXECUTABLE=/path/to/code npm run test:integration
```

`SPINE_PUBLIC_EPUB` 可指定额外的公共样书，`SPINE_CAPTURE` 可保存桌面截图。用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 可复用现有 Chromium。

首发范围为无 DRM 的 EPUB 2 和 EPUB 3、章节滚动、单页固定版式，归档限额为 160 MiB。阅读进度按章节顺序估算，续读使用段落锚点。Windows 和 macOS 的桌面体验待独立验证。
