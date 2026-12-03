# Marketplace 发布准备

开发包使用 `spine-local.spine-epub-reader`，版本见 `package.json`，源码使用 MIT 协议。Marketplace 上的扩展 ID 来自发布者 ID 和扩展名，正式发布前先确定由哪个发布者持有。 [Microsoft 发布文档](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

## 构建与打包

开发环境使用 Node.js 22 或更新版本。正式打包时，将 `package.json` 中的 `publisher` 设为已有的 Marketplace 发布者 ID。将 `repository` 指向实际发布的 GitHub 或 GitLab 仓库，并确保默认分支已包含双语 README 和截图。VSCE 可在市场版打包时把这些相对链接转换成可访问的仓库 URL。

```sh
npm ci
npm test
npm run test:ui
npm run package
```

上述脚本根据 `package.json` 的 `repository` 将 README 的 Markdown 相对链接转换为仓库链接。README 的 HTML 图片和跨语言导航使用公开 HTTPS 地址，安装 VSIX 后也可在 VS Code 的扩展详情页加载演示。

VSIX 包内有阅读器、元数据、双语 README、图标、许可证和第三方声明。README 的动图和静态图由 GitHub 提供。用干净的 VS Code 用户配置安装最终 VSIX，并检查扩展 ID、版本、详情页图片和 EPUB 的默认编辑器设置。

## 上传

发布者可在 Marketplace 管理页上传 VSIX。CI 自动发布可使用 Microsoft Entra 联合身份。Azure DevOps 全局 PAT 将在 2026 年 12 月 1 日停用。 [Marketplace 管理页](https://marketplace.visualstudio.com/manage) · [发布认证文档](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#secure-automated-publishing-to-visual-studio-marketplace)
