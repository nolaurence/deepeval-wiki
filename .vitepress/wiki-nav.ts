import type { DefaultTheme } from "vitepress";

export const wikiSidebar: DefaultTheme.SidebarItem[] = [
  { text: "Wiki 首页", link: "/" },
  { text: "文档导航", link: "/wiki-index.html" },
  {
          text: "开始使用",
          collapsed: false,
          items: [
          { text: "项目概览", link: "/01_overview.html" },
          { text: "系统架构", link: "/02_architecture.html" },
          { text: "安装与快速开始", link: "/03_getting-started.html" }
          ]
        },
        {
          text: "核心机制",
          collapsed: false,
          items: [
          { text: "评估执行引擎", link: "/04_evaluation-engine.html" },
          { text: "指标体系", link: "/05_metrics.html" },
          { text: "测试用例与结果模型", link: "/06_test-case-and-results.html" }
          ]
        },
        {
          text: "集成与数据",
          collapsed: false,
          items: [
          { text: "追踪与可观测性", link: "/07_tracing.html" },
          { text: "框架集成", link: "/08_integrations.html" },
          { text: "配置与命令行", link: "/09_config-and-cli.html" },
          { text: "数据集与合成", link: "/10_datasets-and-synthesis.html" }
          ]
        },
        {
          text: "工程化",
          collapsed: false,
          items: [
          { text: "工程化与扩展", link: "/11_engineering.html" }
          ]
        }
];
