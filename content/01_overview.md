<!-- PAGE_ID: deepeval_01_overview -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [README.md:1-693](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L1-L693)
- [pyproject.toml:1-139](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L1-L139)
- [__init__.py:1-144](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L1-L144)
- [__init__.py:1-222](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L1-L222)

</details>

# DeepEval 项目概览

> **Related Pages**: [[系统架构|02_architecture.md]], [[安装与快速开始|03_getting-started.md]], [[评估执行引擎|04_evaluation-engine.md]]

---

<!-- BEGIN:AUTOGEN deepeval_01_overview_introduction -->
## DeepEval 是什么

DeepEval 是一个面向大语言模型系统的开源评估框架，定位类似专门用于 LLM 应用单元测试的 Pytest。它通过指标运行评估，评判手段包括 LLM-as-a-Judge、统计方法以及在本机运行的 NLP 模型；本页所据版本的包元数据为 `4.3.6`，许可证为 Apache-2.0（[README.md:62](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L62), [README.md:83](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L83), [pyproject.toml:1-6](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L1-L6)）。

评估对象既可以是整个 LLM 应用，也可以细到智能体轨迹或单次 LLM 调用、工具调用、检索与子智能体交接。项目声明覆盖 AI 智能体、语音智能体、多轮聊天机器人和 RAG 流水线等系统（[README.md:64-70](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L64-L70)）。

工程入口方面，包声明 Python `>=3.10,<4.0`，同时注册 `deepeval` CLI 与 `pytest11` 插件；顶层公共 API 在环境变量加载后延迟导出 `evaluate`、`assert_test`、`compare`、追踪和测试运行钩子等符号（[pyproject.toml:12-19](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L19), [deepeval/__init__.py:8-40](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L8-L40), [deepeval/__init__.py:91-101](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L91-L101)）。

需要区分两个边界：第一，README 中“本地运行”的描述针对部分统计或 NLP 评判模型，并不表示所有指标都离线工作；快速示例仍要求配置 `OPENAI_API_KEY`（[README.md:62](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L62), [README.md:285-289](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L285-L289)）。第二，生产环境监控、失败轨迹聚类与人工标注属于 README 单独介绍的 Confident AI 平台能力，不应与本地评估框架本身混为一谈（[README.md:206-213](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L206-L213)）。

Sources: [README.md:62-70](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L62-L70), [README.md:206-213](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L206-L213), [pyproject.toml:1-19](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L1-L19), [deepeval/__init__.py:8-40](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L8-L40)
<!-- END:AUTOGEN deepeval_01_overview_introduction -->

---

<!-- BEGIN:AUTOGEN deepeval_01_overview_capabilities -->
## 核心能力与适用场景

DeepEval 的核心是把测试用例、指标与执行方式组合起来，得到可解释的评估结果。README 给出的三类入口分别是 pytest 风格的 `assert_test`、无需 pytest 的 `evaluate`、直接调用指标实例的 `measure`；前两者共享测试用例和指标模型，第三者适合单独查看某个指标的分数与解释（[README.md:261-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L261-L302), [README.md:586-624](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L624)）。

```mermaid
graph TD
    A["准备测试数据"] --> B["组装评估输入"]
    B --> C["选择执行入口"]
    C --> D["运行一个或多个指标"]
    D --> E["汇总分数与解释"]
    E --> F["按阈值判定或人工复核"]
    A -->|"合成单轮或多轮数据"| B
    B -->|"端到端应用输出"| D
    B -->|"智能体轨迹或组件信息"| D
```

上图是使用路径的概念归纳：测试数据可以来自合成数据或实际应用输出，追踪信息可补充智能体轨迹与组件级上下文；执行入口决定如何运行指标，指标实例负责产生 `score` 与 `reason`（[README.md:171-176](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L171-L176), [README.md:308-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L308-L332), [README.md:586-624](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L624)）。

### 能力矩阵

