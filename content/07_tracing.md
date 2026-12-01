<!-- PAGE_ID: deepeval_07_tracing -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [tracing.py:1-1338](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1-L1338)
- [types.py:1-266](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L1-L266)
- [setup.py:1-631](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L1-L631)
- [bridge.py:1-681](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L1-L681)
- [otel.py:1-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L1-L50)

</details>

# 追踪与可观测性

> **Related Pages**: [[评估执行引擎|04_evaluation-engine.md]], [[框架集成|08_integrations.md]], [[工程化与扩展|11_engineering.md]]

---

<!-- BEGIN:AUTOGEN deepeval_07_tracing_model -->
## Trace 与 Span 模型

DeepEval 的追踪模型由 `Trace`、`BaseSpan` 及其四个具体子类构成：`Trace` 保存状态、起止时间、根 Span 列表及追踪级上下文；`BaseSpan` 保存 UUID、所属 Trace、父 Span、状态、时间、输入输出、错误、指标和评估补充字段（[types.py:86-123](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L86-L123), [types.py:168-201](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L168-L201)）。这些对象是 Pydantic 模型，并非普通 dataclass；子类通过增加领域字段描述智能体、模型、检索器和工具调用（[types.py:86-87](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L86-L87), [types.py:126-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L126-L165)）。

```mermaid
classDiagram
    class Trace {
        +String uuid
        +TraceSpanStatus status
        +List~BaseSpan~ root_spans
        +float start_time
        +float end_time
        +Any input
        +Any output
        +List~BaseMetric~ metrics
    }
    class BaseSpan {
        +String uuid
        +String trace_uuid
        +String parent_uuid
        +TraceSpanStatus status
        +List~BaseSpan~ children
        +Any input
        +Any output
        +String error
        +List~BaseMetric~ metrics
    }
    class AgentSpan {
        +String name
        +List~String~ available_tools
        +List~String~ agent_handoffs
    }
    class LlmSpan {
        +String model
        +String provider
        +float input_token_count
        +float output_token_count
        +float cost_per_input_token
        +float cost_per_output_token
    }
    class RetrieverSpan {
        +String embedder
        +int top_k
        +int chunk_size
    }
    class ToolSpan {
        +String name
        +String description
    }
    class TraceSpanStatus {
        <<enumeration>>
        SUCCESS
        ERRORED
        IN_PROGRESS
    }
    class SpanType {
        <<enumeration>>
        AGENT
        LLM
        RETRIEVER
        TOOL
    }

    Trace "1" o-- "0..*" BaseSpan : "root_spans"
    BaseSpan "0..1" *-- "0..*" BaseSpan : "children"
    BaseSpan <|-- AgentSpan
    BaseSpan <|-- LlmSpan
    BaseSpan <|-- RetrieverSpan
    BaseSpan <|-- ToolSpan
    Trace ..> TraceSpanStatus : "status"
    BaseSpan ..> TraceSpanStatus : "status"
    BaseSpan ..> SpanType : "运行时类型分类"
```

上图省略了 `name`、`tags`、`metadata`、`thread_id`、检索上下文、期望输出和工具字段；完整定义以 `types.py` 为准（[types.py:89-123](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L89-L123), [types.py:171-201](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L171-L201)）。

### 类型与运行时字段

| 类型 | 继承与关键字段 | 源码依据 |
|------|----------------|----------|
| `Trace` | `BaseModel`；`uuid`、`status`、`root_spans`、起止时间，以及名称、标签、元数据、线程、输入输出、指标和测试用例补充字段（[types.py:168-201](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L168-L201)） | [types.py:168-201](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L168-L201) |
| `BaseSpan` | `BaseModel`；通过 `children` 形成树，通过 `trace_uuid` 与 `parent_uuid` 关联追踪和父节点；进度对象、进度回调 ID 与 `drop` 标记不序列化（[types.py:86-108](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L86-L108)） | [types.py:86-108](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L86-L108) |
| `AgentSpan` | 在基类之上要求 `name`，增加 `available_tools` 与 `agent_handoffs`（[types.py:126-129](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L126-L129)） | [types.py:126-129](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L126-L129) |
| `LlmSpan` | 增加模型名、提供方、输入输出 Token 数、每 Token 成本与 Token 时间区间（[types.py:132-150](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L132-L150)） | [types.py:132-150](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L132-L150) |
| `RetrieverSpan` | 增加 `embedder`、`top_k` 与 `chunk_size`（[types.py:157-160](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L157-L160)） | [types.py:157-160](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L157-L160) |
| `ToolSpan` | 要求 `name`，增加可选 `description`（[types.py:163-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L163-L165)） | [types.py:163-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L163-L165) |

