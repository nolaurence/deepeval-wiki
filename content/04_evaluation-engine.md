<!-- PAGE_ID: deepeval_04_evaluation_engine -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [evaluate.py:84-421](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L84-L421)：`assert_test`、`evaluate` 与结果收尾。
- [e2e.py:155-1000](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L155-L1000)：同步与异步端到端执行。
- [agentic.py:75-557](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L75-L557)：轨迹与 Span 的深度优先评估。
- [loop.py:150-540](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L150-L540)：同步与异步迭代器式轨迹评估。
- [configs.py:7-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L47)：异步、展示、缓存与错误配置。
- [cache.py:31-553](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L31-L553)：缓存键、配置匹配与磁盘持久化。
- [retry_policy.py:73-689](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L73-L689)：外层预算、单次尝试超时与模型重试策略。

</details>

# 评估执行引擎

> **Related Pages**: [[系统架构|02_architecture.md]], [[测试用例与结果模型|06_test-case-and-results.md]], [[追踪与可观测性|07_tracing.md]]

---

<!-- BEGIN:AUTOGEN deepeval_04_evaluation_engine_entry -->
## evaluate 与 assert_test

`evaluate` 是批量评估入口，接收单轮 `LLMTestCase` 或多轮 `ConversationalTestCase` 列表；`assert_test` 是单用例断言入口，并额外支持“仅传 `golden`、从当前 Trace 构造评估”的路径。二者共用端到端执行器，但结果处理方式不同：`evaluate` 返回 `EvaluationResult` 并完成测试运行收尾，`assert_test` 根据结果抛出 `AssertionError`，或将 flaky 用例失败降级为警告（[evaluate.py:84-95](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L84-L95), [evaluate.py:160-218](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L160-L218), [evaluate.py:221-243](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L221-L243)）。

### 输入准备与执行分流

`evaluate` 先调用 `validate_evaluate_inputs` 和 `check_valid_test_cases_type`，再校验分类器、规范化并验证 MCP 服务器；如果用例包含 `expectations`，执行器会通过 `with_expectation_evaluators` 将期望评测器纳入指标列表。没有任何本地指标、分类器或期望、但指定了 `metric_collection` 时，入口改为构造 `APIEvaluate` 并向 Confident AI 的评估端点发送 POST 请求，这是远程执行而非本地执行（[evaluate.py:244-262](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L244-L262), [evaluate.py:391-421](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L391-L421), [e2e.py:170-174](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L170-L174)）。

`assert_test` 使用固定的 `AsyncConfig(throttle_value=0, max_concurrent=100)`，且默认 `run_async=True`；本地执行时，若提供 `metrics` 而用例没有 `expectations`，会要求至少一个指标设置阈值。注意 `assert_test` 的 `golden` 分支优先于普通 `test_case` 分支，且该 Trace 分支当前不读取 `run_async`，直接调用 `_assert_test_from_current_trace`（[evaluate.py:107-145](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L107-L145)）。

```mermaid
sequenceDiagram
    autonumber
    participant Caller as 调用方
    participant Entry as 评估入口
    participant Validator as 输入校验
    participant Runner as 端到端执行器
    participant Manager as TestRunManager
    participant Result as 结果与断言

    Caller->>Entry: evaluate 列表或 assert_test 单例
    Entry->>Validator: 校验用例、指标、分类器与 MCP
    Validator-->>Entry: 校验通过
    Entry->>Entry: 注入期望评测器并选择同步或异步
    Entry->>Runner: 执行用例、指标与分类器
    Runner->>Manager: 更新 TestRun 并记录用例结果
    Runner-->>Entry: 返回 TestResult 列表
    Entry->>Manager: 保存临时结果并完成运行收尾
    alt evaluate
        Manager-->>Result: 返回 EvaluationResult
        Result-->>Caller: 结果、云端链接与运行 ID
    else assert_test
        Result->>Result: 检查 success 与失败项
        alt 非 flaky 且 success 为 False
            Result-->>Caller: 抛出 AssertionError
        else flaky 且 success 为 False
            Result-->>Caller: 发出 warnings.warn
        else success 为 True 或 None
            Result-->>Caller: 不抛出失败断言
        end
    end
```

上图把两个公共入口共用的“校验 → 执行 → 更新运行 → 结果处理”路径画在一起；它不表示 `assert_test` 会调用 `evaluate`。`success is None` 被显式视为“尚未产生判定”，而不是失败，因此不能据此触发断言失败（[evaluate.py:131-158](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L131-L158), [evaluate.py:160-162](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L160-L162), [evaluate.py:284-317](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L284-L317)）。

