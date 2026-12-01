<!-- PAGE_ID: deepeval_03_getting_started -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [README.md:233-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L302)
- [pyproject.toml:1-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L1-L68)
- [.env.example:1-118](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L1-L118)
- [main.py:61-127](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L61-L127)
- [answer_relevancy.py:41-166](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L41-L166)
- [g_eval.py:54-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L54-L165)

</details>

# 安装与快速开始

> **Related Pages**: [[评估执行引擎|04_evaluation-engine.md]], [[指标体系|05_metrics.md]], [[配置与命令行|09_config-and-cli.md]]

本页从安装、模型凭据、最小可运行评估和 CLI 入口四个方面，帮助你在固定提交 `1257139` 上完成第一次 DeepEval 评估。

---

<!-- BEGIN:AUTOGEN deepeval_03_getting_started_install -->
## 安装与版本要求

DeepEval 的快速开始要求 **Python 3.10 或更高版本**；仓库同时将包版本声明为 `4.3.6`，依赖约束允许 Python `>=3.10, <4.0`（[README.md:233-239](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L239), [pyproject.toml:1-4](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L1-L4), [pyproject.toml:18-19](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L18-L19)）。

### 安装与验证

在目标 Python 环境中执行 README 给出的安装命令；`-U` 表示升级到 pip 解析到的最新版本，而不是锁定本页对应的 `4.3.6`（[README.md:233-239](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L239)）。

```bash
pip install -U deepeval
deepeval --version
```

`deepeval` 命令由 Poetry 的 `deepeval.cli.main:app` 入口注册；`--version`（别名 `-V`）会优先读取已安装包的元数据，读取失败时回退到 `deepeval.__version__`（[pyproject.toml:12-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L16), [main.py:99-120](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L99-L120)）。

### 可选扩展

基础依赖已包含 `pytest` 及多个 pytest 插件、`openai`、`typer`、`python-dotenv` 等；CLI 交互式检查等能力另有可选 extras，无需为第一个示例额外安装（[pyproject.toml:18-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L18-L68)）。

| 扩展名 | 对应依赖 | 使用场景 |
| --- | --- | --- |
| `inspect` | `textual`、`pyperclip` | 交互式检查能力（[pyproject.toml:53-64](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L53-L64)） |
| `codex` | `openai-codex` | Codex 相关集成（[pyproject.toml:59-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L59-L68)） |
| `claude-code` | `claude-agent-sdk` | Claude Code 相关集成（[pyproject.toml:59-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L59-L68)） |

Sources: [README.md:233-239](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L239), [pyproject.toml:1-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L1-L68), [main.py:99-120](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L99-L120)
<!-- END:AUTOGEN deepeval_03_getting_started_install -->

---

<!-- BEGIN:AUTOGEN deepeval_03_getting_started_credentials -->
## 模型凭据与配置

第一个评估需要模型凭据：README 的 GEval 示例要求设置 `OPENAI_API_KEY`，并明确说明也可以使用自定义模型（[README.md:285-289](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L285-L289)）。不要将真实密钥写进测试文件或提交到版本库；下面命令中的占位符应在本地 shell 中替换。

### 配置加载顺序

DeepEval 在**导入时**自动加载当前工作目录的 `.env.local`，然后加载 `.env`。优先级为：**进程环境变量 > `.env.local` > `.env`**；设置 `DEEPEVAL_DISABLE_DOTENV=1` 可关闭自动加载（[README.md:629-638](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L629-L638)）。

```bash
cp .env.example .env.local
```

仓库提供的 `.env.example` 包含空值密钥字段，以及可选的 OpenAI 网关、Azure、Gemini、Grok、Moonshot、DeepSeek、LiteLLM、Anthropic、OpenRouter 和 Confident 配置项；按所用提供方填写即可，不要混用无关密钥（[.env.example:1-57](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L1-L57), [.env.example:84-98](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L84-L98)）。

### 常用变量

