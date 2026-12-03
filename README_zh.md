<p align="center">
  <img src="media/icon.png" width="80" height="80" alt="Spine 书籍图标">
</p>

<h1 align="center">Spine EPUB Reader</h1>

<p align="center">
  在 Visual Studio Code 里阅读 EPUB，按需加载章节，舒适阅读技术书籍，进度保存在本地。
</p>

<p align="center">
  <a href="#快速开始"><img src="https://img.shields.io/badge/VS%20Code-1.106%2B-286e63" alt="VS Code 1.106 或更高版本"></a>
  <a href="#兼容性"><img src="https://img.shields.io/badge/EPUB-2%20%26%203-286e63" alt="EPUB 2 和 EPUB 3"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-286e63" alt="MIT 许可证"></a>
</p>

<p align="center">
  <a href="#快速开始">快速开始</a> ·
  <a href="#功能">功能</a> ·
  <a href="#开发">开发</a> ·
  <a href="README.md" lang="en">English</a>
</p>

<p align="center">
  <a href="docs/reader.png">
    <img src="docs/reader.png" width="740" alt="Spine 在 VS Code 中展示分层目录、正文、插图、代码块和表格">
  </a>
</p>

## 快速开始

Spine 需要 **VS Code 1.106 或更高版本**及 Node.js 扩展宿主。请使用 Node.js 22.2 或更高版本构建安装包。

```sh
git clone https://github.com/Huey97/spine-epub-reader.git
cd spine-epub-reader
npm ci
npm run package
```

1. 在命令面板运行 **从 VSIX 安装扩展…**（**Extensions: Install from VSIX…**），选择 `release/` 中的 `.vsix`。
2. 在文件树中打开 `.epub`，或运行 **Spine EPUB Reader: 打开 EPUB…**。
3. 如果已有其他 EPUB 扩展，右键单击文件并选择 **使用 Spine EPUB Reader 打开**。也可以在已打开的标签页中选择 **重新打开编辑器的方式 → Spine EPUB Reader**。

要将 Spine 设为默认 EPUB 阅读器，请在 VS Code 设置中加入以下条目。

```json
{
  "workbench.editorAssociations": {
    "*.epub": "spine-epub.reader"
  }
}
```

## 功能

| 阅读需求 | 对应功能 |
| --- | --- |
| 快速打开和切章 | 先读取书籍索引，阅读时再加载对应章节和内嵌资源。 |
| 看清技术内容 | 正文可选中，长代码和表格可横向滚动，支持行内 SVG、MathML、内嵌图片和字体。 |
| 快速找到一段文字 | 支持 EPUB 3 或 EPUB 2 NCX 分层目录、全文搜索和跳转后的返回按钮。 |
| 查看注释并保留阅读位置 | 脚注弹窗沿用当前主题和排版。选择 **在章节中打开** 可查看上下文。 |
| 接续上次阅读 | 跨会话恢复到最后阅读的段落。选择 **为当前位置添加书签**，每本书最多保存 100 处。 |
| 按屏幕和偏好调整排版 | 切换主题、字体、字号及行距，可选择是否保留可重排页面的原书排版。单页固定版式支持缩放。 |

### 键盘快捷键

| 操作 | 快捷键 |
| --- | --- |
| 上一章或下一章 | 焦点在正文时按 **左方向键** 或 **右方向键**，遵循书籍阅读方向 |
| 搜索全书 | **Ctrl+F** 或 **Cmd+F** |
| 关闭脚注、排版面板或侧栏 | **Esc** |

## 兼容性

Spine 可打开最大 **160 MiB** 的无 DRM EPUB 2 和 EPUB 3 归档，支持按章滚动和基础单页固定版式。分页阅读、固定双页版式、音视频和媒体叠加超出当前版本的范围。

EPUB 以只读方式打开。阅读进度、书签和排版偏好由 VS Code 扩展宿主保存在本地。Spine 没有遥测，会阻止书内脚本和远程嵌入资源。点击外部 HTTP 或 HTTPS 链接时会在浏览器中打开。

## 开发

```sh
npm ci
npm run build
code --extensionDevelopmentPath="$PWD"
```

| 任务 | 命令 |
| --- | --- |
| 检查类型、构建并运行解析与宿主测试 | `npm test` |
| 安装 Webview 测试所用的 Chromium | `npx playwright-core install chromium` |
| 运行 Webview 测试 | `npm run test:ui` |
| 构建 VSIX 安装包 | `npm run package` |

- [测试与性能数据](docs/testing.md)
- [EPUB 阅读器调研](docs/research.md)
- [Marketplace 发布说明](docs/publishing.md)

## 贡献

反馈排版或导航问题时，请提供操作系统、VS Code 版本、复现步骤和可公开分享的小型 EPUB。项目使用 `test/fixtures.mjs` 生成测试书籍。[提交 Issue](https://github.com/Huey97/spine-epub-reader/issues)

## 开源许可

Spine 使用 [MIT 许可证](LICENSE)。打包的依赖及其许可证见[第三方声明](THIRD_PARTY_NOTICES.md)。