### 结果收尾与 CLI 边界

本地 `evaluate` 在计时后按 `DisplayConfig` 渲染终端报告；`file_output_dir` 非空时仅支持 `html` 或 `md`，其他类型抛出 `ValueError`。随后保存临时 TestRun：非 CLI 模式调用 `wrap_up_test_run` 获取云端链接和运行 ID；CLI 模式提前返回空链接与空 ID，把最终上传和持久化留给 CLI 在 pytest 结束后统一执行，避免重复收尾。`_skip_reset=True` 时则只累加 `run_duration`、保存临时文件并返回（[evaluate.py:310-390](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L310-L390)）。

Sources: [evaluate.py:84-218](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L84-L218), [evaluate.py:221-421](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L221-L421), [e2e.py:170-184](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L170-L184)
<!-- END:AUTOGEN deepeval_04_evaluation_engine_entry -->

---

<!-- BEGIN:AUTOGEN deepeval_04_evaluation_engine_sync_async -->
## 同步与异步执行

执行引擎按用例类型分派：`LLMTestCase` 使用 `BaseMetric`，`ConversationalTestCase` 使用 `BaseConversationalMetric`，分类器是两条路径之外的附加评估来源。没有适用指标且没有分类器的用例会被跳过，不产生该用例的 `TestResult`（[e2e.py:193-231](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L193-L231), [e2e.py:559-624](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L559-L624)）。

### 两条执行路径

| 维度 | 同步路径 `execute_test_cases` | 异步路径 `a_execute_test_cases` |
|------|------------------------------|--------------------------------|
| 用例调度 | 在单个 `for` 循环中依次执行用例 | 为每个可执行用例创建 Task，由信号量限制并发 |
| 并发参数 | 无 `AsyncConfig` 参数，不读取 `max_concurrent` | `max_concurrent` 创建 `asyncio.Semaphore`；每个用例 Task 在获取信号量后套用外层截止时间 |
| 提交节流 | 不使用 `throttle_value` | 每次提交用例后 `await asyncio.sleep(throttle_value)` |
| 指标隔离 | 直接设置传入指标的 `async_mode=False` | 按用例复制指标和分类器，避免不同并发用例共享可变状态 |
| 批量系统指标 | 同步调用 `measure_system_one_batch` | 异步调用 `a_measure_system_one_batch`，其余指标交给 `measure_metrics_with_indicator` |
| 整批等待 | 不适用 | 以 `get_gather_timeout()` 包裹 `asyncio.gather(*tasks)`；超时后取消并回收未完成任务 |

以上差异来自同步函数的顺序循环、异步函数的 Task 创建与信号量包装，以及两种指标执行入口；异步路径并不改变同步路径的顺序语义（[e2e.py:208-231](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L208-L231), [e2e.py:493-542](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L493-L542), [e2e.py:570-642](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L570-L642), [e2e.py:772-803](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L772-L803)）。

```mermaid
graph TD
    A["评估入口"] --> B{"async_config.run_async"}
    B -->|"False"| C["同步 execute_test_cases"]
    B -->|"True"| D["事件循环 run_until_complete"]
    D --> E["异步 a_execute_test_cases"]
    C --> F["按输入顺序逐用例执行"]
    E --> G["筛选指标并复制当前用例状态"]
    G --> H["创建 Task"]
    H --> I["获取 max_concurrent 信号量"]
    I --> J["套用单用例外层截止时间"]
    J --> K{"存在整批系统指标"}
    K -->|"是"| L["执行批量指标"]
    K -->|"否"| M["跳过批量执行"]
    L --> N["执行剩余指标与分类器"]
    M --> N
    F --> N
    N --> O["更新 TestRun 与 TestResult"]
    E --> P["gather 全部 Task 并施加整批超时"]
    P --> Q{"整批超时且不忽略错误"}
    Q -->|"是"| R["取消任务并重新抛出"]
    Q -->|"否"| O
    O --> S["汇总结果并返回"]
```

异步并发不是无限并行：默认 `AsyncConfig` 为 `run_async=True`、`throttle_value=0`、`max_concurrent=20`，构造时拒绝小于 1 的并发数和小于 0 的节流值。`assert_test` 虽复用异步执行器，但单用例场景下固定为 100 并发上限和 0 节流，覆盖了默认配置（[configs.py:7-17](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L17), [evaluate.py:107](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L107)）。