| 变量 | 类型 | 用途与约束 |
| --- | --- | --- |
| `OPENAI_API_KEY` | 凭据 | README 最小示例要求的 OpenAI 密钥（[README.md:285-289](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L285-L289)） |
| `OPENAI_BASE_URL` | 可选端点 | Azure OpenAI 或自定义网关的可选地址（[.env.example:6-7](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L6-L7)） |
| `AZURE_OPENAI_API_KEY`、`AZURE_OPENAI_ENDPOINT`、`AZURE_DEPLOYMENT_NAME` | 凭据与配置 | Azure OpenAI 连接所需字段（[.env.example:13-21](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L13-L21)） |
| `CONFIDENT_API_KEY` | 可选凭据 | Confident AI 云端；CLI 登录流程会引导创建账号并粘贴 API key（[.env.example:84-87](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L84-L87), [README.md:241-251](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L241-L251)） |
| `DEEPEVAL_DISABLE_DOTENV` | 开关 | 设为 `1` 禁用 dotenv 自动加载（[.env.example:97-98](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L97-L98)） |
| `DEEPEVAL_RESULTS_FOLDER` | 路径 | 覆盖结果输出目录，示例目录为 `.deepeval_results`（[.env.example:106-107](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L106-L107)） |
| `DEEPEVAL_TELEMETRY_OPT_OUT` | 开关 | 设为 `1` 全局退出遥测（[.env.example:116-118](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L116-L118)） |

### CLI 的密钥保存边界

`set-*` / `unset-*` 系列提供方命令不会把 API key 等秘密写入隐藏的 `.deepeval/.deepeval` JSON 存储；非秘密配置会持久化。只有显式传入 `--save=dotenv[:path]` 时，秘密和非秘密才会写入指定 dotenv 文件（默认 `.env.local`），因此该文件应加入 git 忽略列表（[main.py:1-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L1-L16)）。

Sources: [README.md:241-251](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L241-L251), [README.md:285-289](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L285-L289), [README.md:629-638](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L629-L638), [.env.example:1-118](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L1-L118), [main.py:1-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L1-L16)
<!-- END:AUTOGEN deepeval_03_getting_started_credentials -->

---

<!-- BEGIN:AUTOGEN deepeval_03_getting_started_first_eval -->
## 第一个评估

最直接的路径是沿用 README 的 GEval 端到端测试：构造一个普通 `LLMTestCase`，用 `assert_test` 执行正确性指标，再通过 CLI 运行 pytest 测试文件（[README.md:253-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L253-L295)）。

### 可运行的最小示例

将以下代码保存为 `test_ai_agent.py`。代码与 README 一致；运行时仅需在本地环境配置有效模型凭据，不要把密钥写入文件（[README.md:263-289](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L263-L289)）。

```python
import pytest
from deepeval import assert_test
from deepeval.metrics import GEval
from deepeval.test_case import LLMTestCase, SingleTurnParams

def test_case():
    correctness_metric = GEval(
        name="Correctness",
        criteria="Determine if the 'actual output' is correct based on the 'expected output'.",
        evaluation_params=[SingleTurnParams.ACTUAL_OUTPUT, SingleTurnParams.EXPECTED_OUTPUT],
        threshold=0.5
    )
    test_case = LLMTestCase(
        input="What if these shoes don't fit?",
        # Replace this with the actual output from your LLM application
        actual_output="You have 30 days to get a full refund at no extra cost.",
        expected_output="We offer a 30-day full refund at no extra costs.",
    )
    assert_test(test_case, [correctness_metric])
```

代码来源：[README.md:263-283](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L263-L283)。

```bash
deepeval test run test_ai_agent.py
```

运行命令来源：[README.md:291-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L291-L295)。

### 示例如何工作

| 组成 | 作用 |
| --- | --- |
| `LLMTestCase` | `input` 模拟用户输入，`actual_output` 替换为待测应用的输出，`expected_output` 提供理想答案（[README.md:299-301](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L299-L301)） |
| `GEval` | 按自定义 `criteria` 判断正确性；`evaluation_params` 指定使用实际输出和期望输出，避免把普通测试用例误当作轨迹评估（[README.md:270-282](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L270-L282), [g_eval.py:214-249](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L214-L249)） |
| 分数与阈值 | README 说明该例分数范围为 `0-1`，`threshold=0.5` 决定是否通过；非严格模式还会按评分范围归一化（[README.md:299-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L299-L302), [g_eval.py:145-151](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L145-L151)） |

### 不使用 pytest 的替代路径

README 还提供 notebook 友好的 `evaluate(...)` 调用：构造 `AnswerRelevancyMetric` 和带 `retrieval_context` 的测试用例，再执行 `evaluate([test_case], [answer_relevancy_metric])`（[README.md:586-603](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L603)）。

```python
from deepeval import evaluate
from deepeval.metrics import AnswerRelevancyMetric
from deepeval.test_case import LLMTestCase

answer_relevancy_metric = AnswerRelevancyMetric(threshold=0.7)
test_case = LLMTestCase(
    input="What if these shoes don't fit?",
    # Replace this with the actual output from your LLM application
    actual_output="We offer a 30-day full refund at no extra costs.",
    retrieval_context=["All customers are eligible for a 30 day full refund at no extra costs."]
)
evaluate([test_case], [answer_relevancy_metric])
```

