# DeepEval Wiki 网页站

这是可独立发布的 DeepEval 中文 Wiki 站点。`content/` 是 Markdown 内容源；同步脚本会把页面、目录和 Wiki 链接适配到网页结构，章节页面输出到站点根目录。

## 本地开发

```bash
cd docs-wiki
npm install
npm run docs:dev
```

默认地址为 `http://localhost:5173/`。

## 构建

```bash
npm run docs:build
npm run docs:preview
```

静态产物输出到 `./.vitepress/dist/`，入口为 `http://localhost:4173/`。

## 更新内容

1. 使用 `wiki` 技能或直接更新 `content/*.md` 与 `content/toc.yaml`。同步脚本会把相关源码文件卡片移到页面标题之后，并将 Markdown 章节链接转换为 `.html`。
2. 运行 `npm run sync`，再运行开发或构建命令。
3. 提交 `content/`、主题和配置文件，不要提交同步生成的章节 Markdown、`index.md`、`wiki-index.md`、`toc.yaml`、`.vitepress/wiki-nav.generated.ts` 与 `.vitepress/dist/`。

导航由 `content/toc.yaml` 自动生成。同步过程仅转换网页展示所需的 Wiki 链接，不修改原始 Markdown。

自定义主题位于 `.vitepress/theme/`，参照 Cognition DeepWiki 的页面布局，使用暖白背景、Geist 字体、浅色三栏导航、灰色选中态和紧凑的源码卡片。页面同时适配深色模式与移动端。

## 发布到 GitHub Pages

1. 将本目录作为独立仓库推送到 GitHub。
2. 在仓库 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**。
3. 推送 `.github/workflows/deploy.yml` 所在分支后，工作流会自动安装依赖、同步内容、构建并部署。

工作流根据仓库名自动配置 GitHub Pages 的 `base` 路径。例如仓库名为 `deepeval-wiki`，部署地址为：

```text
https://<用户名>.github.io/deepeval-wiki/
```

也可以把构建产物 `.vitepress/dist/` 部署到 Vercel、Netlify 或任意静态服务器。

### Vercel

导入仓库时保持默认设置即可。`vercel.json` 会指定：

- 安装命令：`npm ci`
- 构建命令：`npm run sync && npm run docs:build`
- 输出目录：`.vitepress/dist`

如果 Vercel 项目是在配置文件添加前创建的，请在 **Settings → Build and Deployment** 中把 Output Directory 改为 `.vitepress/dist`，然后重新部署。
