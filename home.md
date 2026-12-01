---
layout: home
hero:
  name: DeepEval 中文 Wiki
  text: 从源码理解大模型评估框架
  tagline: 架构、指标、执行引擎、追踪与工程化，一站式中文文档
  image:
    src: /logo.svg
    alt: DeepEval Wiki
  actions:
    - theme: brand
      text: 开始阅读
      link: /01_overview.html
    - theme: alt
      text: 快速开始
      link: /03_getting-started.html
features:
  - title: 源码级依据
    details: 所有关键结论附固定提交的源码行号引用，便于核对和深入阅读。
    icon: 📚
  - title: 完整知识体系
    details: 11 个章节覆盖评估引擎、指标体系、测试模型、追踪、集成与工程化。
    icon: 🧭
  - title: 中文与可视化
    details: 全中文内容、Mermaid 架构图、本地搜索和深浅色主题。
    icon: 🎨
---

## 全部章节

| 章节 | 内容 |
|------|------|
| [01 · 项目概览](/01_overview.html) | 项目定位、能力矩阵与核心概念 |
| [02 · 系统架构](/02_architecture.html) | 模块分层、公共 API 与执行模型 |
| [03 · 安装与快速开始](/03_getting-started.html) | 安装、凭据、最小示例与 CLI |
| [04 · 评估执行引擎](/04_evaluation-engine.html) | `evaluate`、`assert_test`、同步异步与缓存 |
| [05 · 指标体系](/05_metrics.html) | 指标基类、LLM-as-a-Judge 与自定义指标 |
| [06 · 测试用例与结果模型](/06_test-case-and-results.html) | 单轮与多轮用例、结果判定和持久化 |
| [07 · 追踪与可观测性](/07_tracing.html) | Trace、Span 与 OpenTelemetry 桥接 |
| [08 · 框架集成](/08_integrations.html) | OpenInference 自动插桩与回调型集成 |
| [09 · 配置与命令行](/09_config-and-cli.html) | Settings、环境变量、CLI 与 pytest |
| [10 · 数据集与合成](/10_datasets-and-synthesis.html) | `Golden`、期望驱动评估与数据合成 |
| [11 · 工程化与扩展](/11_engineering.html) | 红队、模拟器、优化器、TypeScript 与发布 |

## 内容维护

原始内容位于 [`docs/wiki`](https://github.com/confident-ai/deepeval/tree/master/docs/wiki)，网页由 VitePress 自动同步生成。源码基线为 [`1257139`](https://github.com/confident-ai/deepeval/commit/125713992704a3c556166c72aae71298326a30e8)。

完整目录见 [文档导航](/wiki-index.html)，结构与图表校验见 [校验报告](/_reports/SUMMARY.html)。