| 能力 | 仓库中的具体证据 | 适用场景 |
|------|------------------|----------|
| 多类内置指标 | 导出目录覆盖通用评判、RAG、智能体、多轮对话、MCP、多模态、语音、安全与内容质量等类别（[deepeval/metrics/__init__.py:117-222](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L117-L222)） | 为答案相关性、幻觉、任务完成、工具正确性、角色遵循等选择现成指标 |
| 自定义指标 | 提供 `BaseMetric`、`BaseConversationalMetric`、`BaseArenaMetric` 与 `Verdict`；README 同时声明支持自定义指标（[deepeval/metrics/__init__.py:1-6](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L1-L6), [README.md:172](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L172)） | 将组织特有的质量准则纳入统一评估接口 |
| 端到端与组件级评估 | README 明确支持两种粒度，追踪示例保留决策、工具调用和中间步骤的顺序（[README.md:171](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L171), [README.md:308-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L308-L332)） | 回归测试整个应用，或定位检索、模型调用、工具执行等环节 |
| 框架与语音接入 | 顶层 `instrument` 对接 OpenInference；README 列出 LangChain、LangGraph、Pydantic AI、CrewAI、OpenAI Agents 等框架和 Vapi、ElevenLabs、LiveKit、Pipecat 连接器（[deepeval/__init__.py:57-76](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L57-L76), [README.md:180-204](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L180-L204)） | 从现有智能体、语音或模型客户端采集执行轨迹 |
| 数据、基准与提示词优化 | README 声明支持单轮/多轮合成数据、常见 LLM 基准、基于评估结果的提示词自动优化，以及任意 CI/CD 环境集成（[README.md:173-176](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L173-L176)） | 构造回归集、比较模型和提示词、把质量检查放入交付流程 |

### 场景边界

- **RAG**：可分别观察答案与输入的相关性、答案对检索上下文的忠实度，以及上下文的相关性和排序质量（[README.md:127-137](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L127-L137)）。
- **智能体**：可评估任务完成、目标准确性、步骤效率、计划遵循、工具与参数使用；这些指标围绕执行轨迹，而不是只看最终文本（[README.md:92-103](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L92-L103), [README.md:64-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L64-L68)）。
- **多轮对话与语音**：指标覆盖知识保留、会话完整性、轮次相关性、角色遵循，以及响应性、轮次交接自然度、转写准确性和音频瑕疵（[README.md:105-125](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L105-L125)）。
- **多模态、MCP 与安全**：导出目录包含图像生成/编辑/理解指标、MCP 使用指标，以及 PII 泄露、滥用、越权、有害内容等指标（[deepeval/metrics/__init__.py:142-162](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L142-L162), [deepeval/metrics/__init__.py:183-188](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L183-L188)）。

这些能力并不等同于对所有系统的质量保证：不同指标需要不同输入，README 也提醒应按使用场景选择合适指标；本页所列数据合成、基准、优化等能力仅证明项目声明，不在本页展开其内部实现（[README.md:627](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L627)）。

Sources: [README.md:92-176](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L92-L176), [README.md:261-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L261-L332), [README.md:586-627](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L627), [deepeval/__init__.py:57-76](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L57-L76), [deepeval/metrics/__init__.py:117-222](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L117-L222)
<!-- END:AUTOGEN deepeval_01_overview_capabilities -->

---

<!-- BEGIN:AUTOGEN deepeval_01_overview_concepts -->
## 核心概念

理解 DeepEval 的关键是区分“被测对象”“评估证据”“判定规则”和“运行入口”。本页只依据 README 示例与公共导出文件给出这些概念的最小工作模型，字段全集和执行细节见后续页面。

| 概念 | 在本页证据中的含义 | 示例或公共符号 |
|------|--------------------|----------------|
| `LLMTestCase` | 单轮评估的输入载体，至少承载用户输入、应用实际输出；也可带期望输出或检索上下文（[README.md:299-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L299-L302), [README.md:590-602](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L590-L602)） | `LLMTestCase(input=..., actual_output=..., expected_output=...)` |
| `input` 与 `actual_output` | `input` 模拟用户输入，`actual_output` 放置待评估应用输出；应用可以是黑盒，不必在测试文件中展开实现（[README.md:261-281](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L261-L281), [README.md:299](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L299)） | 用户问题与客服回答 |
| `expected_output` / `retrieval_context` | 前者表示理想答案，后者提供检索证据；二者是否必要取决于所选指标（[README.md:299-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L299-L302), [README.md:595-601](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L595-L601)） | 退款政策的标准答复与知识库条目 |
| Metric（指标） | 对测试用例执行评分的对象；`GEval` 通过 `name`、`criteria`、`evaluation_params` 和 `threshold` 配置自定义正确性评估（[README.md:266-282](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L266-L282)） | `GEval`、`AnswerRelevancyMetric`、`TaskCompletionMetric` |
| `score`、`reason` 与 `threshold` | 直接调用指标后读取 `score` 和解释 `reason`；README 的示例以 0–1 分数和阈值判断测试是否通过（[README.md:302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L302), [README.md:621-624](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L621-L624)） | `answer_relevancy_metric.measure(test_case)` 后读取 `score`、`reason` |
| Trace / Trajectory（轨迹） | 按顺序保存模型决策、工具调用和中间步骤，使完整智能体路径可被评估（[README.md:308-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L308-L332)） | `@observe()`、`trace(metrics=[...])`、`evals_iterator(metrics=[...])` |
| 执行入口 | `assert_test` 面向 pytest 测试，`evaluate` 面向 notebook 等非 pytest 场景；CLI 入口为 `deepeval`（[README.md:291-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L291-L295), [README.md:586-602](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L602), [pyproject.toml:12-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L16)） | `deepeval test run test_ai_agent.py` |
| 指标基类与 `Verdict` | 公共导出同时提供单轮、对话式和对战式指标基类，以及 `Verdict` 类型；它们构成扩展指标时的公共接口（[deepeval/metrics/__init__.py:1-6](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L1-L6)） | `BaseMetric`、`BaseConversationalMetric`、`BaseArenaMetric`、`Verdict` |