### 单用例内部与结果顺序

同步路径在每个用例开始设置外层截止时间，并在 `finally` 中恢复；异步路径的截止时间包在信号量内部，只有真正取得执行槽位的用例才开始计算该预算。异步结果通过共享的 `test_results.append(...)` 收集，因此返回列表体现任务完成追加的顺序，而不是显式按原始输入索引排序（[e2e.py:256-267](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L256-L267), [e2e.py:513-517](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L513-L517), [e2e.py:880](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L880)）。

Sources: [e2e.py:155-231](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L155-L231), [e2e.py:493-721](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L493-L721), [e2e.py:724-1000](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L724-L1000), [configs.py:7-17](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L17)
<!-- END:AUTOGEN deepeval_04_evaluation_engine_sync_async -->

---

<!-- BEGIN:AUTOGEN deepeval_04_evaluation_engine_agentic -->
## 智能体轨迹评估

轨迹评估不是只对最终输出跑一次指标，而是先评估 Trace 层，再沿 Span 树做深度优先遍历，分别执行 Trace 和组件上声明的指标。`_a_execute_agentic_test_case` 接收 `Golden` 与当前 `Trace`，从 Trace 输出、上下文、检索上下文、工具等信息构造 `LLMTestCase`，并把数据集别名、ID 和版本一并带过去（[agentic.py:75-156](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L75-L156)）。

### 执行顺序与多根 Trace

异步路径严格先调用 `_a_execute_trace_test_case`，再对每个根 Span 创建 DFS 任务。DFS 先执行当前 Span 的指标，再并发收集并等待子 Span 任务；源码注释说明 OTel 集成可能产生多个逻辑根，因此遍历的是全部 `root_spans`，而不是仅第一个根（[agentic.py:145-217](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L145-L217)）。

同步迭代器 `execute_agentic_test_cases_from_loop` 的顺序不同：它在每个 `Golden` 的 `Observer` 上下文中 `yield golden`，等用户代码返回后读取当前 Trace，先执行 Trace 级指标，再用同步 `dfs` 对根 Span 递归；同步 `dfs` 先访问子节点，再计算当前 Span 的指标（[loop.py:181-205](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L181-L205), [loop.py:238-278](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L238-L278), [loop.py:384-452](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L384-L452)）。

### Trace 与 Span 的输入构建

Trace 级测试用例优先取 Trace 的 `input`，缺失时使用 API 测试用例的输入；`actual_output` 则取 Trace 输出。Span 级只有 `span.input` 为真值时才构造普通 `LLMTestCase`。当指标声明 `requires_trace=True` 时，即使没有普通测试用例，也会创建占位用例，并把嵌套 Span 字典挂到 `_trace_dict`；随后调用 `_attach_span_tree` 补充树上下文（[agentic.py:379-436](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L379-L436), [agentic.py:476-545](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L476-L545)）。

`_a_execute_span_test_case` 会先把 Span 转成 API 对象，并按 `AgentSpan`、`LlmSpan`、`RetrieverSpan`、`ToolSpan` 或普通 `BaseSpan` 放入对应列表；指标结果写入 `api_span.metrics_data`，同时更新 API 测试用例状态。Trace 级结果既写入 `trace_api.metrics_data`，也合并到 `api_test_case`（[agentic.py:338-373](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L338-L373), [agentic.py:438-446](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L438-L446), [agentic.py:547-557](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L547-L557)）。

### 错误、取消与结果合并

- **Trace 或 Span 已报错**：跳过其指标执行，但仍继续遍历并填充 `trace_api.*_spans`，以便在仪表盘诊断；被跳过的 Span 标记 `ERRORED` 并记录 Span 或 Trace 的错误（[agentic.py:174-175](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L174-L175), [agentic.py:194-217](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L194-L217), [agentic.py:364-373](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L364-L373)）。
- **缺少评估输入**：非 `requires_trace` 的指标若拿不到测试用例，会把对应 API 对象标记为错误；Trace 层会设置 `Trace`、`TraceApi` 及首个根 Span 的错误状态（[agentic.py:393-408](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L393-L408), [agentic.py:497-515](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L497-L515)）。
- **评估被取消**：为尚未结束、尚无错误的 Trace 指标补写 `success=False` 和取消/超时错误信息；仅当 `ignore_errors=False` 时重新抛出 `CancelledError`（[agentic.py:227-262](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L227-L262)）。
- **结果去重**：`finally` 生成主结果，并从 `trace_api` 提取 Trace 结果，经 `filter_duplicate_results` 过滤后追加；若主结果仍无判定则标记失败（[agentic.py:292-333](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L292-L333)）。