代码来源：[README.md:590-603](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L590-L603)。该指标必填参数实际只有 `input` 与 `actual_output`，示例中的 `retrieval_context` 不是该指标的必填项（[answer_relevancy.py:41-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L41-L50)）。若只想单独运行指标，可调用 `measure` 后读取 `score` 与 `reason`（[README.md:605-625](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L605-L625)）。

Sources: [README.md:253-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L253-L302), [README.md:586-625](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L625), [g_eval.py:54-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L54-L165), [g_eval.py:214-249](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L214-L249), [answer_relevancy.py:41-50](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L41-L50)
<!-- END:AUTOGEN deepeval_03_getting_started_first_eval -->

---

<!-- BEGIN:AUTOGEN deepeval_03_getting_started_cli -->
## 命令行入口

CLI 的可执行入口是 `deepeval.cli.main:app`。`main.py` 注册了 `test`、`generate`、`inspect`、`diagnose`、`red-team`、`login`、`logout`、`setup` 等命令；其中 `test` 是挂载的子应用，快速开始使用的完整命令是 `deepeval test run test_ai_agent.py`（[pyproject.toml:12-13](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L13), [main.py:61-70](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L61-L70), [README.md:291-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L291-L295)）。

### 从安装到第一个测试

```mermaid
graph TD
    A["准备 Python 3.10 及以上"] --> B["pip install -U deepeval"]
    B --> C["配置模型凭据"]
    C --> D["编写 test_ai_agent.py"]
    D --> E["deepeval test run test_ai_agent.py"]
    E --> F["查看分数、原因与通过状态"]
```

上图中的安装、凭据和测试文件步骤来自 README 快速开始与 dotenv 说明；运行步骤来自其 CLI 示例（[README.md:233-239](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L239), [README.md:253-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L253-L295), [README.md:629-638](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L629-L638)）。

### 常用命令

| 命令 | 用途 |
| --- | --- |
| `deepeval --version` | 显示已安装 DeepEval 版本（[main.py:99-120](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L99-L120)） |
| `deepeval login` | 登录 Confident AI，获取可共享的云端测试报告；README 将其标注为强烈推荐，但不是本地最小示例的必需步骤（[README.md:241-251](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L241-L251), [README.md:640-650](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L640-L650)） |
| `deepeval test run test_ai_agent.py` | 运行第一个 pytest 风格评估文件（[README.md:291-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L291-L295)） |
| `deepeval view` | 打开测试运行链接；未登录时调用上传并打开链接的流程（[main.py:390-400](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L390-L400)） |
| `deepeval settings --list` | 列出设置；`SecretStr` 类型值会被遮蔽为非空时的 `********`（[main.py:461-493](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L461-L493), [main.py:507-537](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L507-L537)） |
| `deepeval setup` | 进入仓库提供的设置向导（[main.py:41-45](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L41-L45), [main.py:68-70](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L68-L70)） |

`main.py` 还在文件末尾导入提供方命令模块，使 `set-*` / `unset-*` 命令在核心命令之后显示；这些命令的保存边界见上一节（[main.py:835-836](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L835-L836)）。

Sources: [pyproject.toml:12-13](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L13), [main.py:61-127](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L61-L127), [main.py:390-400](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L390-L400), [main.py:461-537](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L461-L537), [main.py:835-836](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L835-L836), [README.md:233-295](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L295)
<!-- END:AUTOGEN deepeval_03_getting_started_cli -->

---

## Sources

- [README.md:233-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L233-L302)：安装、账号、第一个测试、模型密钥与 dotenv 优先级。
- [README.md:586-650](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/README.md#L586-L650)：非 pytest 评估、独立指标与 Confident AI 登录。
- [pyproject.toml:1-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L1-L68)：包版本、Python 约束、入口和可选依赖。
- [.env.example:1-118](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L1-L118)：提供方凭据和 DeepEval 环境变量模板。
- [main.py:1-127](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L1-L127)：CLI 注册、版本参数及密钥保存策略。
- [main.py:390-537](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L390-L537)：查看测试运行与设置命令。
- [main.py:835-836](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L835-L836)：提供方命令导入。
- [answer_relevancy.py:41-166](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/answer_relevancy/answer_relevancy.py#L41-L166)：指标必填参数、默认阈值与同步异步执行。
- [g_eval.py:54-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L54-L165)：GEval 参数、评估与分数归一化。
- [g_eval.py:214-249](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/metrics/g_eval/g_eval.py#L214-L249)：普通测试用例与轨迹评估的参数校验。
