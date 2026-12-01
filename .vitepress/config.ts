import { defineConfig } from "vitepress";
import { withMermaid } from "vitepress-plugin-mermaid";
import { wikiSidebar } from "./wiki-nav";

const repository = process.env.GITHUB_REPOSITORY ?? "nolaurence/deepeval-wiki";
const isGitHubActions = process.env.GITHUB_ACTIONS === "true";
const base = isGitHubActions ? `/${repository.split("/")[1]}/` : "/";

export default withMermaid(
  defineConfig({
    lang: "zh-CN",
    title: "DeepEval 中文 Wiki",
    description: "DeepEval 源码架构、评估引擎、指标体系与工程化中文文档",
    base,
    outDir: ".vitepress/dist",
    cacheDir: ".vitepress/cache",
    cleanUrls: false,
    ignoreDeadLinks: false,
    lastUpdated: true,
    themeConfig: {
      logo: "/logo.svg",
      nav: [
        { text: "Wiki 首页", link: "/" },
        { text: "项目概览", link: "/01_overview.html" },
        { text: "快速开始", link: "/03_getting-started.html" },
        { text: "GitHub", link: `https://github.com/${repository}` },
      ],
      sidebar: wikiSidebar,
      socialLinks: [
        { icon: "github", link: `https://github.com/${repository}` },
      ],
      search: {
        provider: "local",
        options: {
          locales: {
            "zh-CN": {
              translations: {
                button: {
                  buttonText: "搜索文档",
                  buttonAriaLabel: "搜索文档",
                },
                modal: {
                  noResultsText: "没有找到相关结果",
                  resetButtonTitle: "清除搜索",
                  footer: {
                    selectText: "选择",
                    navigateText: "切换",
                    closeText: "关闭",
                  },
                },
              },
            },
          },
        },
      },
      outline: { label: "本页目录", level: [2, 3] },
      docFooter: { prev: "上一篇", next: "下一篇" },
      darkModeSwitchLabel: "外观",
      lightModeSwitchTitle: "切换到浅色模式",
      darkModeSwitchTitle: "切换到深色模式",
      returnToTopLabel: "返回顶部",
      sidebarMenuLabel: "菜单",
      externalLinkIcon: true,
    },
    markdown: {
      lineNumbers: true,
      theme: { light: "github-light", dark: "github-dark" },
    },
    head: [
      ["meta", { name: "theme-color", content: "#7c3aed" }],
      ["meta", { name: "color-scheme", content: "light dark" }],
    ],
  }),
);
