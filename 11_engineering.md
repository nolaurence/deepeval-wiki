<!-- PAGE_ID: deepeval_11_engineering -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [red_team.py:1-52](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_team.py#L1-L52)
- [red_teamer.py:63-106](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L63-L106)
- [conversation_simulator.py:322-409](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L322-L409)
- [prompt_optimizer.py:51-152](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L51-L152)
- [package.json:1-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L1-L35)
- [test_core.yml:1-109](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_core.yml#L1-L109)
- [test_metrics.yml:1-77](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_metrics.yml#L1-L77)
- [release.yml:1-133](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/release.yml#L1-L133)
- [typescript_test.yml:1-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/typescript_test.yml#L1-L35)

</details>

# 工程化与扩展

> **Related Pages**: [01_overview](./01_overview.html), [05_metrics](./05_metrics.html), [09_config-and-cli](./09_config-and-cli.html)

---

<!-- BEGIN:AUTOGEN deepeval_11_engineering_redteam -->
## 红队扫描

`red_team()` 负责把目标模型回调、模拟模型、评估模型、漏洞、攻击和框架等参数装配为 `RedTeamer`，再委托其执行扫描并返回 `RiskAssessment`。便捷函数默认使用 `gpt-4o-mini` 作为模拟与评估模型，默认每个漏洞类型执行 1 次攻击、忽略错误、采用异步模式和最多 10 个并发任务（[red_team.py:13-52](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_team.py#L13-L52)）。

`RedTeamer` 在构造时初始化模拟与评估模型、保存并发上限和曝光级别，并创建持有目标系统描述 `purpose` 的 `AttackSimulator`；`_resolve_attack_engine()` 会依次选择本次调用传入的引擎、构造时保存的引擎，或新建默认 `AttackEngine`（[red_teamer.py:63-106](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L63-L106)）。

```mermaid
graph TD
    A["red_team 便捷入口"] --> B["参数校验并解析目标回调"]
    B --> C{"是否提供 framework"}
    C -->|"是"| D{"框架是否自带数据集"}
    C -->|"否"| E["AttackSimulator 生成攻击"]
    D -->|"否"| F["按风险类别递归评估"]
    D -->|"是"| G["加载框架数据集"]
    E --> H["按漏洞类型分组"]
    G --> H
    H --> I["目标模型执行攻击并测量"]
    F --> I
    I --> J["构造 RiskAssessment"]
    J --> K["打印并按条件上传"]
```

进入 `red_team()` 后，必须提供 `framework` 或 `vulnerabilities` 之一；框架不能与显式的 `vulnerabilities`、`attacks` 混用。字符串或 `DeepEvalBaseLLM` 形式的目标回调会先被解析并包装，随后按 `async_mode` 校验签名、选择同步或异步执行路径（[red_teamer.py:108-174](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L108-L174)）。

| 执行分支 | 行为 |
| --- | --- |
| 无数据集的框架 | 对框架的每个风险类别递归调用红队评估，并在完成后按框架名称展示风险类别汇总（[red_teamer.py:1112-1192](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L1112-L1192)） |
| 有数据集的框架 | 调用 `load_dataset()` 取得测试用例，再调用框架的 `assess()` 或 `a_assess()` 按框架风险类别评估（[red_teamer.py:194-203](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L194-L203), [red_teamer.py:270-280](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L270-L280)） |
| 显式漏洞与攻击 | 复用已有测试用例，或调用 `AttackSimulator.simulate()` / `a_simulate()` 生成攻击，再按 `vulnerability_type` 分组评估（[red_teamer.py:205-310](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L205-L310)） |

单轮攻击会调用目标回调，将返回内容、检索上下文和工具调用写入 `RTTestCase`；多轮攻击直接测量已有轮次，若存在错误或已检测到话题转移则跳过。`ignore_errors=True` 时，目标生成或指标测量异常会记录为用例错误，否则重新抛出（[red_teamer.py:550-637](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L550-L637)）。异步评估用一个由所有漏洞类型共享的 `asyncio.Semaphore` 限制每个攻击的并发，而不是让每个分组各自拥有独立配额（[red_teamer.py:752-780](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L752-L780)）。

最终，评估结果被封装为包含概览与测试用例的 `RiskAssessment`，同时保存到实例的 `test_cases` 供复用；之后可按开关打印报告并上传。未配置 Confident AI 时只输出本地结果，已配置时才通过 API 发送并在浏览器打开结果链接（[red_teamer.py:316-336](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L316-L336), [red_teamer.py:944-996](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L944-L996)）。

Sources: [red_team.py:13-52](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_team.py#L13-L52), [red_teamer.py:108-174](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L108-L174), [red_teamer.py:550-637](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L550-L637), [red_teamer.py:944-996](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L944-L996)
<!-- END:AUTOGEN deepeval_11_engineering_redteam -->

---

<!-- BEGIN:AUTOGEN deepeval_11_engineering_simulator -->
## 对话模拟器

`ConversationSimulator` 面向对话质量评估：输入一组 `ConversationalGolden`，输出对应的 `ConversationalTestCase`。构造时必须在文本目标 `model_callback` 与语音目标 `voice_config` 中二选一；默认模拟 10 次用户轮次、最多 5 个并发对话、使用英语，并默认采用 `expected_outcome_controller` 作为停止控制器（[conversation_simulator.py:322-399](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L322-L399)）。

`simulate()` 根据 `async_mode` 分派：同步路径逐条处理 golden，异步路径用 `asyncio.gather()` 并发调度，并由实例信号量限制同时在跑的会话数。若任一 golden 标记为多模态，模拟模型必须声明支持多模态，否则抛出 `ValueError`（[conversation_simulator.py:442-570](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L442-L570)）。

单次对话会复制 golden 已有轮次，并在循环中依次检查停止条件、生成用户轮次、调用目标模型生成助手轮次、按助手回复推进模拟图；达到 `max_user_simulations` 或控制器要求停止时结束。每次用户生成与助手回复后都会触发可选的 `on_turn` 钩子，整段对话完成时触发 `on_simulation_complete`（[conversation_simulator.py:576-709](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L576-L709)）。

用户输入由 `_SimulationGraphRunner` 驱动，默认节点可由 `simulation_graph` 替换；首轮与后续轮次分别使用 `SimulationTemplate.simulate_first_user_turn()` 和 `simulate_user_turn()` 构造提示词，并通过 `generate_schema()` 或 `a_generate_schema()` 取得结构化结果。若模型不接受 `schema` 参数而抛出 `TypeError`，实现会退回到普通生成并自行解析 JSON（[conversation_simulator.py:1274-1406](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L1274-L1406)）。

文本回调不必声明全部参数：适配器会检查函数签名，仅传入其支持的 `input`、`turns` 与 `thread_id`。异步路径与同步路径使用同一组候选参数，因此无需为了使用模拟器而改写回调签名（[conversation_simulator.py:1412-1448](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L1412-L1448)）。

语音模式要求 `async_mode=True`，每次模拟运行会重置 TTS/STT 成本，每段对话创建独立连接器、录音器和地面控制状态（[conversation_simulator.py:185-229](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L185-L229)）。半双工路径执行“用户 TTS → 与连接器交换音频 → 助手 STT”；已有助手转写时会跳过 STT，没有有效音频与转写则记录空助手轮次（[conversation_simulator.py:1450-1573](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L1450-L1573)）。双工路径还支持 `barge-in`、地面控制、按键输入以及代理侧音频积压的补录；若连接器不支持并行通话且会加入多个会话，构造检查会要求改为连接器工厂或 `max_concurrent=1`（[conversation_simulator.py:421-440](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L421-L440), [conversation_simulator.py:1575-1757](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L1575-L1757)）。

Sources: [conversation_simulator.py:322-399](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L322-L399), [conversation_simulator.py:442-570](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L442-L570), [conversation_simulator.py:576-709](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L576-L709), [conversation_simulator.py:1274-1448](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L1274-L1448)
<!-- END:AUTOGEN deepeval_11_engineering_simulator -->

---

<!-- BEGIN:AUTOGEN deepeval_11_engineering_optimizer -->
## 提示词优化

`PromptOptimizer` 把待优化 `Prompt`、`Golden` 或 `ConversationalGolden` 数据集以及评估指标组合成一个优化运行。构造参数包括目标 `model_callback`、指标列表、可选的优化器模型、算法、异步配置与展示配置；默认算法是 `GEPA()`，默认 `AsyncConfig` 与 `DisplayConfig` 控制执行和进度展示（[prompt_optimizer.py:51-76](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L51-L76)）。

| 接口 | 作用 |
| --- | --- |
| `optimize(prompt, goldens)` | 若 `async_config.run_async` 为真，通过事件循环调用 `a_optimize()`；否则直接执行算法并返回最佳提示词（[prompt_optimizer.py:86-105](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L86-L105)） |
| `a_optimize(prompt, goldens)` | 等待算法异步执行，保存 `optimization_report` 并返回最佳提示词（[prompt_optimizer.py:107-120](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L107-L120)） |

`_configure_algorithm()` 将算法连接到三个协作组件：`Scorer` 持有目标回调和指标，接收最大并发数、优化器模型与节流秒数；`Rewriter` 使用优化器模型和算法随机状态改写指令；状态与子步骤回调则把算法进度接到展示层。GEPA 使用 `GEPA_REWRITE_INSTRUCTION_MAX_CHARS`，其他算法使用 `MIPROV2_REWRITE_INSTRUCTION_MAX_CHARS`，并额外接收优化器模型（[prompt_optimizer.py:126-152](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L126-L152)）。

运行期间，`_on_status()` 处理 `PROGRESS`、`TIE` 与 `ERROR` 状态：进度可更新迭代总数、当前步骤与百分比，平局仅在 `announce_ties` 开启时打印，错误状态会输出详情；`_on_step()` 负责更新底部子步骤描述。展示开关关闭时，进度上下文直接让出执行，算法仍照常运行（[prompt_optimizer.py:170-192](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L170-L192), [prompt_optimizer.py:216-297](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L216-L297)）。

Sources: [prompt_optimizer.py:51-76](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L51-L76), [prompt_optimizer.py:86-152](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L86-L152), [prompt_optimizer.py:170-297](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L170-L297)
<!-- END:AUTOGEN deepeval_11_engineering_optimizer -->

---

<!-- BEGIN:AUTOGEN deepeval_11_engineering_typescript_tests -->
## TypeScript、测试与发布

### TypeScript 包与脚本

`typescript/package.json` 将包名定义为 `deepeval`、版本定义为 `0.9.26`，入口为 `dist/index.js`，类型声明为 `dist/index.d.ts`，CLI 为 `dist/cli/index.js`，并要求 Node.js `>=22`（[package.json:1-24](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L1-L24), [package.json:300-302](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L300-L302)）。

| 脚本 | 命令 |
| --- | --- |
| 构建 | 删除 `dist`，依次运行 `tsc`、`tsc-alias` 与 `npm run build:inspect-ui`（[package.json:166-169](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L166-L169)） |
| 单元测试 | `jest`（[package.json:170](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L170)） |
| 端到端测试 | 通过已构建 CLI 运行普通、对话与负例测试套件（[package.json:171-173](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L171-L173)） |
| 静态检查 | `typecheck:test` 使用测试 tsconfig，`lint` 运行 ESLint，`lint:fix` 自动修复（[package.json:174-177](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L174-L177)） |

包通过 `exports` 暴露主入口及 `dataset`、`metrics`、`test-case`、`tracing`、`models`、`confident`、`prompt`、`sqlite-store`、`openai`、多个框架集成与 Vitest 子路径；`typesVersions` 为这些子路径补充类型解析，发布文件仅包含 `dist`（[package.json:15-104](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L15-L104), [package.json:105-165](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L105-L165)）。

### CI 测试矩阵

| 工作流 | 触发与执行 |
| --- | --- |
| Py Core Tests | PR、`main` 推送及手动触发，忽略仅涉及 `typescript/**` 的变更；使用 Python 3.11、Poetry，并设置 `DEEPEVAL_TELEMETRY_OPT_OUT=1`（[test_core.yml:1-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_core.yml#L1-L68)） |
| Py Metrics Tests | 相同的触发条件；额外安装 `Pillow`、`mcp["cli"]`、`numpy`、`onnxruntime`，随后运行 `tests/test_metrics/`（[test_metrics.yml:1-77](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_metrics.yml#L1-L77)） |
| Ts Tests | 仅响应 `typescript/**` 与工作流自身变更；在 `node:22` 容器的 `typescript` 目录执行 `npm ci` 和 `npm test`（[typescript_test.yml:1-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/typescript_test.yml#L1-L35)） |

核心测试按 `OPENAI_API_KEY` 是否存在分为两条路径：有密钥时运行核心测试及 synthesizer、datasets、simulator 的 dev 测试；无密钥时额外忽略需要 API 密钥或端到端配置的测试文件。两条路径均使用 `--maxfail=1`，dev 测试还设置 `faulthandler_timeout=300`（[test_core.yml:74-109](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_core.yml#L74-L109)）。

### 发布流程

`Release` 工作流在 `main` 推送修改 `pyproject.toml` 或 `typescript/package.json` 时自动运行，也支持通过 `workflow_dispatch` 发布已有标签。自动模式从两个清单读取版本并创建 `python-v<version>`、`typescript-v<version>` 标签，已存在的标签会跳过；手动模式只接受 `python-v*` 或 `typescript-v*` 格式的标签（[release.yml:1-66](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/release.yml#L1-L66)）。

发布任务使用 GitHub API 生成前一版本以来的说明，再经 `release_notes.py` 按 SDK 过滤，创建 GitHub **draft** release；同标签的旧草稿会先删除。TypeScript release 额外标记为 prerelease，以保留仓库级 `Latest` 徽章给 Python；Python release 创建后还会触发 `changelog.yml`。该工作流生成的是待人工审核的草稿，并未在此文件中直接执行 npm 或 PyPI 发布（[release.yml:78-133](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/release.yml#L78-L133)）。

Sources: [package.json:1-24](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L1-L24), [package.json:166-177](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L166-L177), [test_core.yml:1-109](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_core.yml#L1-L109), [test_metrics.yml:1-77](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_metrics.yml#L1-L77), [typescript_test.yml:1-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/typescript_test.yml#L1-L35), [release.yml:1-133](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/release.yml#L1-L133)
<!-- END:AUTOGEN deepeval_11_engineering_typescript_tests -->

---

## Sources

- [red_team.py:1-52](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_team.py#L1-L52)
- [red_teamer.py:63-336](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L63-L336)
- [red_teamer.py:550-996](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L550-L996)
- [red_teamer.py:1112-1288](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/red_team/red_teamer/red_teamer.py#L1112-L1288)
- [conversation_simulator.py:322-709](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L322-L709)
- [conversation_simulator.py:1274-1786](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/simulator/conversation_simulator.py#L1274-L1786)
- [prompt_optimizer.py:51-297](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/optimizer/prompt_optimizer.py#L51-L297)
- [package.json:1-303](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/typescript/package.json#L1-L303)
- [test_core.yml:1-109](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_core.yml#L1-L109)
- [test_metrics.yml:1-77](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/test_metrics.yml#L1-L77)
- [release.yml:1-133](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/release.yml#L1-L133)
- [typescript_test.yml:1-35](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.github/workflows/typescript_test.yml#L1-L35)
