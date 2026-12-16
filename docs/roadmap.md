# Reading technical books beside code

[简体中文](#在代码旁读技术书) · [Test results](testing.md) · [Share a use case](https://github.com/Huey97/spine-epub-reader/issues/new/choose)

A developer follows a reference from a chapter, compares several examples, pastes one into a scratch file and returns to the paragraph that raised the question. This is the task we use to decide what belongs in Spine. The next person might be studying a translation or collecting excerpts for a design review. Both need to keep their place and be able to check the source.

## Decisions for 0.7.0

A reader has stopped on a word in chapter three. Did the author explain it earlier? We want the cost of checking to be low enough that the reader can answer that question without even leaving the page.

| Reader intent | Design decision | Check |
| --- | --- | --- |
| Start reading | Open with the sidebar closed and a language-aware reading style. Keep existing preferences. | A first visit goes straight to the book. A restored tab keeps its sidebar and position. |
| Check a term | Offer Look back on short selections. A deliberate click starts the lookup. Show up to three earlier passages. | Copying and saving do not trigger a search. Text after the selection stays hidden until Later is chosen. |
| Follow the argument | Keep the selection boundaries in the tab’s return history. | Visit the source, change text size, then return to the second occurrence of a repeated word. |
| Switch between reading and coding | Keep scrolling as the default. In Pages, base the number of columns on available width after zoom. | Follow a search match from two pages to one and back to scrolling, including after a reload. |
| Take notes | Put edition details inside Contents. Open bookmarks as an unsaved Markdown document. | No document opens until the reader asks. No file is written automatically. |
| Read beside code | Show the actual page while adjusting type. Keep typography available in focus mode. | Test an editor 320 pixels wide, a short split, eight host themes, keyboard navigation and 200% zoom. |

The text on the card is a quotation. A match can be an example, a heading or a definition. The reader decides whether to open it. We avoid a full-book index at startup and share the existing bounded passage cache with book search.

## Decisions for 0.6.0

| Where readers lose time | What changed | What we verify |
| --- | --- | --- |
| Dragging across a long SQL example in a split editor | One copy button for the whole preformatted block | Tabs, blank lines, inline spans, explicit breaks, mixed scripts and horizontal scroll position |
| Remembering why a passage mattered | Save the selected text with a bookmark, or copy it directly as Markdown | No bookmark on copy. Book and chapter travel with the text. An excerpt containing Markdown stays literal. |
| Finding the same sentence after resizing or reopening | Resolve both selection boundaries inside chapter blocks and check the text before highlighting | Select the second identical phrase, reopen the book and confirm the correct occurrence. Fall back to the saved position if the quote no longer matches. |
| Losing the starting point after dozens of search results | A sequence of results from one query shares one return position | More than 32 steps, both directions, then one click back |

Seven of 18 local technical books contained preformatted blocks. Of 2,331 such blocks in their source documents, 1,403 had no nested `code` element. This small sample informed the choice of `pre` as the boundary. It does not establish coverage across publishers. Readers can still select ordinary paragraphs and table text manually.

Only an explicit save stores an excerpt. A saved excerpt counts toward the existing 100 bookmarks per book. A limit of 2,000 Unicode code points keeps saved text bounded. Spine leaves pasted code, the source EPUB and workspace files under the reader’s control. No background clipboard reads, code execution, accounts or telemetry.

## What to test next

These are candidates in priority order. Feedback and reproducible examples determine scope.

| Stage | Question | Evidence needed before shipping |
| --- | --- | --- |
| 0.7.x | Can we make very long examples easier to inspect in narrow splits? | Try temporary wrapping on one block at 392 and 468 px. Verify that turning it off restores horizontal position and that copies remain identical. Test layouts with hundreds of examples. |
| 0.8 | Can readers find a saved excerpt in a long reference book? | Test local filtering by chapter and text against 100 mixed bookmarks. Preserve focus, selected occurrence and export order. Check the Japanese, Korean, French and German controls with native readers before extending the interface. |
| Later | Can a note reopen the passage without disclosing a local file path? | Prototype a local reference. A moved book, a changed edition or two similar passages must prompt for a choice or fail clearly. No automatic file writes or command links. |

Run the same tasks in light, dark and high contrast, using the keyboard and mouse. Keep a scan-only book, a fixed page, vertical Japanese, RTL paragraphs and a repeated chapter in the regression set. Compare cold opening, chapter changes and VSIX size on the same setup. Investigate any repeatable slowdown before adding another control. Keep the VSIX below 255 KiB as a design target.

## 在代码旁读技术书

我们优先解决一个反复出现的任务。读者在某一段遇到疑问，跨章比较多个示例，把有用的片段带到编辑器或笔记里，再准确回到提出问题的那一段。写程序的人要保留缩进，做笔记的人要保留出处，两者都需要在书中核对原文。

### 0.7.0 的取舍

读者在第三章读到一个词，想确认作者之前是怎么解释的。看一眼原文就够时，让当前这页留在眼前。需要追溯上下文时，让读者知道随时可以回到原句。

| 读者的意图 | 设计取舍 | 验收 |
| --- | --- | --- |
| 打开就读 | 默认收起侧栏，按正文语言选择阅读体，保留升级前已保存的偏好 | 首次打开直达正文，恢复标签页时保留原侧栏和阅读位置 |
| 确认一个术语 | 短选区提供「看前文」，主动点击后才查，最多展示三处原文 | 复制和摘录不会发起查找，只有点击「后文」才查看后续段落 |
| 追溯原文 | 在当前标签页的返回记录中暂存选区两端的位置 | 打开出处后改变字号，仍能返回同段第二次出现的那个词 |
| 在通读和查阅间切换 | 保持默认滚动。翻页时，按缩放后的可用宽度决定显示一页还是两页 | 从双页切换到单页、重新加载并切回滚动后，搜索命中的段落仍在眼前 |
| 整理笔记 | 在目录里核对版本信息，书签和摘录可在新的 Markdown 标签页打开 | 读者主动打开才创建未保存的文档，不自动写入文件 |
| 边写代码边读书 | 调整排版时直接看当前这一页，专注阅读也能调整 | 检查 320 像素宽、极矮分屏、8 种宿主主题、键盘导航与 200% 缩放 |

卡片引用原书，可能是例子、标题或定义。是否打开出处由读者决定。开书时无需建立全书索引，回查和全书搜索共用有容量上限的段落缓存。

### 0.6.0 的取舍

- **先把示例复制完整。** 本地 18 本技术书有 7 本使用预格式化文本。源文件中共有 2,331 个 `pre`，其中 1,403 个没有嵌套 `code`。因此按整个 `pre` 提供复制，保留制表符、空行和显式换行。这个样本不能代表所有出版社。普通段落和表格仍可手动选取。
- **位置和摘录放在一起。** 选中文字后可以存入书签，也可以直接复制带书名、章节的 Markdown。复制不会新增书签。每本书的 100 个名额由书签和摘录共用，单条摘录最多 2,000 个 Unicode 码点。书中自带的 Markdown 标记按原文处理。
- **保证能核对原文。** 在段内记录选区两端的文字偏移。重新打开时先验证原文，再高亮对应位置。匹配失败时回到保存的位置。用同段内重复两次的短句验证能否回到第二处。
- **查完能回去。** 同一查询连续看多个结果只保存一次起点。正向、反向累计浏览超过 32 次，一次返回即可回到原处。

只有主动保存才会存储摘录。阅读器不会在后台读取剪贴板、执行示例、修改原书或写入工作区。无需账号，不收集遥测。

### 后续优先级与验收

以下是待验证的方向，范围会根据反馈和可复现的样例调整。

| 阶段 | 希望解决的问题 | 验收方法 |
| --- | --- | --- |
| 0.7.x | 分屏阅读超长代码 | 在 392 和 468 像素宽的分屏试验单个代码块临时折行。关闭时还原横向位置，复制结果逐字一致。加入单章数百个示例的压力测试。 |
| 0.8 | 书签多了以后找不到摘录 | 用 100 条混合书签验证按章节和原文筛选，保持焦点、选中的同名片段和导出顺序。请母语读者验证日、韩、法、德语操作文案后再扩展界面语言。 |
| 后续 | 从笔记安全地回到原书 | 试验不泄露本地路径的引用。移动文件、版本变更或匹配多处时提示选择，无法确定时明确说明。避免自动写文件和命令链接。 |

每次复测覆盖明暗主题、高对比度、鼠标和键盘，保留扫描书、固定版式、日文竖排、从右到左的段落和重复章节。使用相同环境比较首屏、切章和包体，先排查可复现的性能回退。VSIX 体积目标为 255 KiB 以内。