`SpanType` 枚举只声明 `AGENT`、`LLM`、`RETRIEVER`、`TOOL` 四种值；`@observe(type=...)` 接收这四种名称或自定义字符串，Observer 会把不在内置集合中的类型归一化为 `custom`，再由桥接层解析或放入 `BaseSpan`（[types.py:36-41](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L36-L41), [tracing.py:818-840](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L818-L840), [tracing.py:915-920](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L915-L920), [bridge.py:266-279](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L266-L279)）。因此，“自定义类型”与“新增 `SpanType` 枚举成员”不是同一件事。

### 树的生命周期

`TraceManager` 维护全局 `traces`、按 Trace UUID 索引的 `active_traces` 和按 Span UUID 索引的 `active_spans`；`start_new_trace()` 初始化状态为 `IN_PROGRESS`、起止时间为性能计时值与 `None`，`end_trace()` 补结束时间并把仍在进行中的 Trace 置为 `SUCCESS`（[tracing.py:156-162](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L156-L162), [tracing.py:240-285](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L240-L285)）。这里的“完成即成功”是默认行为，`set_trace_status()` 可手动改状态；Span 出错时，`Observer.finish(error)` 同时把 OTel Span 与本地 Span 标记为错误（[tracing.py:281-285](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L281-L285), [tracing.py:354-358](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L354-L358), [tracing.py:979-998](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L979-L998)）。

Span 入树时，无父节点的 Span 进入 `root_spans`，有父节点的进入父 Span 的 `children`；若父节点尚未收集，则先作为根节点暂存，父节点到达后由 `_reparent_orphan_roots()` 重新挂接（[tracing.py:369-417](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L369-L417)）。桥接层的 `_attach()` 还会利用自身的 `state.spans` 找回已经结束、但仍在当前 Trace 状态中的父节点，再修复孤儿根（[bridge.py:515-524](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L515-L524)）。

非评估状态下，Trace 结束后会从内存列表移除；评估期间则保留，供后续消费。`drop` 语义不是简单隐藏单个字段：构造 API 表示时，被标记 Span 的子节点会把父 UUID 提升为被删 Span 的父 UUID，然后跳过该 Span 本身（[tracing.py:331-340](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L331-L340), [tracing.py:527-543](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L527-L543)）。

Sources: [types.py:36-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L36-L47), [types.py:86-201](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L86-L201), [tracing.py:156-162](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L156-L162), [tracing.py:240-417](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L240-L417), [tracing.py:818-840](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L818-L840), [bridge.py:266-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L266-L302), [bridge.py:515-524](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L515-L524)
<!-- END:AUTOGEN deepeval_07_tracing_model -->

---

<!-- BEGIN:AUTOGEN deepeval_07_tracing_otel -->
## OpenTelemetry 桥接

当前实现不是把 DeepEval 模型直接转换成 OTel 数据，而是以 `confident-trace` 为追踪运行时：DeepEval 启动它，把 `DeepEvalSpanBridge` 注册为进程内 Span Processor；桥接层收集属于 DeepEval 的 Span 并转换成 `trace_manager` 中的模型，未被本地消费的其余 Span 由 OTLP Exporter 发往 Confident AI（[setup.py:1-6](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L1-L6), [setup.py:102-125](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L102-L125)）。运行时未安装时，`ensure_confident_trace()` 抛出带 `pip install confident-trace` 提示的 `ImportError`（[setup.py:55-58](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L55-L58), [setup.py:96-100](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L96-L100)）。

```mermaid
graph TD
    A["用户函数与 observe 装饰器"] --> B["Observer 创建 OTel Span"]
    F["OpenInference 插桩 Span"] --> G["TracerProvider 与 Span Processor"]
    B --> G
    G --> H["DeepEvalSpanBridge 收集与转换"]
    H --> I["TraceManager 中的 Trace 和 Span"]
    I --> J["在线评估或形状测试消费"]
    G --> K["RemoteSpanExporter 过滤"]
    K --> L{"允许上报?"}
    L -->|"是"| M["ConfidentOtlpExporter"]
    M --> N["Confident AI OTLP 端点"]
    L -->|"本地消费或未采样或显式丢弃"| O["跳过远程上报"]
```

