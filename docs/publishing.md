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

上述脚本生成保留相对链接的本地 VSIX。正式发布包从同一源码和仓库信息生成。将 `main` 换成实际的 GitHub 分支名，例如在 README 和截图已发布后运行以下命令。

```sh
npx vsce package --no-dependencies --githubBranch main -o release/
```

VSIX 包内有阅读器、元数据、双语 README、截图、图标、许可证和第三方声明。用干净的 VS Code 用户配置安装最终 VSIX，并检查扩展 ID、版本以及 EPUB 的默认编辑器设置。

## 上传

发布者可在 Marketplace 管理页上传 VSIX。CI 自动发布可使用 Microsoft Entra 联合身份。Azure DevOps 全局 PAT 将在 2026 年 12 月 1 日停用。 [Marketplace 管理页](https://marketplace.visualstudio.com/manage) · [发布认证文档](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#secure-automated-publishing-to-visual-studio-marketplace)
