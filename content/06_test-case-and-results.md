<!-- PAGE_ID: deepeval_06_test_case_and_results -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [llm_test_case.py:1-913](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L1-L913)
- [conversational_test_case.py:1-497](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L1-L497)
- [test_run.py:1-1429](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1-L1429)
- [types.py:1-40](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/types.py#L1-L40)
- [local_store.py:1-180](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py#L1-L180)

</details>

# 测试用例与结果模型

> **Related Pages**: [[评估执行引擎|04_evaluation-engine.md]], [[追踪与可观测性|07_tracing.md]], [[数据集与合成|10_datasets-and-synthesis.md]]

---

<!-- BEGIN:AUTOGEN deepeval_06_test_case_and_results_cases -->
## 测试用例模型

DeepEval 将单轮与多轮输入分成两个独立的 Pydantic 模型：`LLMTestCase` 以输入、实际输出及 RAG/工具上下文为中心，`ConversationalTestCase` 以 `turns` 序列为中心，并补充场景、期望结果和对话级元数据；两者都继承 `BaseModel`，并不是同一个类的两种构造模式（[llm_test_case.py:355-438](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L355-L438)、[conversational_test_case.py:242-301](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L242-L301)）。

```mermaid
classDiagram
    class LLMTestCase {
        +str input
        +Optional~str~ actual_output
        +Optional~str~ expected_output
        +Optional~List~str~~ context
        +Optional~List~ retrieval_context
        +Optional~List~ToolCall~~ tools_called
        +Optional~List~ToolCall~~ expected_tools
        +Optional~Expectations~ expectations
        +Optional~Dict~ expected_labels
        +bool multimodal
    }
    class Turn {
        +str role
        +str content
        +Optional~str~ user_id
        +Optional~Audio~ audio
        +Optional~List~ retrieval_context
        +Optional~List~ToolCall~~ tools_called
        +Optional~Dict~ metadata
    }
    class ConversationalTestCase {
        +List~Turn~ turns
        +Optional~str~ scenario
        +Optional~List~str~~ context
        +Optional~str~ expected_outcome
        +Optional~List~ToolCall~~ expected_tools
        +Optional~Expectations~ expectations
        +Optional~Dict~ expected_labels
        +bool multimodal
        +bool voice
    }
    class ToolCall {
        +str name
        +ToolCallType type
        +Optional~Dict~ input_parameters
        +Optional~Any~ output
    }
    LLMTestCase --> ToolCall : 工具调用与期望
    ConversationalTestCase *-- Turn : 多轮消息
    Turn --> ToolCall : 工具调用
```

模型字段可归纳为四组；空值是否可用取决于具体指标，模型本身主要声明结构、别名与类型校验。

| 模型 | 字段组 | 代表字段与约束 |
| --- | --- | --- |
| `LLMTestCase` | 单轮输入输出 | `input: str` 是必填字段；`actual_output`、`expected_output` 可为空，序列化别名分别为 `actualOutput`、`expectedOutput`（[llm_test_case.py:355-368](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L355-L368)） |
| `LLMTestCase` | RAG、工具与判定输入 | `retrieval_context` 接受字符串或 `RetrievedContextData`；`tools_called` 与 `expected_tools` 为 `ToolCall` 列表；`expected_labels` 将分类器名称映射到单个标签或标签列表（[llm_test_case.py:372-395](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L372-L395)、[llm_test_case.py:439-443](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L439-L443)） |
| `LLMTestCase` | 运行与组织信息 | 包含 `token_cost`、输入/输出 token 数、`completion_time`、`flaky`、`multimodal`、`name`、`tags`、自定义列及 MCP 调用字段（[llm_test_case.py:396-437](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L396-L437)） |
| `Turn` | 单条多轮消息 | `role` 只能是 `user` 或 `assistant`，`content` 必填；还可记录用户 ID、音频、延迟、中断状态、提供商转录、检索上下文、工具/MCP 调用和元数据（[conversational_test_case.py:66-104](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L66-L104)） |
| `ConversationalTestCase` | 对话级上下文 | `turns: List[Turn]` 是核心字段；另有 `scenario`、`context`、`expected_outcome`、`chatbot_role`、`expected_tools`、`metadata`、`comments`、`tags` 与 `expectations`（[conversational_test_case.py:242-288](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L242-L288)） |

### 校验、别名与输入复制

`LLMTestCase` 使用 `extra="ignore"`，因此未声明的额外输入字段会被忽略；其 `before` 校验器检查字符串、上下文、工具列表、MCP 调用、自定义列和期望标签的类型（[llm_test_case.py:355-356](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L355-L356)、[llm_test_case.py:516-655](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L516-L655)）。`ConversationalTestCase` 则把传入的每个 `Turn` 深拷贝，把字典转换为 `Turn.model_validate()`，非法元素抛出 `TypeError`，避免用例之间共享可变消息对象（[conversational_test_case.py:450-464](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L450-L464)）。

两类模型都保留 `_dataset_rank`、`_dataset_alias`、`_dataset_id`、`_dataset_version` 四个 `PrivateAttr`，用于后续 TestRun 记录数据集来源；它们不是普通序列化字段（[llm_test_case.py:451-455](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L451-L455)、[conversational_test_case.py:303-306](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L303-L306)）。多轮用例还会自动识别模态：已有 `voice`/`multimodal` 标志优先，否则根据音频或 `[DEEPEVAL:IMAGE:...]`、`[DEEPEVAL:PDF:...]` 占位符设置标志（[conversational_test_case.py:358-400](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L358-L400)）。

Sources: [llm_test_case.py:355-455](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L355-L455), [llm_test_case.py:516-684](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L516-L684), [conversational_test_case.py:66-104](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L66-L104), [conversational_test_case.py:242-306](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L242-L306), [conversational_test_case.py:358-466](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py#L358-L466)
<!-- END:AUTOGEN deepeval_06_test_case_and_results_cases -->

---

<!-- BEGIN:AUTOGEN deepeval_06_test_case_and_results_results -->
## 结果、分数与判定

### 单用例结果与整批结果

`TestResult` 是 `run_test` 返回的数据类：`name`、`success`、`metrics_data` 和 `conversational` 是核心字段，其余字段按普通、多模态或多轮形式保存输入、输出、上下文、轮次、元数据、分类结果与期望（[types.py:10-29](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/types.py#L10-L29)）。`EvaluationResult` 再将它们聚合为 `test_results: List[TestResult]`，并提供可选的 `confident_link` 与 `test_run_id`（[types.py:32-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/types.py#L32-L35)）。

| 层级 | 字段 | 含义 |
| --- | --- | --- |
| 单用例 | `metrics_data: Union[List[MetricData], None]` | 每个指标的结果数据；这里没有单独定义 `score` 字段（[types.py:15-17](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/types.py#L15-L17)） |
| 单用例 | `success: bool` | 用例判定结果；`classifications` 另存分类器的标签与判定（[types.py:15-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/types.py#L15-L16)、[types.py:28-29](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/types.py#L28-L29)） |
| 运行级 | `metrics_scores: List[MetricScores]` | 每个指标聚合后的 `scores`、`passes`、`fails`、`errors`（[test_run.py:89-95](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L89-L95)、[test_run.py:160-162](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L160-L162)） |
| 运行级 | `trace_metrics_scores` | 按 `agent`、`tool`、`retriever`、`llm`、`base` span 类型，再按 span 名称和指标名称分层聚合（[test_run.py:97-102](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L97-L102)、[test_run.py:393-421](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L393-L421)） |
| 运行级 | `test_passed`、`test_failed`、`run_duration`、`evaluation_cost` | 通过/失败用例数、运行时长和评估成本（[test_run.py:169-172](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L169-L172)） |

### 分数如何聚合

`construct_metrics_scores()` 遍历普通用例与多轮用例的 `metrics_data`。普通指标按名称累加有效分数，`success` 为真或假分别计入 `passes`/`fails`；任一 `score` 或 `success` 为 `None` 时计入 `errors`，不把该条记录加入有效分数列表（[test_run.py:263-299](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L263-L299)、[test_run.py:356-391](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L356-L391)）。标记为 `expectations_data` 的条目不作为普通指标聚合，只在分数与判定都有效时增加 `valid_scores` 计数（[test_run.py:275-279](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L275-L279)）。

普通用例的 trace 还会按五类 span 分别聚合指标；多轮用例在该函数中只处理自身 `metrics_data`，不遍历 trace span 指标（[test_run.py:301-354](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L301-L354)、[test_run.py:363-379](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L363-L379)）。函数返回有效指标结果数；收尾时若该数为零但存在指标或 trace 数据，只打印“全部指标出错”警告，仍然继续提交运行（[test_run.py:1270-1277](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1270-L1277)）。

### 判定状态与统计口径

终端显示把指标或分类结果映射为四种状态：有 `error` 为 `ERRORED`；没有错误但 `success is None` 为 `NONE`；`success=True` 为 `PASSED`；否则为 `FAILED`（[test_run.py:683-695](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L683-L695)）。分数行保留原始两位小数，并显示阈值、评判模型、理由和错误（[test_run.py:697-713](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L697-L713)）。

| 统计对象 | 计入通过/失败的规则 | 其他处理 |
| --- | --- | --- |
| 运行级用例数 | `success is not None` 时，真计通过、假计失败 | 无判定的用例两者都不计；多轮消息不单独计数（[test_run.py:433-452](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L433-L452)） |
| 用例级指标/分类 | `success is None` 跳过；其余按真假计通过或失败 | `flaky` 结果仍计入通过/失败，并额外形成 flaky 子计数；同一分类器的多个标签只按分类器名称去重计一次（[test_run.py:732-773](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L732-L773)） |
| 运行级通过率 | `test_passed / (test_passed + test_failed) × 100`，保留两位小数 | 分母为零时显示 `N/A`（[test_run.py:1320-1337](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1320-L1337)） |

`expected_labels` 的模型注释进一步说明：只有分类器名称出现在该映射中时，分类器才产生通过/失败判定；因此“有分类标签”不等于“有判定”（[llm_test_case.py:440-443](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L440-L443)）。本页所列源码没有展开阈值比较或分类器标签匹配的具体计算，该逻辑不在这些文件的实现范围内。

Sources: [types.py:10-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/types.py#L10-L35), [test_run.py:89-102](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L89-L102), [test_run.py:263-452](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L263-L452), [test_run.py:683-773](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L683-L773), [test_run.py:1270-1277](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1270-L1277), [test_run.py:1320-1337](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1320-L1337), [llm_test_case.py:440-443](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py#L440-L443)
<!-- END:AUTOGEN deepeval_06_test_case_and_results_results -->

---

<!-- BEGIN:AUTOGEN deepeval_06_test_case_and_results_run -->
## TestRun 生命周期

### 数据模型与长生命周期管理器

`TestRun` 本身是 Pydantic `BaseModel`，保存普通/多轮 API 用例、指标汇总、trace 指标、标识符、超参数、提示词、通过/失败数、时长、成本、数据集信息及 `official` 标记；它没有 `status` 或 `state` 枚举字段（[test_run.py:149-176](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L149-L176)）。生命周期由同文件的 `TestRunManager` 管理：初始化或 `reset()` 将 `test_run` 置为 `None`，`set_test_run()` 设置已有运行，`create_test_run()` 创建空运行，`clear_test_run()` 只清空当前引用（[test_run.py:484-506](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L484-L506)、[test_run.py:527-546](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L527-L546)、[test_run.py:672-673](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L672-L673)）。

文件末尾实例化 `global_test_run_manager = TestRunManager()`，因此这是进程级长生命周期对象，而不是每次评估都重新构造的实例（[test_run.py:1429](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1429)）。

### 有源码依据的状态与分支

下面的“状态”指管理器当前引用、磁盘开关和收尾分支，不是源码中不存在的运行状态枚举。临时磁盘读写与内存更新共用 `update_test_run()` 路径；`save_to_disk=False` 时直接追加内存结果（[test_run.py:617-670](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L617-L670)）。

```mermaid
stateDiagram-v2
    state "未设置 test_run" as Unset
    state "内存运行" as Memory
    state "磁盘暂存运行" as Disk
    state "已聚合与整理" as Aggregated
    state "空运行或无用例" as Empty
    state "本地保存" as LocalSaved
    state "上传 Confident AI" as CloudPosted
    state "仅本地收尾" as LocalOnly
    state "返回云端链接与 ID" as CloudResult

    [*] --> Unset
    Unset --> Memory : set_test_run
    Unset --> Memory : get_test_run 惰性创建
    Unset --> Disk : create_test_run 且 save_to_disk
    Memory --> Disk : save_to_disk 开启后 save_test_run
    Disk --> Memory : clear_test_run
    Memory --> Memory : update_test_run
    Disk --> Disk : update_test_run 加锁读写
    Memory --> Aggregated : wrap_up_test_run
    Disk --> Aggregated : wrap_up_test_run
    Aggregated --> Empty : 无测试用例
    Aggregated --> LocalSaved : save_test_run_locally
    LocalSaved --> CloudPosted : is_confident 且未禁用请求
    CloudPosted --> CloudResult : 返回 link 与 test_run_id
    LocalSaved --> LocalOnly : 未启用云端或禁用请求
    Empty --> [*]
    CloudResult --> [*]
    LocalOnly --> [*]
```

`get_test_run()` 在当前引用为空时惰性创建运行；若 `save_to_disk` 已开启且可用 `portalocker`，则尝试以共享非阻塞锁加载临时文件，仅在加载成功时替换内存对象，文件缺失、JSON 错误或锁失败会打印警告（[test_run.py:551-575](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L551-L575)）。开启磁盘模式后，`save_test_run()` 可创建父目录、加排他锁并写入临时文件；若指定 `save_under_key`，还会把运行包在该键下（[test_run.py:577-603](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L577-L603)）。

`update_test_run()` 先跳过没有指标、分类和 trace 的 API 用例；其余结果在磁盘模式下以 `r+` 排他锁重新加载、追加、设置数据集属性并截断重写，失败时退回内存追加并保证存在有效内存运行（[test_run.py:617-670](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L617-L670)）。`add_test_case()` 按 API 类型分派普通或多轮列表，并逐次累加非空 `evaluation_cost`；数据集别名、ID 与版本仅在尚未设置时从用例私有属性写入（[test_run.py:178-203](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L178-L203)）。

### 收尾顺序

`wrap_up_test_run()` 的顺序是：取得运行并拒绝空运行/无用例 → 按需设置 `official` → 构造指标汇总 → 写入 `run_duration` → 计算通过/失败 → 排序用例 → 收尾缓存 → 可选显示表格 → 提示超参数/提示词 → 保存本地结果 → 删除临时文件 → 根据云端配置上传或只保存本地最新运行（[test_run.py:1241-1319](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1241-L1319)）。

排序先按 `order` 排列，再为 `None` 补齐顺序；若多次评估累积导致顺序重复，则全部重新连续编号，以避免云端把较早用例显示为跳过（[test_run.py:204-246](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L204-L246)）。云端分支由 `is_confident()` 与 `disable_request` 共同决定，成功后返回 `(link, confident_test_run_id)` 并记录该 ID；否则保存 `.latest_test_run.json` 并打印完成摘要（[test_run.py:1308-1341](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1308-L1341)）。

Sources: [test_run.py:149-246](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L149-L246), [test_run.py:484-603](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L484-L603), [test_run.py:617-673](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L617-L673), [test_run.py:1216-1341](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1216-L1341), [test_run.py:1429](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1429)
<!-- END:AUTOGEN deepeval_06_test_case_and_results_run -->

---

<!-- BEGIN:AUTOGEN deepeval_06_test_case_and_results_persistence -->
## 持久化与输出

### 存储模式与目标目录

`DEEPEVAL_LOCAL_STORE` 控制本地存储格式：未设置、空值或 `json` 选择 JSON；`sqlite`、`sqlite3`、`db` 选择 SQLite；无法识别的值向 stderr 打印警告并回退 JSON（[local_store.py:37-72](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py#L37-L72)）。

| 模式 | 输出位置 | 触发条件与行为 |
| --- | --- | --- |
| JSON 滚动快照 | `.deepeval/.latest_run_full.json` | 每次 `save_test_run_locally()` 先覆盖写入完整 TestRun；只读环境或写入失败静默返回 `None`，不中断评估（[test_run.py:65-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L65-L68)、[local_store.py:121-142](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py#L121-L142)） |
| JSON 时间戳导出 | `results_folder` 或其非空 `results_subfolder` 子目录 | 显式目录优先于 `DEEPEVAL_RESULTS_FOLDER`；两者都未设置则不写时间戳文件（[local_store.py:75-94](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py#L75-L94)、[test_run.py:508-525](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L508-L525)） |
| SQLite | `results_folder` / `DEEPEVAL_RESULTS_FOLDER` 下的 `deepeval.db`，未指定目录时回退隐藏缓存目录 | 不写 JSON；只读环境直接返回，写入异常仅警告，成功后记录 `last_saved_path` 与 `last_saved_run_id`（[test_run.py:1130-1156](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1130-L1156)、[test_run.py:1186-1214](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1186-L1214)） |

`.deepeval` 是默认隐藏目录，但 `HIDDEN_DIR` 可由 `DEEPEVAL_CACHE_FOLDER` 覆盖，因此滚动快照和临时文件的实际前缀应以该设置为准（[constants.py:5-6](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/constants.py#L5-L6)、[test_run.py:65-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L65-L68)）。本页没有展开 `sqlite_store.py` 的表结构与查询 API，因此不对其内部关系作进一步推断。

### JSON 序列化、命名与并发

时间戳文件名为 `test_run_<YYYYMMDD_HHMMSS>.json`；同一秒发生重名时追加 `_2`、`_3` 等后缀（[local_store.py:97-118](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py#L97-L118)）。`write_test_run()` 创建目标目录，在 `portalocker` 可用时对 `.test_run.lock` 加锁，再完成路径选择与写入；否则走无锁分支（[local_store.py:145-169](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py#L145-L169)）。

写入内容使用 `model_dump(by_alias=True, exclude_none=True)`，兼容旧 Pydantic 的 `dict()` 回退，再由 `TestRunEncoder` 处理枚举及其他可序列化对象；文件写入后执行 `flush()` 与 `os.fsync()`（[local_store.py:172-180](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py#L172-L180)、[test_run.py:477-481](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L477-L481)）。`TestRun.save()` 使用同一别名与去空值策略，`TestRun.load()` 则直接以 JSON 数据构造模型（[test_run.py:454-467](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L454-L467)）。

时间戳导出失败会打印警告但不让评估失败；若目标路径已存在且是文件，则报告无法保存详细结果并返回。`last_saved_path` 指向实际写出的文件或数据库，SQLite 模式另有运行行 ID（[test_run.py:1169-1214](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1169-L1214)）。

### 终端与云端输出

`display_results_table()` 输出 `Test case`、`Metric`、`Score`、`Status`、`Overall Success Rate` 五列，并可通过 `TestRunResultDisplay.ALL`、`FAILING`、`PASSING` 过滤用例；过滤依据是用例级 `success`，无判定用例不会进入通过或失败过滤视图（[test_run.py:74-78](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L74-L78)、[test_run.py:715-730](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L715-L730)、[test_run.py:847-889](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L847-L889)）。本地收尾还会打印耗时、token 成本、通过/失败数及通过率；`judged_tests` 为通过与失败之和，无判定用例不进入该分母（[test_run.py:1320-1341](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1320-L1341)）。

启用 Confident AI 且未禁用请求时，`post_test_run()` 发送运行、保存最终链接并打开浏览器，返回链接与运行 ID；否则 `save_test_run()` 把完整 TestRun 包在 `testRunData` 键下写入 `.latest_test_run.json`，云端最终链接则使用 `testRunLink` 键（[test_run.py:577-615](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L577-L615)、[test_run.py:1122-1128](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1122-L1128)、[test_run.py:1310-1319](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1310-L1319)）。注意滚动快照 `.latest_run_full.json` 与本地最新运行 `.latest_test_run.json` 是不同用途的文件，前者由本地存储分支写出，后者由非云端收尾或链接保存逻辑维护。

Sources: [local_store.py:37-180](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py#L37-L180), [test_run.py:65-78](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L65-L78), [test_run.py:454-481](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L454-L481), [test_run.py:508-615](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L508-L615), [test_run.py:847-889](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L847-L889), [test_run.py:1122-1341](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py#L1122-L1341), [constants.py:5-6](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/constants.py#L5-L6)
<!-- END:AUTOGEN deepeval_06_test_case_and_results_persistence -->

---

## Sources

- [llm_test_case.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/llm_test_case.py)
- [conversational_test_case.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_case/conversational_test_case.py)
- [test_run.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/test_run.py)
- [types.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/types.py)
- [local_store.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/local_store.py)
- [constants.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/constants.py)
