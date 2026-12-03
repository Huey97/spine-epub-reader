# 发布到 Visual Studio Marketplace

## 创建发布者

1. 用 Microsoft 账号登录 Marketplace 管理页，选择 **Create publisher**。
2. 选择唯一的 Publisher ID 和对外显示的名称。当前 VSIX 使用 `spine-local.spine-epub-reader`。如果能注册并持有 `spine-local`，现有安装可沿用扩展 ID。使用其他 ID 时，先修改 `package.json` 的 `publisher`。VS Code 会将新 ID 视为另一款扩展。
3. 在同一 Publisher 下管理后续版本。每次更新沿用扩展名并提高 `package.json` 中的版本号。

[Marketplace 管理页](https://marketplace.visualstudio.com/manage) · [Microsoft 发布文档](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

### Create Publisher 表单填写示例

| 页面字段 | 填写内容 |
| --- | --- |
| **Name** | `Huey97`。这是读者看到的发布者名称。 |
| **ID** | `spine-local`。若页面接受，创建后扩展标识为 `spine-local.spine-epub-reader`。Publisher ID 创建后固定。 |
| **Description** | `Maintainer of Spine EPUB Reader, a lightweight VS Code extension for reading technical EPUBs.` |
| **Logo** | 上传仓库里的 [media/icon.png](../media/icon.png)，尺寸为 128 × 128。 |
| **Company website** | 可填 `https://github.com/Huey97/spine-epub-reader`，也可留空。 |
| **Support** | `https://github.com/Huey97/spine-epub-reader/issues` |
| **Source code repository** | `https://github.com/Huey97/spine-epub-reader` |
| **Verified domain** | 留空。有自己能验证所有权的域名时再填写。 |
| **LinkedIn** 和 **Twitter** | 可留空。 |

确认 **Name** 和 **ID** 后，点击 **Create**。如果 Marketplace 提示 ID 已被占用，改用一个可用的 ID，并在上传之前同步修改 VSIX 的发布者标识。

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

### 通过 GitHub Actions 发布

在 Marketplace 的 Publisher 管理页创建 **Trusted Publishing** 策略。Repository owner 填 `Huey97`，Repository 填 `spine-epub-reader`，Workflow 填 `publish-marketplace.yml`，Environment 留空。

当 `vX.Y.Z` 的 GitHub Release 已包含验收通过的 VSIX 时，将 `marketplace-vX.Y.Z` 标签指向同一版源码并推送。工作流从 GitHub Releases 获取 VSIX，核对 SHA-256、扩展 ID 和版本，再通过 OIDC 上传同一个包。 [Marketplace Trusted Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#publish-with-github-actions-and-trusted-publishing)

### 换电脑后由 AI 继续发布

新电脑用自己的 GitHub SSH 公钥或 GitHub 登录授权访问仓库。克隆后让 AI 读取本页和两个发布工作流。Marketplace 的 Trusted Publishing 策略绑定的是 GitHub 仓库和工作流，继续使用 `spine-local` 发布者时可沿用。

```sh
git clone git@github.com:Huey97/spine-epub-reader.git
cd spine-epub-reader
git config user.name "Huey97"
git config user.email "huey97@github.com"
npm ci
```

可以直接请 AI 发布一个新版本。让它确认版本号与测试、推送 `vX.Y.Z`、等待 GitHub Release 里的 VSIX 可下载，再推送同一提交的 `marketplace-vX.Y.Z`。最后核对 Marketplace 上的版本号和扩展 ID。两个标签分别触发验收打包和 Marketplace 上传。
