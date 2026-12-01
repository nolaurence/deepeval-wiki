<!-- PAGE_ID: deepeval_05_metrics -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [base_metric.py:1-348](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L1-L348)
- [__init__.py:1-222](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L1-L222)
- [g_eval.py:54-384](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L54-L384)
- [__init__.py:1-198](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/__init__.py#L1-L198)
- [base_classifier.py:1-217](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L1-L217)
- [qag.py:44-272](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/qag.py#L44-L272)
- [decision.py:55-60](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/decision.py#L55-L60)
- [generation.py:91-142](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/generation.py#L91-L142)
- [exact_match.py:12-83](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/exact_match/exact_match.py#L12-L83)
- [pattern_match.py:13-92](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/pattern_match/pattern_match.py#L13-L92)
- [answer_relevancy.py:41-331](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L41-L331)
- [hallucination.py:41-288](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/hallucination/hallucination.py#L41-L288)
- [faithfulness.py:66-414](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/faithfulness/faithfulness.py#L66-L414)

</details>

# 指标体系

> **Related Pages**: [[评估执行引擎|04_evaluation-engine.md]], [[测试用例与结果模型|06_test-case-and-results.md]], [[数据集与合成|10_datasets-and-synthesis.md]]

---

<!-- BEGIN:AUTOGEN deepeval_05_metrics_model -->
## 指标模型与阈值

DeepEval 的指标接口按评估对象分为三类：单轮 `BaseMetric`、多轮 `BaseConversationalMetric` 与成对比较 `BaseArenaMetric`。前两者要求实现同步 `measure` 和异步 `a_measure`，返回分数；Arena 版本要求返回字符串，并把通过判定留给具体实现。三者都继承 `PromptMixin`，可由自定义模板或内置模板解析器生成提示词（[base_metric.py:72-108](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L72-L108)、[base_metric.py:152-170](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L152-L170)、[base_metric.py:242-272](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L242-L272)、[base_metric.py:316-328](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L316-L328)）。

```mermaid
classDiagram
    class PromptMixin {
        +_get_prompt(method, kwargs) str
    }
    class BaseMetric {
        <<abstract>>
        +threshold Optional float
        +score Optional float
        +success Optional bool
        +measure(test_case) float
        +a_measure(test_case) float
        +is_successful() Optional bool
    }
    class BaseConversationalMetric {
        <<abstract>>
        +threshold Optional float
        +score Optional float
        +measure(test_case) float
        +a_measure(test_case) float
        +is_successful() Optional bool
    }
    class BaseArenaMetric {
        <<abstract>>
        +measure(test_case) str
        +a_measure(test_case) str
        +is_successful() bool
    }
    PromptMixin <|-- BaseMetric
    PromptMixin <|-- BaseConversationalMetric
    PromptMixin <|-- BaseArenaMetric
```

分数与通过状态是不同字段：`threshold` 是可选的最低通过分数，`score` 保存本次测量结果，`reason` 保存解释，`score_breakdown` 可保存细分结果，`success` 保存判定。`BaseMetric.is_successful()` 的规则是：未设置阈值时返回 `None`；已有错误时返回 `False`；否则要求 `score >= threshold`，比较出现类型错误时也返回 `False`。多轮基类实现相同规则（[base_metric.py:111-131](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L111-L131)、[base_metric.py:172-182](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L172-L182)、[base_metric.py:206-224](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L206-L224)、[base_metric.py:262-272](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L262-L272)）。

指标还携带 `evaluation_model`、`evaluation_cost`、输入输出 token 数、`verbose_logs`、`skipped` 与 `flaky` 等运行状态。执行层要求至少存在一个“非 flaky 且阈值不为 `None`”的指标，否则拒绝给出整例通过/失败结论；`flaky=True` 的指标不承担这一判定职责（[base_metric.py:118-144](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L118-L144)、[metrics.py:32-44](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/metrics.py#L32-L44)）。

阈值方向不能只看指标名称。仓库已把部分历史指标统一为“1 分通过、0 分失败、阈值是最低分”的方向；`HallucinationMetric` 初始化时会调用方向迁移警告，提醒旧调用方复核既有阈值（[metrics.py:10-29](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/metrics.py#L10-L29)、[hallucination.py:65-66](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/hallucination/hallucination.py#L65-L66)）。

Sources: [base_metric.py:72-182](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L72-L182), [base_metric.py:206-328](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L206-L328), [metrics.py:10-67](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/metrics.py#L10-L67), [hallucination.py:65-66](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/hallucination/hallucination.py#L65-L66)
<!-- END:AUTOGEN deepeval_05_metrics_model -->

---

<!-- BEGIN:AUTOGEN deepeval_05_metrics_catalog -->
## 内置指标分类

`deepeval.metrics.__all__` 同时是公开导出清单和分类依据：文件中的注释明确划分了 Non-LLM、Core、RAG、MCP、Content quality、Safety and compliance、Task-specific、Agentic、Conversational、Multimodal 和 Voice 等组。下表只摘录代表性成员，不穷举全部指标（[__init__.py:117-189](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L117-L189)）。

| 导出分组 | 代表指标 | 评估对象或用途 |
| --- | --- | --- |
| Non-LLM metrics | `ExactMatchMetric`、`PatternMatchMetric` | 直接比较输出文本或正则全文匹配，不调用评判模型（[exact_match.py:12-71](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/exact_match/exact_match.py#L12-L71)、[pattern_match.py:13-80](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/pattern_match/pattern_match.py#L13-L80)） |
| Core metrics | `GEval`、`JevEval`、`ArenaGEval`、`DAGMetric` | 自定义评判、图结构评估及成对比较等通用形式（[__init__.py:126-135](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L126-L135)） |
| RAG metrics | `AnswerRelevancyMetric`、`FaithfulnessMetric`、`ContextualRecallMetric` | 答案相关性、检索上下文支持度及上下文召回等检索评估（[__init__.py:136-141](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L136-L141)） |
| Content quality metrics | `HallucinationMetric`、`BiasMetric`、`SummarizationMetric` | 事实一致性、偏见与摘要质量等内容维度（[__init__.py:146-150](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L146-L150)） |
| Safety and compliance metrics | `PIILeakageMetric`、`MisuseMetric`、`ToolPermissionMetric` | 隐私泄露、滥用与工具权限等风险检查（[__init__.py:151-157](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L151-L157)） |
| Agentic metrics | `ToolCorrectnessMetric`、`PlanAdherenceMetric`、`GoalAccuracyMetric` | 工具调用、计划遵循与目标完成等智能体行为评估（[__init__.py:165-173](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L165-L173)） |
| Conversational metrics | `TurnRelevancyMetric`、`ConversationCompletenessMetric` | 多轮对话中的轮次相关性与整体完整性（[__init__.py:174-182](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L174-L182)） |
| Multimodal / Voice metrics | `ImageCoherenceMetric`、`VoiceNaturalnessMetric`、`ResponseLatencyMetric` | 图像与语音等非纯文本输入输出评估（[__init__.py:183-213](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L183-L213)） |

这些分组是面向用途的组织方式，并不意味着同一组采用相同算法。例如 `ExactMatchMetric` 对去除首尾空白后的期望输出与实际输出做字符串相等比较，而 `PatternMatchMetric` 使用正则 `fullmatch`；`AnswerRelevancyMetric` 则先从实际输出提取陈述，再针对输入逐条生成相关性判定（[exact_match.py:48-60](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/exact_match/exact_match.py#L48-L60)、[pattern_match.py:58-67](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/pattern_match/pattern_match.py#L58-L67)、[answer_relevancy.py:105-116](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L105-L116)）。

Sources: [__init__.py:117-222](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/__init__.py#L117-L222), [exact_match.py:48-60](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/exact_match/exact_match.py#L48-L60), [pattern_match.py:58-67](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/pattern_match/pattern_match.py#L58-L67), [answer_relevancy.py:105-116](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L105-L116)
<!-- END:AUTOGEN deepeval_05_metrics_catalog -->

---

<!-- BEGIN:AUTOGEN deepeval_05_metrics_llm_judge -->
## LLM-as-a-Judge 流程

LLM-as-a-Judge 不是单一接口，而是多条共享模型调用基础设施的评判路径。`GEval` 用自然语言 `criteria` 或显式 `evaluation_steps` 定义标准，再用 `evaluation_params` 选择测试用例字段；`rubric` 可给出带期望结果的分数区间。未提供 `evaluation_params` 时，当前 `GEval` 改为评估 trace，并要求测试用例带有 trace 数据（[g_eval.py:54-98](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L54-L98)、[g_eval.py:214-249](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L214-L249)、[utils.py:35-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/utils.py#L35-L50)）。

下面的时序以 `GEval.measure(..., async_mode=False)` 的普通单轮路径为例；同步与异步入口分别进入对应的步骤生成和评分辅助函数（[g_eval.py:100-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L100-L165)、[g_eval.py:167-212](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L167-L212)）。

```mermaid
sequenceDiagram
    autonumber
    participant Caller as 调用方
    participant Metric as GEval
    participant Model as 评判模型
    participant Result as 指标结果
    Caller->>Metric: measure(test_case)
    Metric->>Metric: 校验参数与评判标准
    Metric->>Model: 请求生成评估步骤
    Model-->>Metric: steps 列表
    Metric->>Metric: 组装评分提示词
    Metric->>Model: 请求 ReasonScore
    Model-->>Metric: 原始分数与理由
    Metric->>Metric: 概率加权或 schema 提取
    Metric->>Metric: 归一化分数
    Metric->>Metric: 应用 threshold 并保存 reason
    Metric-->>Result: score、success、reason
    Metric-->>Caller: 返回 score
```

具体实现分为五个要点：

1. **校验与输入选择**：`criteria` 与 `evaluation_steps` 至少提供一个；普通单轮路径要求 `evaluation_params` 非空，并检查对应测试用例字段。默认 `threshold=0.5`，`strict_mode=True` 时阈值被强制为 `1`（[g_eval.py:55-76](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L55-L76)、[g_eval.py:91-93](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L91-L93)、[utils.py:185-217](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/utils.py#L185-L217)）。
2. **生成步骤**：已提供非空 `evaluation_steps` 时直接复用；否则用 `Steps` schema 请求评判模型生成步骤。提示词内容随普通测试用例与 trace 两种模式切换（[g_eval.py:251-263](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L251-L263)、[g_eval.py:320-342](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L320-L342)、[schema.py:5-17](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/schema.py#L5-L17)）。
3. **组装评分输入**：普通路径按 `evaluation_params` 从测试用例取值，附上编号后的步骤、rubric、分数范围与可选上下文；trace 路径改为序列化 `_trace_dict`，并使用 strict 或非 strict 的 trace 模板（[g_eval.py:265-318](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L265-L318)）。
4. **解析分数**：模型支持 log probabilities 时先请求原始响应，非 strict 模式可用候选分数 token 的概率加权，失败或模型不支持时退回 `ReasonScore` schema 路径。最终结果仍提取为 `(score, reason)`（[decision.py:606-660](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/decision.py#L606-L660)、[generation.py:102-142](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/generation.py#L102-L142)）。
5. **归一化与判定**：非 strict 模式按 `(g_score - score_range[0]) / score_range_span` 把原始分映射到 `[0, 1]`；strict 模式保留整数分。随后调用 `is_successful()`，保存 `reason` 并返回 `score`（[g_eval.py:145-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L145-L165)、[g_eval.py:194-212](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L194-L212)）。

`GEval` 的评分被设计为纯 LLM 路径，不请求 System One 模型；DAG 类判定则可以在配置的 eval mode 下使用 System One。底层同步/异步辅助函数会调用 `generate_with_schema` / `a_generate_with_schema`，按返回类型直接提取 schema 字段，或先解析 JSON 再提取（[decision.py:55-60](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/decision.py#L55-L60)、[decision.py:591-597](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/decision.py#L591-L597)、[generation.py:145-179](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/generation.py#L145-L179)）。

另一条典型路径是 QAG 逐项判定：指标先选择 `YES_NO` 或 `YES_NO_BORDERLINE` 词表，再让模型对陈述、主张或上下文返回逐项 verdict；`score_qag_verdicts` 计算通过项占比。`AnswerRelevancyMetric` 把 `YES` 与 `BORDERLINE` 都计为通过；`FaithfulnessMetric` 默认同样接受两者，但启用 `penalize_ambiguous_claims` 时只接受 `YES`（[qag.py:44-55](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/qag.py#L44-L55)、[qag.py:113-138](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/qag.py#L113-L138)、[answer_relevancy.py:326-331](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L326-L331)、[faithfulness.py:408-414](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/faithfulness/faithfulness.py#L408-L414)）。

Sources: [g_eval.py:54-384](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L54-L384), [generation.py:91-179](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/generation.py#L91-L179), [decision.py:591-696](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/decision.py#L591-L696), [qag.py:44-138](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/utils/qag.py#L44-L138), [answer_relevancy.py:326-331](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L326-L331), [faithfulness.py:408-414](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/faithfulness/faithfulness.py#L408-L414)
<!-- END:AUTOGEN deepeval_05_metrics_llm_judge -->

---

<!-- BEGIN:AUTOGEN deepeval_05_metrics_custom -->
## 自定义指标与分类器

### 自定义指标

自定义单轮指标继承 `BaseMetric` 并实现 `measure` 与 `a_measure`；多轮指标继承 `BaseConversationalMetric`，输入类型相应变为 `ConversationalTestCase`。实现应写入 `score`，并按需写入 `reason`、细分结果和成本信息，再通过 `is_successful()` 生成 `success`；现有内置指标正是按这一顺序完成测量（[base_metric.py:152-182](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L152-L182)、[base_metric.py:242-272](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L242-L272)、[hallucination.py:145-152](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/hallucination/hallucination.py#L145-L152)）。

需要自定义评判标准时，可以直接使用 `GEval`：传入 `name`、`evaluation_params` 与 `criteria` 或 `evaluation_steps`，也可提供 `Rubric(score_range=..., expected_outcome=...)`。rubric 区间必须落在 0–10，按起点排序后不得相互重叠；不提供 rubric 时使用框架默认分数范围（[g_eval.py:55-83](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L55-L83)、[utils.py:35-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/utils.py#L35-L50)、[utils.py:220-240](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/utils.py#L220-L240)）。

需要改变提示词时，`PromptMixin` 优先查找实例的 `evaluation_template` 上对应方法，未找到则按模板 bundle 和类名解析；可通过 `make_template_class` 创建模板类。构造参数可按类签名过滤后传给模板方法（[base_metric.py:72-108](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L72-L108)、[g_eval.py:48-51](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L48-L51)）。

### 分类器

分类器与指标是并列的评估原语。`BaseClassifier` 不继承 `BaseMetric`，而是共享 `PromptMixin`，并使用独立的 `classifiers` 模板 bundle 与 `classification_template` 属性。它要求实现同步 `classify` 和异步 `a_classify`，可接收单轮或多轮测试用例；单标签结果写入 `label`，多标签结果写入 `classifications`，`label` 是第一个标签（[base_classifier.py:74-149](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L74-L149)）。

| 配置或结果 | 含义 |
| --- | --- |
| `labels: List[Label]` | 声明可分配标签；每个 `Label` 包含名称和可选边界描述（[base_classifier.py:28-34](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L28-L34)、[base_classifier.py:88-90](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L88-L90)） |
| `multi_label` | 为 `False` 时分配一个标签，为 `True` 时可分配多个（[base_classifier.py:77-82](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L77-L82)） |
| `expected_labels[classifier.name]` | 测试用例声明的期望标签，是分类器产生通过/失败结论的前提（[base_classifier.py:79-82](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L79-L82)） |
| `allow_none` | 为 `True` 时评判模型可不作分类，返回空标签而不报错（[base_classifier.py:107-109](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L107-L109)） |
| `EvidenceConfig` / `ReviewConfig` / `LabelDiscoveryConfig` | 分别配置证据条数与引用长度、复核最低置信度，以及候选标签、embedding 相似度和新标签数量等（[config.py:9-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/classifier/config.py#L9-L35)） |

分类器的 `is_successful(expected_label)` 不比较分数：单个期望字符串只需出现在实际标签集合中；期望标签列表则要求实际标签集合经去除首尾空白、转小写后与其完全相等。没有期望标签时 `success=None`，存在错误时 `success=False`。标签比较同样会规范化大小写和首尾空白（[base_classifier.py:70-71](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L70-L71)、[base_classifier.py:151-170](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L151-L170)）。

仓库还公开了通用 `Classifier` 及 `IssueClassifier`、`TopicClassifier`、`UseCaseClassifier` 等专用分类器，说明“自定义标签分类”已有公共实现，不必只从抽象基类起步（[__init__.py:3-34](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/__init__.py#L3-L34)）。

Sources: [base_metric.py:72-182](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/base_metric.py#L72-L182), [g_eval.py:48-98](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L48-L98), [utils.py:35-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/utils.py#L35-L50), [utils.py:220-240](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/utils.py#L220-L240), [base_classifier.py:28-170](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/base_classifier.py#L28-L170), [config.py:9-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/classifiers/classifier/config.py#L9-L35)
<!-- END:AUTOGEN deepeval_05_metrics_custom -->

---
