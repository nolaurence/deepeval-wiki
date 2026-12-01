<!-- PAGE_ID: deepeval_08_integrations -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [README.md:1-49](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L1-L49)
- [otel.py:1-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L1-L50)
- [instrumentator.py:1-147](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/instrumentator.py#L1-L147)
- [otel.py:1-23](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/otel.py#L1-L23)
- [callback.py:1-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L1-L165)
- [handler.py:1-167](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/crewai/handler.py#L1-L167)
- [callback.py:1-231](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L1-L231)

</details>

# 框架集成

> **Related Pages**: [[追踪与可观测性|07_tracing.md]], [[安装与快速开始|03_getting-started.md]]

---

<!-- BEGIN:AUTOGEN deepeval_08_integrations_patterns -->
## 两种集成模式

DeepEval 的追踪型集成让框架运行产生可评估的 span：集成入口按需调用 `ensure_confident_trace(...)`，随后由 confident-trace 的插桩组件或框架自身的 OpenTelemetry 遥测产生 span；`DeepEvalSpanBridge` 再把被消费的 trace 转换为 DeepEval span，使指标、`update_current_span(...)` 和 `update_current_trace(...)` 等操作保持一致（[README.md:7-15](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L7-L15)）。

不过，“回调型集成”这一目录名并不意味着回调本身创建追踪 span。例如 LangChain 的 `CallbackHandler` 在运行开始时暂存 trace 设置和指标，真正的 span 来自 confident-trace；Hugging Face 回调则直接在训练事件中执行 DeepEval 测试用例。两者都作为框架生命周期的接入点，但数据产物不同（[callback.py:50-79](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L50-L79)、[callback.py:64-83](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L64-L83)）。

```mermaid
graph TD
    App["框架应用"] --> Choice{"接入方式"}
    Choice -->|"框架回调或处理函数"| Callbacks["回调型集成"]
    Choice -->|"插桩入口或工具函数"| Auto["自动或半自动插桩"]
    Callbacks --> Trace["LangChain 暂存配置与指标"]
    Callbacks --> Evaluate["Hugging Face 执行评估"]
    Trace --> Instr["confident-trace 插桩"]
    Auto --> Telemetry["框架遥测或 OpenInference"]
    Telemetry --> Provider["TracerProvider 与处理器"]
    Instr --> Provider
    Provider --> Bridge["DeepEvalSpanBridge"]
    Bridge --> DeepevalSpans["DeepEval Span"]
    DeepevalSpans --> Metrics["指标与上下文更新"]
    DeepevalSpans --> Export["上报或本地消费"]
    Evaluate --> TestResults["评估结果与指标历史"]
```

图中的 LangChain 路径与 Hugging Face 路径应分别理解：前者把回调作为配置暂存层，后者把回调作为训练周期内的评估触发器（[callback.py:141-160](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L141-L160)、[callback.py:124-167](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L124-L167)）。

集成还要区分 tracer provider 的所有权。依赖框架自身遥测的入口传入 `global_provider=True`：如果应用没有设置全局 provider，就让 confident-trace 的 provider 成为全局 provider；如果应用已经设置，就让 DeepEval 的处理器加入现有 provider。只有用户显式设置的集成会这样做，自动追踪不会（[README.md:9-13](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L9-L13)）。

Sources: [README.md:7-15](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L7-L15), [callback.py:141-160](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L141-L160), [callback.py:64-83](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L64-L83)
<!-- END:AUTOGEN deepeval_08_integrations_patterns -->

---

<!-- BEGIN:AUTOGEN deepeval_08_integrations_openinference -->
## OpenInference 自动插桩

`instrument_openinference()` 不选择某个具体框架，而是让 DeepEval 收集应用另行启用的任意 `openinference-instrumentation-*` instrumentor 所产生的 span。因此必须将它和具体 instrumentor 配对，例如 `OpenAIInstrumentor().instrument()`；OpenInference 集成行所列的 confident-trace instrumentations 为 `none`，原因正是框架插桩由使用者安装和启用（[otel.py:20-44](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L20-L44)、[README.md:17-30](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L17-L30)）。

| 参数或行为 | 作用 |
| --- | --- |
| `name`、`thread_id`、`metadata`、`tags`、`environment` | 作为每个 trace 的默认设置；运行时可用 `update_current_trace(...)` 覆盖（[otel.py:23-43](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L23-L43)） |
| `integration` | 非空时写入 span 的 `confident.span.integration` 属性，用于标识集成（[otel.py:35-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L35-L50)） |
| provider 处理 | 调用 `ensure_confident_trace(global_provider=True)`，与已有全局 provider 共存或成为全局 provider（[otel.py:45-46](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L45-L46)） |
| span 字段 | 在调用处通过 `update_current_span(...)` 或 `next_*_span(...)` 设置（[otel.py:40-43](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L40-L43)） |

`api_key`、`user_id`、`metric_collection`、`test_case_id` 和 `turn_id` 虽然保留在函数签名中，但源码明确标记为已弃用且忽略；它们属于 Confident AI 平台设置，不应作为新集成的配置依据（[otel.py:20-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L20-L35)）。

OpenInference span 的字段转换也依赖适配器约定：大多数 span 仅凭 GenAI 语义约定和 `confident.*` 属性即可转换；若框架把内容记录在别处，就需要注册专用 `Adapter`，并把它放在通用 `openinference` 适配器之前。适配器声明 `confident.span.type` 时，该类型优先；适配器的分类也优先于 GenAI operation name（[README.md:40-49](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L40-L49)）。

同一节的 Pydantic AI 集成展示了框架自有遥测的另一种接入方式。`instrument(every_agent=True)` 是默认入口，并用 `global_provider=every_agent` 配置 provider；`DeepEvalInstrumentationSettings` 则调用 `instrument(every_agent=False)`，把单个 agent 的 tracer 绑定到 DeepEval provider，同时把全局 provider 留给应用。后者可传给 agent 的 `Instrumentation(settings=...)`，旧版 Pydantic AI 则使用 `Agent(instrument=...)`（[instrumentator.py:41-56](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/instrumentator.py#L41-L56)、[instrumentator.py:59-86](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/instrumentator.py#L59-L86)）。

单 agent 设置把 `name`、`thread_id`、`metadata` 和 `tags` 转成 trace 属性，再由 `_TraceDefaultsTracer` 注入每个新 span；调用点显式传入的属性会覆盖这些默认值。旧的 `instrument_pydantic_ai()` 只发出弃用警告并调用无参数的 `instrument()`，旧类名 `ConfidentInstrumentationSettings` 也只是保留相同构造函数的弃用别名（[instrumentator.py:76-100](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/instrumentator.py#L76-L100)、[instrumentator.py:103-147](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/instrumentator.py#L103-L147)、[otel.py:8-23](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/otel.py#L8-L23)）。

Sources: [otel.py:20-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L20-L50), [instrumentator.py:41-147](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/instrumentator.py#L41-L147), [otel.py:8-23](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/otel.py#L8-L23)
<!-- END:AUTOGEN deepeval_08_integrations_openinference -->

---

<!-- BEGIN:AUTOGEN deepeval_08_integrations_callbacks -->
## 回调型集成

本节的三个实现接入机制不同：LangChain 回调为自动插桩补充 DeepEval 配置，CrewAI 入口启动插桩并打补丁，Hugging Face 回调在训练事件中直接运行评估。不能仅凭文件名中的 `callback` 或 `handler` 推断它们产生同一种数据（[callback.py:1-7](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L1-L7)、[handler.py:45-53](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/crewai/handler.py#L45-L53)、[callback.py:19-39](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L19-L39)）。

### LangChain 与 LangGraph 回调

`CallbackHandler` 继承 `BaseCallbackHandler`，构造时启用 `langchain` 和 `langgraph` 两种 instrumentations，并保存 `name`、`tags`、`metadata`、`thread_id` 与 `metrics`。`user_id`、`metric_collection`、`test_case_id` 和 `turn_id` 是已弃用且忽略的平台参数（[callback.py:33-79](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L33-L79)）。

处理器设置 `run_inline = True`，以便与 confident-trace 自己的回调处于同一上下文、在其打开 span 之前执行。它按运行类型暂存信息，并在结束或出错时清理（[callback.py:50-53](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L50-L53)、[callback.py:117-160](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L117-L160)）。

| 回调事件 | 暂存行为 |
| --- | --- |
| `on_chain_start` | 无父运行时暂存 trace 设置，并把用户调用的根 chain 标记为 `agent`，使 `next_agent_span` 能定位它（[callback.py:83-89](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L83-L89)、[callback.py:149-154](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L149-L154)） |
| `on_chat_model_start`、`on_llm_start` | 按 `llm` 类型暂存 span 字段，并从回调元数据读取 `metrics`（[callback.py:91-99](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L91-L99)、[callback.py:163-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L163-L165)） |
| `on_tool_start` | 记录运行 ID 与父运行 ID 的对应关系，不额外指定类型（[callback.py:101-104](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L101-L104)） |
| `on_retriever_start` | 按 `retriever` 类型暂存字段，并从 `ls_embedding_provider` 元数据读取 embedder（[callback.py:106-115](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L106-L115)） |

### CrewAI 插桩入口与补丁

`instrument_crewai()` 检查 CrewAI 是否已安装，然后启用 `crewai` 以及 `openai`、`anthropic`、`google_genai`、`bedrock`、`litellm` 等模型 provider 插桩，最后打上知识检索和逐输入启动的补丁。其 `api_key` 参数已弃用且忽略，`reset_crewai_instrumentation()` 仅为兼容保留，因为 DeepEval 不保存自己的 CrewAI 状态（[handler.py:25-58](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/crewai/handler.py#L25-L58)）。

知识检索补丁覆盖同步和异步的 `handle_knowledge_retrieval` / `ahandle_knowledge_retrieval`。只有当 agent 自身或其 crew 配置了 knowledge 时，才把调用包进 `knowledge_retrieval` retriever span，并通过 `update_current_span(...)` 记录查询和追加到任务提示词后的检索内容（[handler.py:60-107](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/crewai/handler.py#L60-L107)、[handler.py:149-167](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/crewai/handler.py#L149-L167)）。

对于 `kickoff_for_each`、`kickoff_for_each_async` 和 `akickoff_for_each`，实现为每个启动方法创建同名 span，并通过 `with_staged_metrics` 携带 crew 的指标；补丁用 `_deepeval_patched` 标记避免重复包装（[handler.py:110-146](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/crewai/handler.py#L110-L146)）。

### Hugging Face 训练回调

`DeepEvalHuggingFaceCallback` 继承 Transformers 的 `TrainerCallback`，构造参数包括 `trainer`、`evaluation_dataset`、`metrics`、`tokenizer_args`、`aggregation_method` 和 `show_table`。默认聚合方式为 `avg`，实现只支持 `avg`、`max`、`min`；初始化时还会移除 `ProgressCallback`，改用 `RichManager` 显示进度（[callback.py:31-62](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L31-L62)、[callback.py:85-110](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L85-L110)）。

每个 epoch 结束时，`on_epoch_end` 使用当前模型和 tokenizer 生成测试用例并替换数据集中的用例；`on_log` 满足进度条件时计算指标、把分数追加到 `deepeval_metric_history`、合并最新训练日志并更新表格。这里的评估直接调用 `execute_test_cases(...)`，不是生成框架追踪 span（[callback.py:64-83](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L64-L83)、[callback.py:124-174](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L124-L174)）。

若 `transformers` 无法导入，该类会退化为占位实现，实例化时抛出说明需要安装 `transformers` 的 `ImportError`（[callback.py:225-231](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L225-L231)）。

Sources: [callback.py:33-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L33-L165), [handler.py:25-167](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/crewai/handler.py#L25-L167), [callback.py:31-110](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L31-L110), [callback.py:124-174](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L124-L174)
<!-- END:AUTOGEN deepeval_08_integrations_callbacks -->

---

<!-- BEGIN:AUTOGEN deepeval_08_integrations_matrix -->
## 框架支持矩阵

下表来自仓库集成目录的 contributor matrix，覆盖该矩阵列出的全部集成。它描述入口、所需 instrumentations 与 span 适配器，不等同于所有框架都使用回调，也不表示所有依赖都已包含在 DeepEval 安装包中（[README.md:3-5](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L3-L5)、[README.md:17-30](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L17-L30)）。

| 框架 | 入口 | confident-trace instrumentations | Adapter |
| --- | --- | --- | --- |
| OpenAI | `from deepeval.openai import OpenAI` | `openai` | — |
| Anthropic | `from deepeval.anthropic import Anthropic` | `anthropic` | — |
| LangChain | `CallbackHandler()` | `langchain`、`langgraph` | — |
| LangGraph | `CallbackHandler()` | `langchain`、`langgraph` | — |
| LlamaIndex | `instrument_llama_index()` | `llamaindex` 及模型 provider | `llamaindex` |
| CrewAI | `instrument_crewai()` | `crewai` 及模型 provider | — |
| OpenAI Agents | `add_trace_processor(DeepEvalTracingProcessor())` | `openai_agents`（OpenInference）、`openai` | `openinference` |
| Pydantic AI | `DeepEvalInstrumentationSettings(...)` | `pydantic_ai`（Pydantic AI 自有遥测） | `pydantic_ai` |
| Strands | `instrument_strands()` | `strands`（Strands 自有遥测） | `strands` |
| AgentCore | `instrument_agentcore()` | `agentcore`、`strands` | `strands` |
| Google ADK | `instrument_google_adk()` | `google_adk`（ADK 自有遥测） | `google_adk` |
| OpenInference | `instrument_openinference()` / `deepeval.instrument()` | 无；需搭配任意 `openinference-instrumentation-*` | `openinference` |

矩阵中的 OpenAI、Anthropic 和 OpenAI Agents 虽然列在 `deepeval/integrations/README.md` 中，但实现位于顶层 `deepeval` 包，而不是该目录下。OpenAI Agents 还使用 `openinference` 适配器，说明其 span 来源是 OpenInference 插桩（[README.md:5](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L5)、[README.md:19-25](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L19-L25)）。

集成主要补充框架本身不知道的 DeepEval 信息：trace 设置、span 指标和少数由集成才能判定的 span 类型。trace 设置可通过 `stage_next_trace(...)` 在运行前暂存，也可由 `set_trace_defaults(...)` 写入插桩 scope 的默认属性；无法从 span 内部访问的 span 可在打开前用 `stage_next_span(...)` / `staged_next_span(...)` 配置，工具等已进入内部的 span 则使用 `update_current_span(...)`（[README.md:32-38](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L32-L38)）。

需要特别注意，Hugging Face 训练回调不在这个 contributor matrix 中；它的源码走的是训练事件与 `execute_test_cases(...)` 路径，因此不能把它当作表中的自动追踪适配器。Pydantic AI 的推荐入口是 `DeepEvalInstrumentationSettings(...)`，旧函数 `instrument_pydantic_ai()` 已标记为弃用（[callback.py:64-83](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L64-L83)、[otel.py:8-23](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/otel.py#L8-L23)）。

Sources: [README.md:5-49](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L5-L49), [callback.py:64-83](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L64-L83), [otel.py:8-23](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/otel.py#L8-L23)
<!-- END:AUTOGEN deepeval_08_integrations_matrix -->

---

## Sources

- [README.md:1-49](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/README.md#L1-L49)
- [otel.py:1-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L1-L50)
- [instrumentator.py:1-147](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/instrumentator.py#L1-L147)
- [otel.py:1-23](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/pydantic_ai/otel.py#L1-L23)
- [callback.py:1-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/langchain/callback.py#L1-L165)
- [handler.py:1-167](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/crewai/handler.py#L1-L167)
- [callback.py:1-231](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/hugging_face/callback.py#L1-L231)