上图的两条入口分别是 DeepEval 自己创建的 Span 和框架插桩创建的 Span；图中“在线评估或形状测试消费”是 Trace 的本地去向，并不意味着每个被收集 Trace 都会执行在线评估（[bridge.py:1-13](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L1-L13), [bridge.py:222-257](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L222-L257)）。

### 收集与占位模型

`Observer.start()` 记录性能计时、查找当前父 Span，必要时新建 Trace；它通过 `setup.start_observed_span()` 创建 OTel Span，并取得桥接层返回的本地占位 Span（[tracing.py:896-938](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L896-L938), [setup.py:314-327](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L314-L327)）。`@observe` 支持普通函数、协程、同步生成器和异步生成器；普通与协程路径使用上下文管理器，生成器路径显式管理启动、激活和结束（[tracing.py:1105-1129](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1105-L1129), [tracing.py:1141-1333](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1141-L1333)）。

桥接层的归属判断分三类：本地父 Span 的后代继续归属该 Trace；当前 DeepEval 上下文中的根 Span 加入已有 Trace；没有此类上下文时，只有形状测试捕获模式会创建 DeepEval 自有 Trace，普通根 Span 留给 `confident-trace` 导出（[bridge.py:222-257](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L222-L257)）。`@observe` 或 `with trace(...)` 作用域、评估运行期间、形状测试捕获期间产生的 Span 会进入收集范围，收集 Trace 的本地后代随之归入同一 Trace，避免把一棵树拆散（[bridge.py:1-8](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L1-L8)）。

Span 打开时，桥接层依据 OTel 的 `trace_id`/`span_id` 建立 `_Claim` 与 `BaseSpan` 占位对象；Span 结束时，`convert_span()` 生成最终对象，再把占位对象上显式设置过的字段覆盖回去（[bridge.py:106-121](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L106-L121), [bridge.py:259-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L259-L302), [bridge.py:313-340](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L313-L340)）。这使 `update_current_span()` 等 API 在 Span 尚未结束时也能更新模型；更新同时写入占位对象，并在该 Span 将远程导出时转发给 `confident-trace`（[context.py:95-105](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L95-L105), [context.py:121-174](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L121-L174), [setup.py:392-412](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L392-L412)）。

本地收集并不等于远程可见：被评估或形状测试消费的 Trace 会标记 `deepeval.local`，远程导出过滤器据此跳过它们；其余 Span 还要通过采样和显式丢弃检查（[bridge.py:124-130](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L124-L130), [bridge.py:164-166](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L164-L166), [bridge.py:400-417](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L400-L417)）。

### OpenInference 接入

`instrument_openinference()` 本身不调用具体框架的 `instrument()`，而是让用户把它与相应的 OpenInference Instrumentor 配对使用；它主要完成三件事：在遥测捕获范围内调用 `ensure_confident_trace(global_provider=True)`、按是否传入 `integration` 生成 Span 标签、为该插桩 scope 注册 Trace 默认值（[otel.py:20-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L20-L50)）。

默认值由 `_ScopeDefaults` 在 Span 启动时按 instrumentation scope 全等或前缀匹配写入，且不覆盖 Span 已有的属性；运行时 `update_current_trace(...)` 仍可覆盖这些默认值（[setup.py:280-288](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L280-L288), [setup.py:534-550](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L534-L550)）。

对于全局 TracerProvider，如果应用尚未设置 Provider，`DEEPEVAL_GLOBAL_TRACER_PROVIDER=true` 时 DeepEval 可以让自己的 Provider 成为全局 Provider；如果应用已有 Provider，DeepEval 通过 `_Joined` 把自己的 Processor 附加进去，不替换应用已有的 Exporter，DeepEval 自己的 Span 也不会因此进入应用 Exporter（[setup.py:154-185](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L154-L185)）。函数注释还明确：除上述显式配置的接入外，不会主动接管应用的全局 OTel 设置（[setup.py:154-168](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L154-L168)）。

Sources: [setup.py:1-6](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L1-L6), [setup.py:81-185](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L81-L185), [setup.py:280-327](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L280-L327), [setup.py:392-412](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L392-L412), [setup.py:534-550](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L534-L550), [bridge.py:1-13](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L1-L13), [bridge.py:106-130](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L106-L130), [bridge.py:222-417](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L222-L417), [otel.py:20-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L20-L50), [tracing.py:896-938](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L896-L938)
<!-- END:AUTOGEN deepeval_07_tracing_otel -->

---

