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
    sitemap: { hostname: "https://deepeval-wiki.vercel.app" },
    mermaid: {
      themeVariables: {
        fontFamily: '"Geist Variable", "Noto Sans SC", sans-serif',
        primaryColor: "#ffffff",
        primaryTextColor: "#333333",
        primaryBorderColor: "#bdbdbd",
        lineColor: "#8a8a8a",
        secondaryColor: "#f2f1f0",
        tertiaryColor: "#f8f7f6",
        background: "#f2f1f0",
        mainBkg: "#ffffff",
        nodeBorder: "#bdbdbd",
        clusterBkg: "#f8f7f6",
        clusterBorder: "#d4d4d4",
        edgeLabelBackground: "#f2f1f0",
        textColor: "#333333",
        actorBkg: "#ffffff",
        actorBorder: "#bdbdbd",
        actorTextColor: "#333333",
        signalColor: "#666666",
        signalTextColor: "#333333",
        labelBoxBkgColor: "#ffffff",
        labelBoxBorderColor: "#bdbdbd",
        labelTextColor: "#333333",
        noteBkgColor: "#f8f7f6",
        noteBorderColor: "#d4d4d4",
        noteTextColor: "#333333",
      },
    },
    themeConfig: {
      siteTitle: "DeepWiki",
      nav: [],
      sidebar: wikiSidebar,
      socialLinks: [],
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
      externalLinkIcon: false,
    },
    markdown: {
      lineNumbers: true,
      theme: { light: "github-light", dark: "github-dark" },
    },
    head: [
      ["link", { rel: "icon", href: "/logo.svg", type: "image/svg+xml" }],
      ["meta", { name: "theme-color", content: "#f8f7f6" }],
      ["meta", { name: "color-scheme", content: "light dark" }],
    ],
  }),
);
