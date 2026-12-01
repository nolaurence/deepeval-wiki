# DeepEval 中文 Wiki

DeepEval 是面向大语言模型应用、智能体与多轮对话的开源评估框架。本 Wiki 从源码出发，解释它的架构、评估引擎、指标体系、追踪与工程化实现。

> **源码基线**：`confident-ai/deepeval@1257139` · **包版本**：4.3.6 · **更新日期**：2026-11-26

## 开始阅读

| 章节 | 内容 |
|------|------|
| [01 · 项目概览](/01_overview.html) | 项目定位、能力矩阵、核心概念与阅读路线 |
| [02 · 系统架构](/02_architecture.html) | 分层架构、公共 API、执行模型与模块边界 |
| [03 · 安装与快速开始](/03_getting-started.html) | 安装、模型凭据、最小评估示例与 CLI |
| [04 · 评估执行引擎](/04_evaluation-engine.html) | `evaluate`、`assert_test`、同步异步执行、轨迹评估与缓存 |
| [05 · 指标体系](/05_metrics.html) | 指标基类、内置指标分类、LLM-as-a-Judge 与自定义指标 |
| [06 · 测试用例与结果模型](/06_test-case-and-results.html) | 单轮与多轮用例、结果判定、`TestRun` 与持久化 |
| [07 · 追踪与可观测性](/07_tracing.html) | Trace、Span、OpenTelemetry 桥接与追踪上下文 |
| [08 · 框架集成](/08_integrations.html) | OpenInference 自动插桩、回调型集成与框架矩阵 |
| [09 · 配置与命令行](/09_config-and-cli.html) | Settings、环境变量、CLI 命令与 pytest 插件 |
| [10 · 数据集与合成](/10_datasets-and-synthesis.html) | `EvaluationDataset`、`Golden`、期望驱动评估与数据合成 |
| [11 · 工程化与扩展](/11_engineering.html) | 红队、模拟器、提示词优化、TypeScript、测试与发布 |

## 推荐阅读路线

- **新用户**：[项目概览](/01_overview.html) → [安装与快速开始](/03_getting-started.html) → [评估执行引擎](/04_evaluation-engine.html)
- **扩展指标**：[指标体系](/05_metrics.html) → [测试用例与结果模型](/06_test-case-and-results.html)
- **接入智能体**：[系统架构](/02_architecture.html) → [框架集成](/08_integrations.html) → [追踪与可观测性](/07_tracing.html)
- **工程化**：[配置与命令行](/09_config-and-cli.html) → [数据集与合成](/10_datasets-and-synthesis.html) → [工程化与扩展](/11_engineering.html)

## 关于本 Wiki

所有关键结论都附有固定提交的源码行号引用，图表使用 Mermaid 绘制。内容由 `deepwiki-skill` 生成，并通过结构、引用、链接和图表校验。

[查看完整目录](/wiki-index.html) · [查看校验报告](/_reports/SUMMARY.html) · [访问 DeepEval 仓库](https://github.com/confident-ai/deepeval)