<!-- BEGIN:AUTOGEN deepeval_07_tracing_eval -->
## 在线评估与追踪上下文

追踪与评估在这里是“采集—消费”关系，不是同一个执行阶段：`TraceManager` 持有 `EvalSession`，后者记录当前评估模式、待评估 Trace、Trace 到 Golden 的映射以及测试用例—指标对（[tracing.py:184-203](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L184-L203), [types.py:211-266](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L211-L266)）。`EvalMode.OFF` 表示没有评估流水线，其他三种模式分别对应同步/异步 `evaluate`、同步 `evals_iterator` 和异步 `evals_iterator`；后两者把完成的 Trace 路由到评估流程，而不是直接上报（[types.py:49-71](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L49-L71)）。

### 评估路由与 Golden 绑定

同步评估或同步迭代结束时，Trace 被放入 `traces_to_evaluate`，环境被设为 `TESTING`；如果根 Span 还有子节点，代码会把第一个子节点提升为根，并清除其父 UUID（[tracing.py:294-329](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L294-L329)）。异步迭代在 Trace 创建时额外写入 `pending_traces`，并按当前 Golden 建立 `trace_uuid_to_golden`，因此多个 Trace 交错完成时仍能关联正确的 Golden；结束时按开始顺序去重入队（[tracing.py:251-269](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L251-L269), [tracing.py:295-317](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L295-L317)）。

`EvalSession` 是每次 `evaluate(...)` 或 `evals_iterator(...)` 调用独立的状态容器；其 `is_evaluating` 对任何非 `OFF` 模式返回真值（[types.py:218-261](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L218-L261)）。如果在 Trace 测试模式下结束，Trace 会先转成 API 字典并保存到 `trace_testing_manager.test_dict`，不再进入正常上报队列；这与普通评估的 Trace 队列是两条不同路径（[tracing.py:287-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L287-L295)）。

### 当前上下文的读写

DeepEval 用两个 `ContextVar` 分别保存当前 Span 和当前 Trace，默认值均为 `None`（[context.py:19-64](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L19-L64)）。`active_span()` 不直接返回当前变量：它还会查询当前 OTel Span 对应的桥接占位对象，并比较两者的父子关系，以找到最内层打开着的 Span（[context.py:67-92](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L67-L92)）。

| API | 作用 | 关键行为 |
|------|------|----------|
| `update_current_span(...)` | 更新当前 Span 的输入、输出、上下文、期望输出、工具、指标等通用字段（[context.py:121-137](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L121-L137)） | 同时尝试转发远程更新；无当前 Span 时直接返回；也接受 `LLMTestCase` 并拆解其字段（[context.py:138-174](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L138-L174)） |
| `update_current_trace(...)` | 更新当前 Trace 的名称、标签、元数据、线程和评估字段（[context.py:177-201](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L177-L201)） | 先找显式 Trace 上下文，再尝试从当前收集 Span 推导 Trace；无对象时返回（[context.py:202-237](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L202-L237)） |
| `update_llm_span(...)` | 更新 `LlmSpan` 的模型、Token 数、单价和 Token 时间区间（[context.py:240-269](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L240-L269)） | 类型不匹配时不做本地修改；四项数值用 `is not None` 判断，保留合法的零值（[context.py:250-267](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L250-L267)） |
| `update_agent_span(...)` | 更新 `AgentSpan` 的可用工具与交接列表（[context.py:272-291](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L272-L291)） | 仅在当前 Span 是 `AgentSpan` 时生效（[context.py:284-291](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L284-L291)） |
| `next_*_span(...)` | 为下一个匹配类型的 Span 一次性预置字段（[context.py:329-352](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L329-L352)） | 支持通用、Agent、LLM、Tool、Retriever 五类；合并时类型专用值覆盖通用值，消费后清空（[context.py:681-710](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L681-L710)） |

`Observer.activate()` 把 OTel Span 附加上下文，`deactivate()` 分离该上下文；`finish()` 在 Span 结束时恢复之前的本地 Span 上下文，并仅在没有任何已收集 Span 仍打开时结束 Trace（[tracing.py:964-977](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L964-L977), [tracing.py:1053-1065](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1053-L1065)）。生成器每次恢复执行时重新激活 Span，返回调用方前再停用；异步生成器包装器还在迭代器被回收时兜底结束 Span，以处理 `async for ... break` 不自动关闭生成器的情况（[tracing.py:88-99](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L88-L99), [tracing.py:115-153](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L115-L153), [tracing.py:1206-1251](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1206-L1251)）。

