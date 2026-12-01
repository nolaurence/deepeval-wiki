# DeepEval 中文 Wiki

本 Wiki 由 `deepwiki-skill` 基于 DeepEval 源码生成，面向希望快速理解、扩展或集成 DeepEval 的开发者。

- **源码基线**：[confident-ai/deepeval@1257139](https://github.com/confident-ai/deepeval/commit/125713992704a3c556166c72aae71298326a30e8)
- **包版本**：4.3.6
- **生成日期**：2026-11-26
- **输出语言**：简体中文
- **目录定义**：[toc.yaml](toc.yaml)

## 页面导航

| 页面 | 内容 |
|------|------|
| [01 · 项目概览](01_overview.md) | 项目定位、能力矩阵、核心概念与阅读路线 |
| [02 · 系统架构](02_architecture.md) | 分层架构、公共 API、执行模型与模块边界 |
| [03 · 安装与快速开始](03_getting-started.md) | 安装、模型凭据、最小评估示例与 CLI |
| [04 · 评估执行引擎](04_evaluation-engine.md) | `evaluate`、`assert_test`、同步异步执行、轨迹评估与缓存 |
| [05 · 指标体系](05_metrics.md) | 指标基类、内置指标分类、LLM-as-a-Judge 与自定义指标 |
| [06 · 测试用例与结果模型](06_test-case-and-results.md) | 测试用例、判定结果、`TestRun` 生命周期与持久化 |
| [07 · 追踪与可观测性](07_tracing.md) | Trace、Span、OpenTelemetry 桥接与追踪上下文 |
| [08 · 框架集成](08_integrations.md) | OpenInference 自动插桩、回调型集成与支持矩阵 |
| [09 · 配置与命令行](09_config-and-cli.md) | Settings、环境变量、CLI 命令与 pytest 插件 |
| [10 · 数据集与合成](10_datasets-and-synthesis.md) | `EvaluationDataset`、`Golden`、期望与测试数据合成 |
| [11 · 工程化与扩展](11_engineering.md) | 红队、模拟器、提示词优化、TypeScript、测试与发布 |

## 推荐阅读顺序

新用户建议从 [项目概览](01_overview.md) 开始，再阅读 [快速开始](03_getting-started.md) 和 [评估执行引擎](04_evaluation-engine.md)。

准备扩展指标或接入自定义模型时，重点阅读 [指标体系](05_metrics.md)、[测试用例与结果模型](06_test-case-and-results.md) 和 [配置与命令行](09_config-and-cli.md)。

接入智能体框架时，先阅读 [系统架构](02_architecture.md)，再按 [框架集成](08_integrations.md) 选择回调或自动插桩方案，并结合 [追踪与可观测性](07_tracing.md) 理解执行轨迹。

## 生成与更新

所有页面都带有 `PAGE_ID` 与 `AUTOGEN` 标记，源码引用固定到上述提交。修改 `toc.yaml` 或源码后，可使用已安装的 `wiki` 技能增量更新：

```text
使用 wiki 技能，按 docs/wiki/toc.yaml 增量更新当前仓库的中文 wiki
```

结构与图表校验报告保存在 [`_reports`](_reports/SUMMARY.md)。
