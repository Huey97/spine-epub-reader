<p align="center"><img src="media/icon.png" width="52" height="52" alt=""></p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  在 VS Code 里阅读 EPUB，支持全文搜索、脚注预览与书签。
</p>

<p align="center">
  <a href="#安装">安装</a> · <a href="#阅读">阅读</a> ·
  <a href="#开发">开发</a> · <a href="README.md" lang="en">English</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/reader.png">
    <img src="docs/reader-demo.webp" width="960" alt="Spine 在 VS Code 中预览脚注、搜索段落并保存书签的演示">
  </picture>
</p>

<p align="center"><sub>VS Code 实录，展示脚注预览、全文查找和书签。 <a href="docs/reader.png">查看静态图</a></sub></p>

## 安装

用 Node.js **22.2+** 构建安装包，再装入使用 Node.js 扩展宿主的 **VS Code 1.106+**。

```sh
git clone https://github.com/Huey97/spine-epub-reader.git
cd spine-epub-reader
npm ci
npm run package
```

在命令面板运行 **从 VSIX 安装扩展…**（**Extensions: Install from VSIX…**），选择 `release/` 中的安装包。安装后在文件树打开 `.epub`，或运行 **Spine EPUB Reader: 打开 EPUB…**。

如果 EPUB 默认由其他扩展打开，可以在文件树右键选择 **使用 Spine EPUB Reader 打开**，也可以在已打开的标签页中选择 **重新打开编辑器的方式 → Spine EPUB Reader**。将以下条目加入 VS Code 设置，即可让 Spine 默认打开 EPUB。

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## 阅读

- **快速定位段落。** 通过分层目录浏览全书，也可以搜索正文。跟随链接或选择搜索结果后，返回按钮可带你回到原来的段落。
- **就地查看注释和保存书签。** 标注的脚注可以在正文上方预览。每本书支持 100 个书签，重开书籍时从上次阅读的段落继续。
- **看清代码和插图。** 长代码块和表格可横向滚动，支持选择正文、显示内嵌图片和字体，以及 SVG 和 MathML。可以保留原书样式，也可调整主题、字体、字号与行距。

| 操作 | 快捷键 |
| --- | --- |
| 搜索全书 | **Ctrl+F** 或 **Cmd+F** |
| 上一章或下一章 | 焦点在正文时按 **左方向键** 或 **右方向键**，遵循书籍阅读方向 |
| 关闭当前脚注、排版面板或侧栏 | **Esc** |

Spine 先读取书籍索引，再按需加载章节和资源。支持不超过 **160 MiB** 的**无 DRM EPUB 2 和 EPUB 3**，可按章滚动，基础单页固定版式可缩放。分页、固定双页版式、音视频和媒体叠加超出当前版本的范围。

EPUB 以只读方式打开。阅读进度、书签和排版偏好由 VS Code 扩展宿主保存在本地。扩展会阻止书内脚本和远程嵌入资源，点击外部 HTTP 或 HTTPS 链接会在浏览器打开。扩展没有遥测。

## 开发

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

运行 `npm test` 测试解析器和扩展宿主。Webview 测试需要先运行 `npx playwright-core install chromium`，再运行 `npm run test:ui`。

- [测试与性能数据](docs/testing.md)
- [EPUB 阅读器调研](docs/research.md)
- [Marketplace 发布说明](docs/publishing.md)

反馈排版问题时，请提供操作系统、VS Code 版本、复现步骤和可公开分享的 EPUB。测试书籍由 `test/fixtures.mjs` 生成。[提交 Issue](https://github.com/Huey97/spine-epub-reader/issues)

[MIT 许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