`Observer._bind_task()` 用弱引用字典记录当前 `asyncio.Task` 所属的 Trace UUID，且只让根 Span 写入 `root_span_uuid`，避免子 Span 覆盖任务的根标识（[tracing.py:1084-1097](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1084-L1097)）。

### 指标与边界

`@observe(metrics=[...])` 接收 `BaseMetric` 列表，`Observer` 保存指标并在 Span 启动时导出到本地占位对象；`Trace` 和 `BaseSpan` 也各自提供 `metrics` 字段，API 转换时会从 Span 指标生成 `metricsData`（[tracing.py:1105-1125](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1105-L1125), [tracing.py:1069-1076](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1069-L1076), [tracing.py:664-682](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L664-L682), [types.py:101-103](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L101-L103), [types.py:182](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L182)）。

需要特别区分：`EvalSession` 的类型说明把队列来源描述为原生 `@observe` 路径与若干集成，但 `@observe` 装饰器本身只负责把 Span 录入追踪树；本页列出的源码没有给出它在每次 Span 结束时自动执行指标判分的循环。因此可以确认的是指标可挂载、Trace 可进入评估队列，不能据此推断“附加指标即自动在线评分”。此外，`observe.metric_collection`、若干 `user_id`/`test_case_id` 等平台参数虽保留在签名中，但注释明确标记为忽略，不应作为本版评估配置使用（[tracing.py:1109-1110](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1109-L1110), [tracing.py:1127-1128](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1127-L1128), [context.py:182-200](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L182-L200)）。

