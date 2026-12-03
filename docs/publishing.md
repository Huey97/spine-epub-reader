# 发布到 Visual Studio Marketplace

## 创建发布者

1. 用 Microsoft 账号登录 Marketplace 管理页，选择 **Create publisher**。
2. 选择唯一的 Publisher ID 和对外显示的名称。当前 VSIX 使用 `spine-local.spine-epub-reader`。如果能注册并持有 `spine-local`，现有安装可沿用扩展 ID。使用其他 ID 时，先修改 `package.json` 的 `publisher`。VS Code 会将新 ID 视为另一款扩展。
3. 在同一 Publisher 下管理后续版本。每次更新沿用扩展名并提高 `package.json` 中的版本号。

[Marketplace 管理页](https://marketplace.visualstudio.com/manage) · [Microsoft 发布文档](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

## 构建与打包

开发环境使用 Node.js 22.2 或更新版本。确保默认分支上的 README 和图片能通过公开 HTTPS 访问，再运行打包和回归检查。

```sh
npm ci
npm test
npx playwright-core install chromium
npm run test:ui
npm run package
```

上述脚本根据 `package.json` 的 `repository` 将 README 的 Markdown 相对链接转换为仓库链接。README 的 HTML 图片和跨语言导航使用公开 HTTPS 地址，安装 VSIX 后也可在 VS Code 的扩展详情页加载演示。

VSIX 包内有阅读器、元数据、六种语言的指南、PNG 图标、MIT 许可证和第三方声明。README 的动图和静态图由 GitHub 提供。用干净的 VS Code 用户配置安装最终 VSIX，并检查扩展 ID、版本、详情页图片和 EPUB 的默认编辑器设置。

## 上传

在 Marketplace 管理页选中发布者，选择 **New extension → Visual Studio Code**，上传 `release/` 中已测试的 VSIX。等待页面上的验证完成。从一个干净的 VS Code 配置搜索 **Spine EPUB Reader**，检查发布者和版本后安装。

后续可为 GitHub Actions 配置 Marketplace **Trusted Publishing**。在发布者管理页填写仓库所有者 `Huey97`、仓库 `spine-epub-reader` 和发布工作流文件名。构建和桌面验收通过后，使用 `vsce publish --oidc` 发布。GitHub Releases 可并行保留独立 VSIX 下载。 [Marketplace Trusted Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#publish-with-github-actions-and-trusted-publishing)