这些概念形成一条最短评估链：用 `LLMTestCase` 描述输入和输出，选择指标及阈值，通过 `assert_test`、`evaluate` 或 `measure` 执行，再读取分数和解释；需要定位智能体内部行为时，引入 Trace 作为额外证据（[README.md:276-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L276-L302), [README.md:308-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L308-L332), [README.md:590-624](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L590-L624)）。

Sources: [README.md:261-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L261-L332), [README.md:586-627](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L627), [pyproject.toml:12-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L16), [deepeval/metrics/__init__.py:1-6](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L1-L6)
<!-- END:AUTOGEN deepeval_01_overview_concepts -->

---

<!-- BEGIN:AUTOGEN deepeval_01_overview_reading -->
## 阅读路线

建议先跑通一次最小评估，再按问题深入对应模块，而不是从全部指标目录开始。README 的最小路径是安装 `deepeval`、配置 `OPENAI_API_KEY`、用 `LLMTestCase` 与 `GEval` 编写测试，并通过 `deepeval test run test_ai_agent.py` 执行（[README.md:233-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L295)）。

| 顺序 | 阅读目标 | 本页对应的下一站 |
|------|----------|--------------------|
| 1 | 确认 Python 版本、安装方式、模型凭据和 CLI 入口 | [[安装与快速开始|03_getting-started.md]]；包要求与入口定义见 [pyproject.toml:12-19](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L19) |
| 2 | 理解测试用例、指标与执行器如何衔接，同步/异步及结果如何产生 | [[评估执行引擎|04_evaluation-engine.md]]；公共入口见 [deepeval/__init__.py:91-101](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L91-L101) |
| 3 | 为具体任务挑选指标，或通过基类扩展自定义指标 | [[指标体系|05_metrics.md]]；指标导出分类见 [deepeval/metrics/__init__.py:117-222](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L117-L222) |
| 4 | 明确单轮/多轮用例字段、阈值判定以及测试运行结果 | [[测试用例与结果模型|06_test-case-and-results.md]]；最小示例见 [README.md:299-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L299-L302) |
| 5 | 需要评估智能体完整路径、组件行为或接入现有框架时 | [[追踪与可观测性|07_tracing.md]] 与 [[框架集成|08_integrations.md]]；轨迹示例见 [README.md:308-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L308-L332) |
| 6 | 需要理解模块分层、配置体系或构造合成数据时 | [[系统架构|02_architecture.md]]、[[配置与命令行|09_config-and-cli.md]]、[[数据集与合成|10_datasets-and-synthesis.md]]；能力声明见 [README.md:173-176](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L173-L176) |

如果只想验证单个指标，可直接阅读“Using Standalone Metrics”，构造带 `retrieval_context` 的 `LLMTestCase`，调用 `measure` 后查看 `score` 与 `reason`；这条路径绕开了 pytest（[README.md:605-624](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L605-L624)）。如果需要生产监控，应另行区分 DeepEval 的本地评估流程与 Confident AI 平台能力（[README.md:206-213](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L206-L213)）。

Sources: [README.md:173-176](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L173-L176), [README.md:206-213](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L206-L213), [README.md:233-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L332), [README.md:586-624](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L624), [pyproject.toml:12-19](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L19), [deepeval/__init__.py:91-101](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L91-L101)
<!-- END:AUTOGEN deepeval_01_overview_reading -->

---

## Sources

- [README.md:1-693](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L1-L693)：项目定位、能力声明、指标场景、快速示例、追踪方式与平台边界。
- [pyproject.toml:1-139](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L1-L139)：包版本、许可证、Python 要求、CLI 与 pytest 入口。
- [deepeval/__init__.py:1-144](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L1-L144)：环境变量加载顺序、延迟导出机制与顶层公共 API。
- [deepeval/metrics/__init__.py:1-222](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L1-L222)：指标基类与内置指标的公共导出目录。

所有源码链接固定到提交 `125713992704a3c556166c72aae71298326a30e8`。