Sources: [types.py:49-71](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L49-L71), [types.py:218-266](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L218-L266), [tracing.py:251-329](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L251-L329), [tracing.py:664-682](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L664-L682), [tracing.py:964-1128](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L964-L1128), [context.py:19-64](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L19-L64), [context.py:67-110](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L67-L110), [context.py:121-352](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L121-L352), [context.py:681-710](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/context.py#L681-L710)
<!-- END:AUTOGEN deepeval_07_tracing_eval -->

---

<!-- BEGIN:AUTOGEN deepeval_07_tracing_export -->
## 上报与本地检查

远程上报经过三层控制。第一层是 `RemoteSpanExporter`：它排除带 `deepeval.local` 的 Span，按 Trace ID 做整条 Trace 一致的采样决策，并过滤显式丢弃的 Span 或 Trace（[bridge.py:400-417](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L400-L417), [bridge.py:446-458](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L446-L458)）。第二层是 `ConfidentOtlpExporter`：追踪关闭或没有可用 API Key 时直接返回成功而不发送；Key 在每次导出时解析，因此启动后执行 `deepeval login` 也能生效（[setup.py:589-607](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L589-L607)）。第三层是底层 OTLP HTTP Exporter：按 Key 缓存实例，使用 `x-confident-api-key` 请求头、Gzip 压缩和 `otlp_traces_endpoint()` 返回的端点（[setup.py:618-631](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L618-L631)）。

`RemoteSpanExporter` 还会为未显式设置环境的根 Span 补上 `trace_manager.environment`；已有环境或非本地子 Span 保持不变（[bridge.py:420-443](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L420-L443)）。本地 `Trace`/`Span` 模型与远程 OTel Span 不是同一份数据：前者保留 `BaseMetric`、测试用例字段等 Python 对象，远程更新只发送平台字段白名单，指标对象明确留在本地（[types.py:101-103](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L101-L103), [setup.py:392-460](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L392-L460)）。

### 配置与刷新

| 入口或开关 | 行为 | 源码依据 |
|------------|------|----------|
| `trace_manager.configure(...)` | 设置脱敏函数、环境、采样率、OpenAI/Anthropic 客户端及 `tracing_enabled`；环境与采样率会先校验（[tracing.py:205-238](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L205-L238)） | [tracing.py:205-238](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L205-L238) |
| `CONFIDENT_TRACE_VERBOSE` | 为真且当前不在评估中时，用 Rich Console 输出带状态颜色的 `Confident AI Trace Log`；日志会提示可设为零关闭（[tracing.py:445-473](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L445-L473)） | [tracing.py:445-473](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L445-L473) |
| `flush_traces(timeout=30.0)` | 阻塞等待 `confident-trace` 导出已结束 Span；返回是否在超时前排空，没有运行中的 setup 时返回 `True`（[tracing.py:475-489](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L475-L489), [tracing.py:758-772](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L758-L772), [setup.py:291-297](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L291-L297)） | [tracing.py:475-489](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L475-L489) |
| `a_flush_traces(timeout=30.0)` | `flush_traces()` 的异步对应入口，通过 `asyncio.to_thread()` 不阻塞事件循环（[tracing.py:485-489](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L485-L489), [tracing.py:775-787](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L775-L787)） | [tracing.py:485-489](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L485-L489) |
| `DEEPEVAL_AUTO_TRACE` | 为 `False` 时评估期自动追踪直接返回空操作；否则开启 `confident-trace` 支持的已安装库，返回停止函数，重叠评估通过引用计数共享一组插桩（[setup.py:206-244](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L206-L244)） | [setup.py:206-244](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L206-L244) |
| `CONFIDENT_TRACE_INTERNAL` | 控制 DeepEval 自身模型调用是否进入用户 Trace；默认通过 `suppress_confident_trace()` 抑制，开启后不再抑制（[setup.py:415-428](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L415-L428)） | [setup.py:415-428](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L415-L428) |

`configure()` 的 `confident_api_key` 参数虽然保留，但源码注释明确说明它已废弃且被忽略；实际远程导出使用 `get_confident_api_key()` 解析出的凭据（[tracing.py:211-222](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L211-L222), [setup.py:601-607](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L601-L607)）。

### 本地模型检查

`trace_manager.get_all_traces()` 与 `get_all_traces_dict()` 可读取管理器中的 Trace 或字典快照，`clear_traces()` 清空 Trace、活跃 Trace 和活跃 Span 三份集合（[tracing.py:427-443](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L427-L443)）。但普通 Trace 在非评估状态下结束即从列表移除，所以这些读取 API 主要反映当前仍在管理器中的对象，不能当作持久化 Trace 查询接口；需要检查已结束且已剔除的 Trace，应依赖测试捕获路径或远程平台数据（[tracing.py:331-340](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L331-L340)）。

`create_nested_spans_dict()` 提供嵌套树形式的检查输出：它移除 UUID、时间、状态、指标数据等字段，过滤 `None`，再递归生成 `children`（[tracing.py:491-517](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L491-L517)）。`create_trace_api()` 则把 Trace 展平成 `baseSpans`、`agentSpans`、`llmSpans`、`retrieverSpans`、`toolSpans` 五组，并将性能计时转换为 ISO 8601 时间；它是 API 表示转换，不等同于远程 OTLP 上报本身（[tracing.py:519-630](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L519-L630)）。

测试捕获模式下，结束的 Trace 会被序列化后放入 `trace_testing_manager.test_dict`，为测试断言提供本地数据而不进入正常上报队列（[tracing.py:287-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L287-L295)）。 verbose 日志、内存读取和测试字典适合排查“是否产生 Span”“树结构是否完整”“字段是否更新”；它们不保证数据已送达 Confident AI，进程退出前还应调用 `flush_traces()` 或 `a_flush_traces()` 给批处理导出留出完成时间（[tracing.py:758-787](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L758-L787)）。

Sources: [tracing.py:205-238](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L205-L238), [tracing.py:287-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L287-L295), [tracing.py:331-340](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L331-L340), [tracing.py:427-543](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L427-L543), [tracing.py:758-787](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L758-L787), [setup.py:206-244](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L206-L244), [setup.py:291-297](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L291-L297), [setup.py:392-460](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L392-L460), [setup.py:589-631](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L589-L631), [bridge.py:400-458](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L400-L458)
<!-- END:AUTOGEN deepeval_07_tracing_export -->

---

## Sources

- [tracing.py:1-1338](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/tracing.py#L1-L1338)：`TraceManager`、`Observer`、`@observe`、Trace/Span 生命周期、评估队列、刷新与本地转换。
- [types.py:1-266](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/types.py#L1-L266)：`Trace`、Span 继承体系、状态枚举、测试用例—指标对与 `EvalSession`。
- [setup.py:1-631](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/setup.py#L1-L631)：`confident-trace` 初始化、全局 Provider 接入、默认值、上下文更新、自动插桩与 OTLP 导出。
- [bridge.py:1-681](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/tracing/otel/bridge.py#L1-L681)：Span 归属、占位模型、收集与树修复、内容推导、本地标记、采样与远程过滤。
- [otel.py:1-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/integrations/openinference/otel.py#L1-L50)：`instrument_openinference()` 的全局 Provider、scope 默认值与集成标签设置。

所有源码链接固定到提交 `125713992704a3c556166c72aae71298326a30e8`。