同步迭代器还有“完全没有指标来源”的后置检查：只有既没有 Golden 期望，也没有 Trace、Span 或外部测试用例指标时，才抛出 `NoMetricsError`；该检查放在迭代结束后，因为 Span 指标只有用户代码执行后才可见（[loop.py:113-147](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L113-L147), [loop.py:469-479](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L469-L479)）。

Sources: [agentic.py:75-217](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L75-L217), [agentic.py:227-557](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L227-L557), [loop.py:113-147](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L113-L147), [loop.py:181-505](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L181-L505)
<!-- END:AUTOGEN deepeval_04_evaluation_engine_agentic -->

---

<!-- BEGIN:AUTOGEN deepeval_04_evaluation_engine_cache -->
## 缓存、错误与超时

评估可靠性由三层策略共同决定：缓存决定能否复用已完成结果，`ErrorConfig` 决定指标错误是否中止流程，超时与重试策略分别限制单次任务和模型供应商调用。缓存写开关还直接控制 TestRun 的 `save_to_disk`，因此它不只是结果复用开关（[e2e.py:170-183](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L170-L183)）。

### 缓存键与复用条件

`CacheConfig` 默认 `write_cache=True`、`use_cache=False`，即默认写入但不读取已有缓存。单轮用例的缓存键由 `input`、`actual_output`、`expected_output`、`context`、`retrieval_context` 与 `hyperparameters` 序列化得到；存在期望时，还加入期望的 JSON 表示和 `expectation_evidence(test_case)`。分类结果按无错误的分类记录复用，标签发现模式不读缓存；对话式用例路径不接入该用例缓存（[configs.py:38-41](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L38-L41), [cache.py:148-215](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L148-L215), [cache.py:433-453](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L433-L453), [e2e.py:358-370](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L358-L370)）。

命中用例缓存后，指标仍须名称相同且配置匹配才复用该指标行。比较字段包括 `threshold`、`evaluation_model`、`strict_mode`、`include_reason`、`n`、`language`、`embeddings`、`evaluation_params`、`assessment_questions`、`evaluation_steps`、`rubric` 和 `expected_schema`；`evaluation_steps` 对 GEval 还有 `criteria` 的专门比较分支。源码同时标注这套配置比较对自定义指标并不完善（[cache.py:358-430](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L358-L430)）。

缓存目录使用 `.deepeval-cache.json`，运行中还维护 `.temp-deepeval-cache.json`；同步和异步用例在完成后分别写正式与临时缓存。读取和写入使用 `portalocker` 文件锁；只读环境或缺少 `portalocker` 时跳过磁盘缓存。读取遇到锁竞争或 JSON 损坏不会直接当作评估失败：锁竞争仅打印到标准错误，解析失败则重建缓存（[cache.py:31-42](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L31-L42), [cache.py:263-328](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L263-L328), [e2e.py:428-445](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L428-L445), [e2e.py:867-878](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L867-L878)）。

### 错误策略

`ErrorConfig` 只有两个默认均为 `False` 的字段：`ignore_errors` 和 `skip_on_missing_params`。它们被传入同步/异步指标执行和分类执行路径；例如端到端执行器在用例超时时，只有 `ignore_errors=False` 才重新抛出，异步整批 `gather` 超时也遵循同一规则（[configs.py:44-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L44-L47), [e2e.py:308-316](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L308-L316), [e2e.py:408-426](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L408-L426), [e2e.py:712-719](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L712-L719)）。

指标一旦产生 `error`，该结果不会写入新缓存条目；成功或无错误的结果才被复制进 `CachedMetricData`，并将缓存副本的 `evaluation_cost` 置为 0。分类缓存复用还要求缓存的 `classification.error is None`，且分类器配置完全相同（[e2e.py:322-333](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L322-L333), [e2e.py:837-850](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L837-L850), [cache.py:447-453](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L447-L453)）。

### 超时边界与软取消

