<!-- PAGE_ID: deepeval_02_architecture -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [__init__.py:1-144](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L1-L144)
- [evaluate.py:1-421](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L1-L421)
- [configs.py:1-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L1-L47)
- [e2e.py:1-1070](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L1-L1070)
- [settings.py:1-1909](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1-L1909)

</details>

# 系统架构

> **Related Pages**: [[评估执行引擎|04_evaluation-engine.md]], [[指标体系|05_metrics.md]], [[测试用例与结果模型|06_test-case-and-results.md]]

---

<!-- BEGIN:AUTOGEN deepeval_02_architecture_layers -->
## 分层架构

DeepEval 的评估主路径可以概括为“公共入口编排、执行器调度、领域对象与策略协作”三层：`evaluate` / `assert_test` 负责输入校验、配置组装和结果收尾，`e2e.py` 负责同步或异步执行测试用例，指标、分类器、测试用例、TestRun、缓存及设置模块则在执行路径中提供各自的能力（[evaluate.py:221-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L221-L308)、[e2e.py:155-205](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L155-L205)）。

```mermaid
graph TD
    User["调用方"] --> Entry["deepeval 公共 API"]
    Entry --> Orchestration["evaluate 与 assert_test 编排"]
    Configs["四类运行配置"] --> Orchestration
    Settings["Settings 全局设置"] --> Orchestration
    Orchestration --> Execution["e2e 同步与异步执行器"]
    Execution --> Sync["execute_test_cases"]
    Execution --> Async["a_execute_test_cases"]
    Sync --> PerCase["单用例指标与分类器计算"]
    Async --> PerCase
    PerCase --> Run["TestRun 与 TestResult"]
    PerCase --> Cache["缓存读写"]
    Run --> Output["终端报告与持久化"]
```

图中入口层的代码依据是 `evaluate` 在验证输入、设置运行模式后调用 `a_execute_test_cases` 或 `execute_test_cases`，并在结束后构建 `EvaluationResult`；执行器则统一接收测试用例、指标/分类器以及四类配置，向 `TestRunManager` 更新结果（[evaluate.py:244-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L244-L308)、[evaluate.py:337-390](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L337-L390)、[e2e.py:493-526](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L493-L526)）。

配置并不是单一全局对象：`AsyncConfig`、`DisplayConfig`、`CacheConfig` 和 `ErrorConfig` 是随调用传入的数据类，分别控制并发、输出、缓存与错误策略；`Settings` 则由 `get_settings()` 提供，包含 dotenv、超时、遥测、网络等进程级设置（[configs.py:7-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L47)、[settings.py:295-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L295-L308)、[settings.py:1873-1887](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1873-L1887)）。

Sources: [evaluate.py:221-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L221-L308), [e2e.py:155-205](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L155-L205), [configs.py:7-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L47), [settings.py:295-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L295-L308)
<!-- END:AUTOGEN deepeval_02_architecture_layers -->

---

<!-- BEGIN:AUTOGEN deepeval_02_architecture_entrypoints -->
## 公共 API 与延迟导出

顶层 `deepeval/__init__.py` 没有在模块级直接导入全部评估能力，而是先加载环境变量，再调用 `_expose_public_api()`。这一顺序是导入设计的关键：`autoload_dotenv()` 必须在其他导入之前执行，确保后续模块读取设置时能够看到 dotenv 配置（[__init__.py:8-12](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L8-L12)、[__init__.py:15-24](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L15-L24)）。

`_expose_public_api()` 将子模块中的函数或模块重新绑定到顶层名称，包括 `evaluate`、`assert_test`、`compare`、`login`、`telemetry` 和 trace 相关函数；`instrument` 更进一步，只在函数被调用时才导入 OpenInference 集成（[__init__.py:22-55](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L22-L55)、[__init__.py:57-76](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L57-L76)）。这里的“延迟”主要指导入被集中到初始化函数及少数包装函数中，而不是每次访问属性时才加载。

