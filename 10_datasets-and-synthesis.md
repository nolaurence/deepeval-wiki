<!-- PAGE_ID: deepeval_10_datasets_and_synthesis -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [dataset.py:100-277](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L100-L277)
- [golden.py:185-243](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L185-L243)
- [expectations.py:22-61](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L22-L61)
- [api.py:7-61](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/api.py#L7-L61)
- [synthesizer.py:118-160](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L118-L160)
- [config.py:10-73](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L10-L73)
- [context_generator.py:110-168](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L110-L168)

</details>

# 数据集与合成

> **Related Pages**: [测试用例与结果模型](./06_test-case-and-results.html), [评估执行引擎](./04_evaluation-engine.html)

---

<!-- BEGIN:AUTOGEN deepeval_10_datasets_and_synthesis_dataset -->
## 数据集与 Golden

`EvaluationDataset` 同时持有数据集标识、Golden 和测试用例：单轮数据使用 `_goldens` 与 `_llm_test_cases`，多轮数据使用 `_conversational_goldens` 与 `_conversational_test_cases`。构造时根据首个元素是否为 `ConversationalGolden` 设置 `_multi_turn`，后续添加不同类型的 Golden 或用例会触发类型错误，从而避免单轮与多轮样本混入同一数据集。（[dataset.py:100-141](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L100-L141)、[dataset.py:223-277](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L223-L277)）

```mermaid
classDiagram
    class EvaluationDataset {
        +str _alias
        +str _id
        +str _version
        +bool _multi_turn
        +List~Golden~ _goldens
        +List~ConversationalGolden~ _conversational_goldens
        +List~LLMTestCase~ _llm_test_cases
        +List~ConversationalTestCase~ _conversational_test_cases
        +add_golden()
        +add_test_case()
        +push()
        +pull()
    }
    class Golden {
        +str input
        +str expected_output
        +List~str~ context
        +List~RetrievedContextData~ retrieval_context
        +Expectations expectations
        +List~ToolCall~ expected_tools
    }
    class ConversationalGolden {
        +str scenario
        +str expected_outcome
        +Persona persona
        +List~Turn~ turns
        +Expectations expectations
    }
    class Persona {
        +str characteristics
        +Dict metadata
    }
    EvaluationDataset o-- Golden : "单轮"
    EvaluationDataset o-- ConversationalGolden : "多轮"
    ConversationalGolden *-- Persona : "可选"
```

`Golden` 是单轮样本的 Pydantic 模型，必填 `input`，并可携带 `expected_output`、`context`、`retrieval_context`、工具调用、元数据及 `expectations`；字段序列化别名采用 `actualOutput`、`expectedOutput`、`retrievalContext` 等 camelCase 形式。`ConversationalGolden` 则以必填 `scenario` 描述任务，可带 `expected_outcome`、`turns` 和 `persona`；`Persona.characteristics` 描述模拟用户，任务目标仍放在 Golden 的场景与预期结果字段中。（[golden.py:185-243](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L185-L243)、[golden.py:84-101](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L84-L101)、[golden.py:328-374](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L328-L374)）

| 能力 | 入口 | 行为 |
|------|------|------|
| 批量导入用例 | `add_test_cases_from_csv_file` / `add_test_cases_from_json_file` | 从文件构造 `LLMTestCase`；CSV 还读取固定的 `expectations` JSON 列，JSON 读取对象中的 `expectations` 键。（[dataset.py:386-425](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L386-L425)、[dataset.py:496-507](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L496-L507)） |
| 本地导出 | `save_as` | 支持 JSON、CSV、JSONL；`include_test_cases=True` 时把测试用例转换为 Golden 一并写出，没有可写样本则报错。（[dataset.py:1310-1369](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1310-L1369)） |
| 合成并加入数据集 | `generate_goldens_from_docs` / `generate_goldens_from_contexts` / `generate_goldens_from_scratch` | 未传入 `synthesizer` 时创建默认实例，并把返回的 Golden 追加到当前数据集；这些包装调用显式设置 `_send_data=False`。（[dataset.py:1237-1308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1237-L1308)） |
| 迭代评估 | `evals_iterator` | 要求数据集至少有一个 Golden，按同步或异步配置调用评估执行器并逐条产出 Golden；具体执行策略见评估引擎。（[dataset.py:1698-1769](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1698-L1769)） |

Sources: [dataset.py:100-277](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L100-L277), [golden.py:84-101](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L84-L101), [golden.py:185-243](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L185-L243), [golden.py:328-374](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L328-L374)
<!-- END:AUTOGEN deepeval_10_datasets_and_synthesis_dataset -->

---

<!-- BEGIN:AUTOGEN deepeval_10_datasets_and_synthesis_expectations -->
## 期望驱动的评估

`Expectations` 用两组自然语言条件表达“必须做”与“禁止做”：`must` 和 `must_not` 都是字符串列表，后者同时支持 `must_not` 与 `mustNot` 两种输入别名，序列化时使用 `mustNot`。每个条件都会被去除首尾空白，空字符串或纯空白条件会使校验失败；配置 `extra="forbid"` 会拒绝未声明字段。（[expectations.py:22-58](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L22-L58)）

| 字段 | 类型与默认值 | 约束或用途 |
|------|--------------|------------|
| `must` | `List[str]`，默认 `[]` | 必须满足的条件，逐条去除首尾空白且不得为空。（[expectations.py:46-58](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L46-L58)） |
| `must_not` | `List[str]`，默认 `[]` | 禁止出现的行为；验证别名包含 `must_not`、`mustNot`，序列化别名为 `mustNot`。（[expectations.py:47-58](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L47-L58)） |
| `model` | `Optional[str \| DeepEvalBaseLLM]`，默认 `None` | 指定评判模型；只允许模型名称或 `DeepEvalBaseLLM` 实例，序列化时仅保留字符串名称，不携带客户端或凭据。（[expectations.py:27-44](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L27-L44)） |
| `eval_mode` | `Optional["llm" \| "system_one"]`，默认 `None` | 以字面量约束评估模式；本文件未展开两种模式各自的执行实现。（[expectations.py:28-28](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L28-L28)） |

`Expectations.__bool__` 只在 `must` 或 `must_not` 至少有一项时返回真，因此空条件集合在布尔判断上等同于“未设置期望”。本页列出的数据模型同时出现在 `Golden.expectations` 与 `ConversationalGolden.expectations` 中，但仅凭这些声明不能推出具体指标、阈值或评分算法。（[expectations.py:60-61](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L60-L61)、[golden.py:230-230](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L230-L230)、[golden.py:348-348](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L348-L348)）

`expectation_evidence` 生成评判与缓存键使用的观测集合：它从测试用例中提取输入、实际输出、上下文、检索上下文、工具/MCP 调用、轮次、场景、角色、元数据和标签，并在存在 `_trace_dict` 时加入可 JSON 化的 trace。这个函数明确排除了 `expected_output`，说明此处保存的是“供评判观测的证据”，而不是把期望答案混入证据。（[expectations.py:64-89](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L64-L89)）

Sources: [expectations.py:22-89](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L22-L89), [golden.py:230-230](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L230-L230), [golden.py:348-348](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L348-L348)
<!-- END:AUTOGEN deepeval_10_datasets_and_synthesis_expectations -->

---

<!-- BEGIN:AUTOGEN deepeval_10_datasets_and_synthesis_generation -->
## 测试数据合成

`Synthesizer` 统一维护生成模型、异步开关、并发上限以及过滤、演化、样式配置，并把结果分别累积到 `synthetic_goldens` 或 `synthetic_conversational_goldens`。默认 `async_mode=True`、`max_concurrent=100`；未提供过滤配置时会创建以当前生成模型为 `critic_model` 的 `FiltrationConfig`，未提供演化配置时使用默认的七种等权演化分布。（[synthesizer.py:118-160](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L118-L160)、[config.py:10-33](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L10-L33)）

### 文档到测试样本的主链路

同步与异步文档入口都先构造 `ContextGenerator`，把上下文构造配置映射为分块大小、重叠、质量阈值、相似度阈值和重试次数，再调用上下文生成。返回结果保留 `contexts`、`source_files`、`context_scores` 三元组；只有开启 `allow_cross_file_contexts` 才会进入跨文件合并，随后把上下文的文本与来源信息交给 Golden 生成流程。（[synthesizer.py:452-535](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L452-L535)、[synthesizer.py:571-654](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L571-L654)）

```mermaid
graph TD
    A["文档路径"] --> B["加载文档并分块"]
    B --> C["临时 Chroma 集合"]
    C --> D["随机种子块"]
    D --> E["四维质量评分"]
    E --> F{"质量高于阈值"}
    F -->|"是"| G["接受种子块"]
    F -->|"否"| H["累计低质量次数"]
    H --> I{"达到最大重试次数"}
    I -->|"否"| D
    I -->|"是"| J["兜底接受种子块"]
    G --> K["按向量相似度扩充上下文"]
    J --> K
    K --> L{"允许跨文件上下文"}
    L -->|"是"| M["合并不同来源上下文"]
    L -->|"否"| N["生成合成输入"]
    M --> N
    N --> O["评判并重写低质量输入"]
    O --> P["演化输入"]
    P --> Q["按配置改写样式"]
    Q --> R["构建 Golden 与溯源元数据"]
    R --> S{"包含预期输出"}
    S -->|"是"| T["生成 expected_output"]
    S -->|"否"| U["返回 Golden"]
    T --> U
```

`ContextGenerator` 在每次运行中创建临时 Chroma 持久化目录和客户端，逐文档加载并分块；单文档处理异常会被记录，流程继续处理其他文档，最终释放客户端并删除临时目录。每个文档先校验块数是否满足最少上下文数量、块数是否满足最小上下文长度，再限制实际上下文数量与大小不超过可用块数。（[context_generator.py:160-168](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L160-L168)、[context_generator.py:205-267](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L205-L267)、[context_generator.py:311-315](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L311-L315)）

种子块采用随机抽样：总块数充足时最多抽取“目标数量 × `max_retries`”个，否则抽取目标数量。块质量由 `clarity`、`depth`、`structure`、`relevance` 四项评分的平均值构成；同步路径优先接受严格高于 `filter_threshold` 的块，连续 `max_retries` 个低质量块后接受最后一个作为兜底，块数不足时则评估全部抽样块而不执行过滤。（[context_generator.py:103-108](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L103-L108)、[context_generator.py:711-774](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L711-L774)、[context_generator.py:836-859](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L836-L859)）

上下文长度大于 1 时，以种子块的嵌入查询同文档集合，剔除种子自身、去重，并只加入相似度严格大于 `similarity_threshold` 的块；长度不超过 1 时直接把种子块包装成上下文。默认 `chunk_size=1024`、`chunk_overlap=0`、`max_context_length=3`、`min_context_length=1`，且 `chunk_overlap` 不得超过 `chunk_size - 1`。（[context_generator.py:529-599](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L529-L599)、[context_generator.py:110-128](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L110-L128)、[config.py:54-69](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L54-L69)）

### 输入资格、演化与输出

每个上下文生成候选输入后，`_rewrite_inputs` 使用 `critic_model` 评分：分数达到 `synthetic_input_quality_threshold` 就停止，否则结合上下文与反馈重写，最多执行 `max_quality_retries` 次；返回结果保留最后一次分数。`_evolve_input` 再按权重随机选择演化类型并重复 `num_evolutions` 次，支持推理、多上下文、具体化、约束、比较、假设与广度扩展七类模板。（[synthesizer.py:1554-1602](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1554-L1602)、[synthesizer.py:1608-1641](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1608-L1641)、[synthesizer.py:69-77](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L69-L77)）

当样式配置提供 `scenario`、`task` 或 `input_format` 时，演化后的输入还会按样式重写。最终 `Golden` 保存输入与上下文，并在 `additional_metadata` 中记录实际演化类型、合成输入质量、上下文质量及来源文件信息；`include_expected_output=True` 时再根据输入、上下文和输出格式生成 `expected_output`。（[synthesizer.py:812-883](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L812-L883)）

### 其他生成入口与配置

| 入口 | 输入与约束 | 输出或分支 |
|------|------------|-----------|
| `generate_goldens_from_contexts` | 接收现成的 `List[List[str]]`，按 `max_goldens_per_context` 控制每个上下文的候选数量，可附来源文件与块级来源信息。（[synthesizer.py:673-686](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L673-L686)） | 走“候选输入 → 质量重写 → 演化 → Golden”主链路。（[synthesizer.py:769-883](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L769-L883)） |
| `generate_goldens_from_goldens` | 提取现有 Golden 的上下文与来源；未显式设置样式时，从最多 10 个示例输入提取 `StylingConfig`。（[synthesizer.py:1398-1425](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1398-L1425)） | 有上下文则调用上下文生成；全部缺少上下文时改为从零生成，目标数量为原数量乘 `max_goldens_per_golden`。（[synthesizer.py:1426-1437](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1426-L1437)） |
| `generate_goldens_from_scratch` | 要求 `StylingConfig.scenario`、`task`、`input_format` 均非空；从零生成时移除 `Multi-context` 演化，因为该入口没有文档上下文。（[synthesizer.py:1272-1290](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1272-L1290)、[synthesizer.py:1355-1364](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1355-L1364)） | 生成输入、演化并构造仅带输入和演化元数据的 `Golden`；此入口不生成预期输出。（[synthesizer.py:1313-1347](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1313-L1347)） |
| `generate_conversational_goldens_from_contexts` | 使用 `ConversationalStylingConfig` 生成、筛选并演化 `scenario`，可生成预期对话结果。（[synthesizer.py:2659-2698](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L2659-L2698)、[synthesizer.py:2746-2779](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L2746-L2779)） | 构造 `ConversationalGolden`，元数据记录场景质量、来源和演化信息。（[synthesizer.py:2763-2779](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L2763-L2779)） |
| `generate_conversational_goldens_from_scratch` | 要求 `scenario_context`、`conversational_task`、`participant_roles` 均非空。（[synthesizer.py:2883-2895](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L2883-L2895)） | 生成并演化场景，构造带 `scenario` 与演化元数据的 `ConversationalGolden`；此入口不生成预期对话结果。（[synthesizer.py:2924-2958](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L2924-L2958)） |

主要配置默认值如下；`ContextConstructionConfig.__post_init__` 会在构造时初始化评判模型和嵌入模型。（[config.py:10-73](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L10-L73)）

| 配置类 | 关键默认值 |
|--------|------------|
| `FiltrationConfig` | 质量阈值 `0.5`，最多质量重试 `3` 次，`critic_model=None`。（[config.py:10-17](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L10-L17)） |
| `EvolutionConfig` | 每个样本演化 `1` 次，七种演化各占 `1/7` 权重。（[config.py:20-33](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L20-L33)） |
| `StylingConfig` | `scenario`、`task`、`input_format`、`expected_output_format` 默认均为 `None`。（[config.py:36-41](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L36-L41)） |
| `ConversationalStylingConfig` | 场景上下文、对话任务、参与者角色、场景格式、预期结果格式默认均为 `None`。（[config.py:44-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L44-L50)） |
| `ContextConstructionConfig` | 每文档最多 `3` 个、至少 `1` 个上下文；上下文长度 `1-3`；`chunk_size=1024`、`chunk_overlap=0`；质量阈值 `0.5`、相似度阈值 `0.0`、`max_retries=3`；默认不跨文件，跨文件时最多 `3` 个来源。（[config.py:53-69](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L53-L69)） |

合成结果可以转换为 pandas DataFrame 或通过 `save_as` 导出为 JSON、CSV、JSONL；导出方法返回完整文件路径。（[synthesizer.py:1772-1802](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1772-L1802)、[synthesizer.py:1886-1909](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L1886-L1909)）

Sources: [synthesizer.py:69-77](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L69-L77), [synthesizer.py:118-160](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L118-L160), [synthesizer.py:452-535](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L452-L535), [synthesizer.py:769-883](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py#L769-L883), [config.py:10-73](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py#L10-L73), [context_generator.py:529-599](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L529-L599), [context_generator.py:711-774](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py#L711-L774)
<!-- END:AUTOGEN deepeval_10_datasets_and_synthesis_generation -->

---

<!-- BEGIN:AUTOGEN deepeval_10_datasets_and_synthesis_remote -->
## Confident AI 数据交互

远程交互以 `EvaluationDataset.confident_api_key` 创建 `Api` 客户端。`push` 拒绝空数据集，根据单轮或多轮选择 `goldens` / `conversationalGoldens` 字段，携带 `finalized` 与可选 `version` 发送 POST；收到链接后打印信息并打开浏览器。`pull` 通过 GET 读取 `finalized`、`public` 与可选版本，保存数据集的 `_alias`、`_id`、`_version`，并根据响应是否含 `goldens` 判定多轮模式；它既可以直接填充 Golden，也可以用 `auto_convert_goldens_to_test_cases` 转换为测试用例。（[dataset.py:969-1009](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L969-L1009)、[dataset.py:1011-1087](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1011-L1087)）

| 操作 | 方法 | 远程行为与本地约束 |
|------|------|--------------------|
| 推送数据集 | `push` | POST 到数据集别名端点；空列表报错，请求前对 Golden 执行 API 准备并移除仅本地的期望字段。（[dataset.py:969-1002](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L969-L1002)） |
| 拉取数据集 | `pull` | GET 指定别名，可按版本、finalized、public 过滤；清空现有 Golden 与用例后重新填充。（[dataset.py:1011-1058](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1011-L1058)） |
| 创建版本 | `create_version` | POST 版本端点，更新本地别名、ID、版本并返回新版本号。（[dataset.py:1097-1116](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1097-L1116)） |
| 查询版本 | `get_versions` | GET 别名版本列表，返回 `List[DatasetVersion]`。（[dataset.py:1118-1126](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1118-L1126)） |
| 排队待标注 | `queue` | POST 待处理队列，空列表报错；单轮或多轮 Golden 装入 `APIQueueDataset`，同样剥离本地期望字段并移除 `None`。（[dataset.py:1128-1161](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1128-L1161)） |
| 删除数据集 | `delete` | DELETE 指定数据集别名。（[dataset.py:1169-1180](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1169-L1180)） |
| 更新 Golden | `update_golden` | PUT 指定 `goldenId` 与别名；要求 Golden 有 ID 且能取得别名，否则提示先拉取数据集或直接传入参数；请求体加入 `finalized` 并剥离本地期望字段。（[dataset.py:1182-1211](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1182-L1211)） |
| 删除 Golden | `delete_golden` | DELETE 指定 `goldenId` 与别名；接受 ID 字符串或 Golden 对象，缺少 ID/别名时同样提示先拉取或显式传入。（[dataset.py:1215-1235](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1215-L1235)） |

这里的“本地期望字段”指 `model` 与 `eval_mode`：`strip_local_expectation_fields` 在推送、排队和更新 Golden 前剥离它们。`Expectations` 序列化模型字段时只保留字符串名称，但远程包装流程仍显式删除评判模型与模式配置，因此不能假设这些本地执行选项会原样同步到 Confident AI。（[dataset.py:993-995](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L993-L995)、[dataset.py:1152-1154](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1152-L1154)、[dataset.py:1203-1204](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L1203-L1204)、[expectations.py:27-33](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py#L27-L33)）

`APIDataset.prepare_goldens_for_api` 与 `APIQueueDataset.prepare_goldens_for_api` 会在模型校验后遍历两类 Golden 并调用 `_prepare_for_api`。`Golden._prepare_for_api` 清空 `name`、收集图像映射，并把结构化检索上下文降为字符串；`ConversationalGolden._prepare_for_api` 还会对其 `turns` 中的检索上下文做相同转换。（[api.py:7-37](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/api.py#L7-L37)、[golden.py:318-325](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L318-L325)、[golden.py:463-472](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L463-L472)）

响应模型分工明确：`DatasetHttpResponse` 承载拉取时的 ID、版本与两类 Golden；`DatasetVersion` 承载版本 ID、版本号和创建时间；`DatasetVersionsHttpResponse` 包装版本列表；`CreateDatasetVersionHttpResponse` 只返回新版本的 ID 与版本号。远端 camelCase 字段通过 Pydantic 别名映射，例如 `conversationalGoldens`、`createdAt`。（[api.py:40-61](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/api.py#L40-L61)）

Sources: [dataset.py:969-1235](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py#L969-L1235), [api.py:7-61](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/api.py#L7-L61), [golden.py:318-325](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L318-L325), [golden.py:463-472](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py#L463-L472)
<!-- END:AUTOGEN deepeval_10_datasets_and_synthesis_remote -->

---

## Sources

- [deepeval/dataset/dataset.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/dataset.py)
- [deepeval/dataset/golden.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/golden.py)
- [deepeval/dataset/expectations.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/expectations.py)
- [deepeval/dataset/api.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/dataset/api.py)
- [deepeval/synthesizer/synthesizer.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/synthesizer.py)
- [deepeval/synthesizer/config.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/config.py)
- [deepeval/synthesizer/chunking/context_generator.py](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/synthesizer/chunking/context_generator.py)