同步用例在开始执行前调用 `set_outer_deadline(get_per_task_timeout_seconds())`，再通过 `run_sync_with_timeout` 包裹整个用例。超时时当前未完成指标标记失败，尚未轮到的指标标记为 `Skipped due to case timeout.`；未完成分类器也会补错误。无论成功或失败，最终都会尽量补齐 `MetricData`、更新 TestRun 并恢复外层截止时间（[e2e.py:256-267](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L256-L267), [e2e.py:407-470](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L407-L470)）。

同步超时是**软超时**：工作在线程中运行，超时后调用方收到 `TimeoutError`，但线程不能被强制终止，会继续执行直到完成并释放信号量。工作线程总数由 `DEEPEVAL_TIMEOUT_THREAD_LIMIT` 对应的 `BoundedSemaphore` 限制；`DEEPEVAL_DISABLE_TIMEOUTS`、`timeout_seconds` 为 0/None 或非正数时直接在当前线程调用函数（[retry_policy.py:514-565](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L514-L565), [retry_policy.py:567-627](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L567-L627)）。

异步用例由 `_await_with_outer_deadline` 施加单任务截止时间；其 `CancelledError` 处理会区分超时是否已被 `DEEPEVAL_DISABLE_TIMEOUTS` 关闭，并据此选择“超时/取消”或“可能来自外部编排/手动取消”的错误文案。整批执行另有 `get_gather_timeout()`，超时会取消并回收所有未完成 Task（[e2e.py:513-517](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L513-L517), [e2e.py:804-828](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L804-L828), [e2e.py:628-642](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L628-L642)）。

### 模型重试策略

`retry_policy.py` 面向模型供应商 SDK，而不是测试用例调度器。`ErrorPolicy` 将认证异常视为不可重试，限流异常默认可重试，但命中 `insufficient_quota` 等不可重试代码时立即失败；网络与内置超时异常可重试，带 `status_code` 的 HTTP 异常仅在 5xx 且 `retry_5xx=True` 时重试，其余异常默认不重试（[retry_policy.py:152-173](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L152-L173), [retry_policy.py:279-332](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L279-L332)）。

OpenAI 及其兼容网关共用 OpenAI 异常策略，Azure、DeepSeek、Kimi、Local、OpenRouter、Portkey 均映射到该策略；Bedrock、Anthropic、Google/Gemini、Grok、Ollama、语音供应商和 TypeSafe 另有分类规则。`get_retry_policy_for` 在用户通过 `DEEPEVAL_SDK_RETRY_PROVIDERS` 指定供应商自行重试时返回 `None`；没有可用策略时 Tenacity 不重试（[retry_policy.py:737-777](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L737-L777), [retry_policy.py:1066-1088](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L1066-L1088), [retry_policy.py:387-421](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L387-L421)）。

每次供应商尝试还受 `DEEPEVAL_PER_ATTEMPT_TIMEOUT_SECONDS` 约束：若其值大于 0，则取“单次配置”与“外层剩余预算”的较小值；若为 0/None，则不启用内层 `wait_for`，只依赖外层任务上限。外层预算通过 `ContextVar` 保存单调时钟截止时间，且必须在 `finally` 中恢复，防止嵌套评估之间泄漏时间限制（[retry_policy.py:73-144](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L73-L144), [retry_policy.py:630-687](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L630-L687)）。

Sources: [configs.py:38-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L38-L47), [cache.py:31-553](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L31-L553), [e2e.py:256-470](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L256-L470), [e2e.py:628-878](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L628-L878), [retry_policy.py:73-689](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L73-L689)
<!-- END:AUTOGEN deepeval_04_evaluation_engine_cache -->

---

## Sources

- [evaluate.py:84-421](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L84-L421)：公共评估入口、断言行为、远程评估分支与结果收尾。
- [e2e.py:155-1000](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L155-L1000)：同步/异步用例调度、指标与分类执行、缓存写入和超时处理。
- [agentic.py:75-557](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/agentic.py#L75-L557)：Trace/Span 指标输入构建、DFS 调度、错误状态和结果去重。
- [loop.py:150-540](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/loop.py#L150-L540)：同步/异步迭代器、Trace 上下文、Span 递归与无指标检查。
- [configs.py:7-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L47)：四类评估配置的字段与默认值。
- [cache.py:31-553](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/test_run/cache.py#L31-L553)：缓存文件、键生成、指标配置比较与文件锁。
- [retry_policy.py:73-689](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/models/retry_policy.py#L73-L689)：外层截止时间、软超时与供应商重试策略。

所有源码链接固定到提交 `125713992704a3c556166c72aae71298326a30e8`。