一个容易忽略的兼容细节是名称冲突：`evaluate` 先导入 `deepeval.evaluate` 子包，随后又被同名函数覆盖，因此包属性不再指向原来的子包。代码显式执行 `evaluate.configs = _evaluate_module.configs`，把 `configs` 子模块重新挂到函数对象上，以保留 `deepeval.evaluate.configs` 这一访问路径；源码注释将其关联到 issue #2216（[__init__.py:23-27](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L23-L27)、[__init__.py:40-48](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L40-L48)）。

```python
import deepeval.evaluate as _evaluate_module
from deepeval.evaluate import evaluate as _evaluate

evaluate = _evaluate
evaluate.configs = _evaluate_module.configs
```

这段代码的核心不是“函数拥有配置”，而是通过属性挂载维持旧的包式访问契约。`__all__` 明确列出公开导出的名称，但 `settings`、`telemetry` 等被赋值的模块属性并不等同于 `from deepeval import *` 的导出集合（[__init__.py:40-55](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L40-L55)、[__init__.py:82-101](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L82-L101)）。

Sources: [__init__.py:8-79](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L8-L79), [__init__.py:82-101](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/__init__.py#L82-L101), [settings.py:257-286](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L257-L286)
<!-- END:AUTOGEN deepeval_02_architecture_entrypoints -->

---

<!-- BEGIN:AUTOGEN deepeval_02_architecture_execution -->
## 执行模型

执行模型以测试用例为调度单位，但同步与异步路径在并发语义上有明显差别。`assert_test` 和 `evaluate` 都先构造配置，再依据 `run_async` 选择事件循环上的异步执行器或直接同步执行器；`assert_test` 使用较少的用例集合，而 `evaluate` 面向完整测试集合并负责后续报告与 TestRun 收尾（[evaluate.py:107-158](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L107-L158)、[evaluate.py:284-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L284-L308)）。

```mermaid
graph TD
    Start["校验输入并组装配置"] --> Mode{"run_async"}
    Mode -->|"是"| Async["事件循环运行异步执行器"]
    Mode -->|"否"| Sync["直接运行同步执行器"]
    Async --> Schedule["按用例创建任务并限制并发"]
    Sync --> Sequential["顺序遍历测试用例"]
    Schedule --> PerCase["执行指标与分类器"]
    Sequential --> PerCase
    PerCase --> Aggregate["更新 TestRun 并生成 TestResult"]
    Aggregate --> Finalize["报告、持久化与运行收尾"]
```

同步路径在 `evaluate_test_cases` 中逐用例处理，先用 `metrics_for_expectations` 筛选指标，再按 `LLMTestCase` 或 `ConversationalTestCase` 分流；单用例内部先尝试 System One Batch，再逐个执行未批量处理的指标，最后执行分类器。超时通过 `run_sync_with_timeout` 施加，并在 `finally` 中补齐结果、更新 TestRun（[e2e.py:208-243](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L208-L243)、[e2e.py:262-317](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L262-L317)、[e2e.py:407-470](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L407-L470)）。

异步路径用 `asyncio.Semaphore(max_concurrent)` 控制同时运行的用例任务，每创建一个任务后等待 `throttle_value`，再通过 `asyncio.gather` 汇总；全局 gather 超时会取消未完成任务并等待其退出，是否重新抛出取决于 `ignore_errors`（[e2e.py:493-517](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L493-L517)、[e2e.py:559-642](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L559-L642)）。这里复制每个用例使用的指标和分类器，避免并发任务共享可变状态；普通异步 LLM 用例使用 `a_measure_system_one_batch` 与带指示器的指标执行，并在 `finally` 中收集结果（[e2e.py:569-590](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L569-L590)、[e2e.py:751-880](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L751-L880)）。

因此，`max_concurrent` 限制的是用例级任务的并发，并不意味着单个用例内的所有指标都并行；同步路径按用例、指标顺序推进，异步路径则在用例任务内部继续组合批处理与顺序指标调用（[configs.py:7-17](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L17)、[e2e.py:772-803](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L772-L803)）。

Sources: [evaluate.py:107-158](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L107-L158), [e2e.py:208-243](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L208-L243), [e2e.py:493-642](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L493-L642), [e2e.py:751-880](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L751-L880), [configs.py:7-17](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L17)
<!-- END:AUTOGEN deepeval_02_architecture_execution -->

---

<!-- BEGIN:AUTOGEN deepeval_02_architecture_boundaries -->
## 模块边界与设计取舍

### 编排层与执行层分离

`evaluate.py` 的职责是编排而非具体指标计算：它验证测试用例和指标、处理 MCP 与期望、选择同步/异步执行、展示报告并收尾 TestRun；`e2e.py` 则关注如何遍历、并发执行、处理超时以及汇总每个用例的结果（[evaluate.py:244-317](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L244-L317)、[evaluate.py:337-390](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L337-L390)、[e2e.py:155-205](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L155-L205)）。这种划分让 CLI 或 pytest 可以复用评估入口，同时把执行策略集中在少量函数中；代价是 `evaluate.py` 仍承担较多输入规范化、显示和生命周期职责，并非完全被动的门面。

### 配置对象与全局设置并存

四类运行配置是调用级数据类，默认值直接写在函数签名中；例如 `AsyncConfig` 默认最多并发 20 个任务，`CacheConfig` 默认写缓存但不读缓存，`ErrorConfig` 默认不忽略错误（[configs.py:7-17](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L17)、[configs.py:38-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L38-L47)、[evaluate.py:238-243](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L238-L243)）。`Settings` 则通过 Pydantic 模型集中管理环境配置，并用环境指纹判断何时重建单例；这有利于统一默认值和运行时读取，但意味着环境变量变化会影响后续 `get_settings()` 的返回值，调用方不能假定永远持有同一个实例（[settings.py:304-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L304-L308)、[settings.py:1856-1887](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1856-L1887)）。

### 并发、超时与错误策略分层

异步执行器用信号量控制用例并发，用 gather 超时控制整体等待；单任务又通过外层 deadline 和设置中的每任务/每次尝试预算约束执行。设置模型允许显式覆盖外层与每次尝试超时，未覆盖时根据重试次数和退避推导（[e2e.py:511-517](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L511-L517)、[e2e.py:628-642](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L628-L642)、[settings.py:1130-1210](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1130-L1210)）。这种设计把吞吐控制、整体等待与单次重试预算分开，但配置项较多，且外层预算与每次尝试预算需要协调，设置不当可能截断重试。

### 能力边界并不完全对称

同步与异步入口共享大部分配置，但缓存和用例类型支持存在差异：同步路径明确只为 `LLMTestCase` 读写缓存，注释指出对话指标尚无缓存；异步 LLM 路径也只在 `use_cache` 为真时读取缓存，并在结果收尾时写回。分类器两条路径都有执行与结果收集，但不能据此推断所有用例类型都具备相同缓存能力（[e2e.py:269-275](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L269-L275)、[e2e.py:358-405](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L358-L405)、[e2e.py:757-772](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L757-L772)）。

### 生命周期由多个模块共同承担

`evaluate` 在普通独立调用中负责 `wrap_up_test_run()`，但在 CLI 模式下检测到 `get_is_running_deepeval()` 后提前返回，把最终上传、保存和报告交给外层统一完成，以避免重复收尾；`_skip_reset` 路径也仅累计运行时长并保存临时 TestRun。这是运行生命周期上的显式边界：API 入口既服务独立脚本，也必须兼容 CLI/pytest 的嵌套调用（[evaluate.py:347-384](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L347-L384)）。

Sources: [evaluate.py:238-317](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L238-L317), [evaluate.py:337-390](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/evaluate.py#L337-L390), [configs.py:7-47](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/configs.py#L7-L47), [e2e.py:511-517](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L511-L517), [e2e.py:269-275](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/evaluate/execute/e2e.py#L269-L275), [settings.py:1856-1887](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1856-L1887)
<!-- END:AUTOGEN deepeval_02_architecture_boundaries -->

---
