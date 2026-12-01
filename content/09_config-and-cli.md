<!-- PAGE_ID: deepeval_09_config_and_cli -->
<details>
<summary>📚 Relevant source files</summary>

The following files were used as context for generating this wiki page:

- [settings.py:1-1909](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1-L1909)
- [settings_manager.py:1-137](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings_manager.py#L1-L137)
- [dotenv_handler.py:1-19](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/dotenv_handler.py#L1-L19)
- [main.py:1-839](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L1-L839)
- [plugin.py:1-134](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L1-L134)
- [.env.example:1-142](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L1-L142)
- [pyproject.toml:12-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L16)

</details>

# 配置与命令行

> **Related Pages**: [[命令行入口|03_getting-started.md]], [[评估执行引擎|04_evaluation-engine.md]]

---

<!-- BEGIN:AUTOGEN deepeval_09_config_and_cli_settings -->
## 配置体系

DeepEval 的配置入口是 Pydantic `BaseSettings` 子类 `Settings`：模型字段名就是环境变量名，配置区分大小写、忽略额外字段，并在赋值时执行校验。`get_settings()` 以环境中已声明字段的指纹作为缓存键；指纹变化时重建实例并应用日志级别，而不是永久复用第一次创建的对象 ([settings.py:295-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L295-L308), [settings.py:1851-1887](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1851-L1887))。

```mermaid
graph TD
    ProcessEnv["进程环境变量"] --> Settings["get_settings 缓存实例"]
    Legacy[".deepeval 旧版 JSON 键库"] --> Merge["兼容字段映射与环境指纹计算"]
    Merge --> Settings
    EnvFiles[".env 系列文件"] --> AutoLoad["按优先级合并且不覆盖进程环境"]
    AutoLoad --> Settings
    AppEnv["APP_ENV 发现"] --> Paths[".env 到 .env.APP_ENV 再到 .env.local"]
    EnvDir["ENV_DIR_PATH 或当前目录"] --> Paths
    Paths --> AutoLoad
    Settings --> Validation["Pydantic 类型校验与归一化"]
    Validation --> Compute["超时计算字段与有效配置"]
    Edit["Settings.edit 上下文"] --> Diff["记录变更与计算字段差异"]
    Diff --> Runtime["更新 Settings 与 os.environ"]
    Diff --> Persist["可选 dotenv 与旧版 JSON 持久化"]
    Persist --> EnvFiles
```

### dotenv 发现与优先级

文件目录由 `ENV_DIR_PATH` 决定，未设置时使用当前工作目录。`APP_ENV` 的选择顺序是进程环境变量、`.env.local`、`.env`；随后按 `.env` → `.env.{APP_ENV}` → `.env.local` 从低到高合并，只在对应键不存在时写入 `os.environ`，因此进程环境变量始终优先 ([settings.py:209-254](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L209-L254), [settings.py:257-286](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L257-L286))。`DEEPEVAL_DISABLE_DOTENV` 可跳过整个自动加载过程；`reset_settings(reload_dotenv=True)` 可重新加载后清空单例缓存 ([settings.py:1890-1909](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1890-L1909))。

### 运行时修改与持久化

`settings.edit(save=..., persist=...)` 用上下文管理器记录被赋值的字段，正常退出时比较前后快照，并排除计算字段；发生异常时不持久化。`persist=False` 表示只更新运行时；`save` 接受 `dotenv` 或 `dotenv:<path>`，未传时回退到 `DEEPEVAL_DEFAULT_SAVE`，不指定保存目标则不写 dotenv ([settings.py:1638-1717](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1638-L1717), [settings.py:1809-1820](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1809-L1820), [settings_manager.py:43-60](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings_manager.py#L43-L60))。

更新流程先通过 `Settings` 赋值校验，再把值规范化到进程环境，最后按需写入 dotenv；列表和元组会序列化为 JSON，`None` 表示删除对应键 ([settings_manager.py:29-40](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings_manager.py#L29-L40), [settings_manager.py:63-137](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings_manager.py#L63-L137))。旧版 `.deepeval/.deepeval` JSON 仅作为兼容回退：已知字段会补入环境，但不覆盖已有进程变量，且读取密钥时会给出弃用警告；`DEEPEVAL_DISABLE_LEGACY_KEYFILE` 可关闭该回退 ([settings.py:129-206](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L129-L206))。

### 校验与计算配置

校验器会把日志级别名称转换为整数、把空字符串等数值覆盖项转换为 `None`、展开路径中的 `~` 与环境变量，并对采样率、文件系统模式、区域和重试提供方等值做校验或归一化 ([settings.py:1270-1318](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1270-L1318), [settings.py:1339-1457](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1339-L1457), [settings.py:1459-1494](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1459-L1494))。超时配置区分 `*_OVERRIDE` 输入与计算属性：未设置时默认外层预算为 180 秒，并按尝试次数、指数退避和 1 秒安全余量推导；结果收集缓冲默认限制在 10–60 秒 ([settings.py:1058-1124](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1058-L1124), [settings.py:1130-1210](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1130-L1210))。旧版计算超时变量仍可读取，但会迁移到对应 `*_OVERRIDE` 并发出弃用警告；若新旧同时存在，`*_OVERRIDE` 优先 ([settings.py:1557-1605](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1557-L1605))。

Sources: [settings.py:129-308](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L129-L308), [settings.py:1058-1210](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1058-L1210), [settings.py:1638-1820](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1638-L1820), [settings.py:1851-1909](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1851-L1909), [settings_manager.py:29-137](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings_manager.py#L29-L137)
<!-- END:AUTOGEN deepeval_09_config_and_cli_settings -->

---

<!-- BEGIN:AUTOGEN deepeval_09_config_and_cli_env -->
## 关键环境变量

以下变量均直接出现在所引用的 `settings.py` 或 `.env.example` 中；不是完整字段清单，完整字段可通过 `deepeval settings --list` 查询 ([main.py:461-557](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L461-L557))。

| 变量 | 默认值或示例值 | 用途 |
|---|---|---|
| `APP_ENV` | `dev` | 选择 `.env.<APP_ENV>`；加载器也会从 `.env.local` 或 `.env` 发现它 ([settings.py:209-234](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L209-L234), [settings.py:314-317](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L314-L317)) |
| `ENV_DIR_PATH` | 当前工作目录 | 指定 dotenv 文件所在目录 ([settings.py:220-225](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L220-L225)) |
| `DEEPEVAL_DISABLE_DOTENV` | 未设置；示例为 `1` | 关闭自动 dotenv 加载 ([settings.py:257-269](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L257-L269), [.env.example:97-98](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L97-L98)) |
| `DEEPEVAL_DEFAULT_SAVE` | `None` | 设置命令的默认保存目标，取值为 `dotenv` 或 `dotenv:<path>` ([settings.py:338-341](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L338-L341), [settings_manager.py:43-60](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings_manager.py#L43-L60)) |
| `DEEPEVAL_DISABLE_LEGACY_KEYFILE` | 未设置 | 跳过旧版 JSON 键库回退 ([settings.py:129-142](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L129-L142)) |
| `LOG_LEVEL` | `None` | 全局日志级别，接受标准级别名或数值 ([settings.py:318-321](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L318-L321), [settings.py:1459-1494](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1459-L1494)) |
| `DEEPEVAL_VERBOSE_MODE` | `None` | 启用详细日志与额外警告 ([settings.py:997-1001](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L997-L1001)) |
| `DEEPEVAL_GRPC_LOGGING` | `None`；示例为 `1` | 控制 gRPC 日志 ([settings.py:981-984](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L981-L984), [.env.example:100-101](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L100-L101)) |
| `DEEPEVAL_RESULTS_FOLDER` | `None`；示例为 `.deepeval_results` | 最新测试运行的带时间戳 JSON 输出目录 ([settings.py:363-368](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L363-L368), [.env.example:106-107](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L106-L107)) |
| `DEEPEVAL_LOCAL_STORE` | `json` | 本地结果后端，可选 `json` 或 `sqlite`；SQLite 使用 `deepeval.db` ([settings.py:370-378](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L370-L378)) |
| `DEEPEVAL_CACHE_FOLDER` | `.deepeval` | 缓存目录 ([settings.py:421-425](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L421-L425)) |
| `DEEPEVAL_MODE` | 未设置；有效值为 `stable`、`experimental` | 功能通道；未识别值按 `stable` 处理 ([settings.py:380-386](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L380-L386), [settings.py:1367-1375](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1367-L1375)) |
| `DEEPEVAL_EVAL_MODE` | 未设置；有效值为 `llm`、`hybrid`、`system_one` | 决定 LLM-as-a-judge 指标的判定方式 ([settings.py:388-400](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L388-L400)) |
| `DEEPEVAL_VOICE_EVAL_MODE` | 未设置；有效值为 `deterministic`、`hybrid` | 语音指标是否调用音频判定模型复核 ([settings.py:402-410](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L402-L410)) |
| `DEEPEVAL_RETRY_MAX_ATTEMPTS` | `2` | 提供商调用的最大尝试次数，包含首次调用 ([settings.py:907-932](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L907-L932)) |
| `DEEPEVAL_PER_TASK_TIMEOUT_SECONDS_OVERRIDE` | `None` | 覆盖单个指标或测试用例的外层超时预算 ([settings.py:1095-1112](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1095-L1112)) |
| `CONFIDENT_API_KEY` | 未设置 | 用于上传结果及访问 Confident AI 的密钥 ([settings.py:491-494](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L491-L494), [.env.example:84-87](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L84-L87)) |
| `CONFIDENT_REGION` | `None`；有效值为 `US`、`EU` | Confident AI 数据区域 ([settings.py:326-329](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L326-L329), [settings.py:1395-1409](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1395-L1409)) |
| `OPENAI_API_KEY` | 未设置 | OpenAI API 密钥 ([settings.py:744-750](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L744-L750), [.env.example:1-4](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L1-L4)) |
| `ANTHROPIC_API_KEY` | 未设置 | Anthropic API 密钥 ([settings.py:519-526](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L519-L526), [.env.example:49-52](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L49-L52)) |
| `GOOGLE_API_KEY` | 未设置 | 非 Vertex AI 模式下 Gemini 的 Google API 密钥 ([settings.py:616-622](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L616-L622), [.env.example:23-26](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L23-L26)) |
| `DEEPEVAL_TELEMETRY_OPT_OUT` | 未设置；示例为 `1` | 关闭遥测；任一退出信号优先于开启信号 ([settings.py:1496-1555](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1496-L1555), [.env.example:116-118](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L116-L118)) |
| `PYTEST_RUN_TEST_NAME` | 由 pytest 插件按测试项写入 | 当前测试名称；`.env.example` 也给出手动设置示例 ([plugin.py:77-82](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L77-L82), [.env.example:120-124](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L120-L124)) |

`.env.example` 还列出了 Azure、DeepSeek、Grok、Moonshot、LiteLLM、OpenRouter 以及语音提供方的密钥和模型变量；TTS 与 STT 各自独立选择一个 `USE_*` 提供方，未设置时回退到 OpenAI ([.env.example:13-82](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L13-L82), [settings.py:816-877](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L816-L877))。

Sources: [settings.py:314-494](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L314-L494), [settings.py:907-1124](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L907-L1124), [settings.py:1395-1555](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings.py#L1395-L1555), [.env.example:1-124](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/.env.example#L1-L124), [plugin.py:77-82](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L77-L82)
<!-- END:AUTOGEN deepeval_09_config_and_cli_env -->

---

<!-- BEGIN:AUTOGEN deepeval_09_config_and_cli_commands -->
## CLI 命令地图

`deepeval` 控制台入口指向 Typer 应用对象 `deepeval.cli.main:app`；根回调提供 `--version` / `-V`，并通过统一钩子记录命令调用 ([pyproject.toml:12-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L16), [main.py:99-127](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L99-L127))。下表仅覆盖 `main.py` 明确注册的根命令和 `test` 子应用挂载点。

| 命令 | 主要参数或取值 | 行为 |
|---|---|---|
| `deepeval test ...` | 挂载 `deepeval.cli.test.command:app` | 运行测试的子应用入口 ([main.py:46-60](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L46-L60)) |
| `deepeval generate` | 由 `generate_command` 定义 | 生成命令 ([main.py:61-62](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L61-L62)) |
| `deepeval inspect` | 由 `inspect_command` 定义 | 检查命令 ([main.py:63-64](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L63-L64)) |
| `deepeval diagnose` | 由 `diagnose_command` 定义 | 诊断命令 ([main.py:65-66](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L65-L66)) |
| `deepeval red-team` | 由 `red_team_command` 定义 | 红队命令 ([main.py:67-68](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L67-L68)) |
| `deepeval login` | 由 `login_command` 定义 | 登录 ([main.py:69-70](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L69-L70)) |
| `deepeval logout` | 由 `logout_command` 定义 | 退出登录 ([main.py:71-72](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L71-L72)) |
| `deepeval setup` | 由 `setup_command` 定义 | 设置命令 ([main.py:73-76](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L73-L76)) |
| `deepeval set-confident-region` | `US`、`EU`；`--save`、`--quiet` | 设置 Confident AI 数据区域 ([main.py:130-171](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L130-L171)) |
| `deepeval set-local-store` | `json`、`sqlite`；`--save`、`--quiet` | 设置本地测试结果后端 ([main.py:174-221](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L174-L221)) |
| `deepeval set-mode` | `stable`、`experimental`；`--save`、`--quiet` | 设置功能通道 ([main.py:223-270](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L223-L270)) |
| `deepeval set-eval-mode` | `llm`、`hybrid`、`system_one`；`--save`、`--quiet` | 设置评估判定模式 ([main.py:272-335](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L272-L335)) |
| `deepeval set-voice-eval-mode` | `deterministic`、`hybrid`；`--save`、`--quiet` | 设置语音评估模式 ([main.py:337-388](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L337-L388)) |
| `deepeval view` | 无参数 | 查看或打开测试运行链接 ([main.py:390-400](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L390-L400)) |
| `deepeval gate` | `--quiet` | 按 Confident AI 治理策略检查项目；未通过返回退出码 1 ([main.py:403-458](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L403-L458)) |
| `deepeval settings` | `--set/-u KEY=VALUE`、`--unset/-U`、`--list/-l [FILTER]`、`--save`、`--quiet` | 通用设置入口：赋值经类型校验；可选字段取消设置，非可选字段恢复默认；列表支持大小写不敏感的子串过滤 ([main.py:461-627](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L461-L627)) |
| `deepeval set-debug` | 日志、重试日志、gRPC、Confident trace 等开关及 `--save` | 批量调整调试与 tracing 配置 ([main.py:630-774](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L630-L774)) |
| `deepeval unset-debug` | `--save`、`--quiet` | 移除 `set-debug` 管理的调试与 tracing 覆盖项 ([main.py:777-832](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L777-L832)) |

`--save=dotenv[:path]` 是设置类命令共有的持久化选项；省略路径时写入 `.env.local`，但只有显式提供 `--save` 或配置 `DEEPEVAL_DEFAULT_SAVE` 才请求文件持久化。设置成功后应立即同步 `os.environ`，使当前进程中的修改生效 ([main.py:143-151](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L143-L151), [settings_manager.py:63-137](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings_manager.py#L63-L137))。

Sources: [main.py:46-127](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L46-L127), [main.py:130-458](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L130-L458), [main.py:461-832](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/cli/main.py#L461-L832), [settings_manager.py:63-137](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/config/settings_manager.py#L63-L137), [pyproject.toml:12-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L12-L16)
<!-- END:AUTOGEN deepeval_09_config_and_cli_commands -->

---

<!-- BEGIN:AUTOGEN deepeval_09_config_and_cli_pytest -->
## pytest 插件

项目通过 `pytest11` 入口点自动注册 `deepeval.plugins.plugin`，因此安装 DeepEval 后，pytest 可自动加载该插件 ([pyproject.toml:15-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L15-L16))。

| 钩子 | 作用 |
|---|---|
| `pytest_addoption` | 注册 `--identifier`，默认 `None`，用于标识测试运行 ([plugin.py:20-26](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L20-L26)) |
| `pytest_configure` | 在 xdist 派生 worker 之前设置遥测运行 ID，使整个并行会话共享一个 ID ([plugin.py:29-33](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L29-L33)) |
| `pytest_sessionstart` | 若已处于 DeepEval 运行状态，则启用落盘并创建测试运行；同时在符合归属条件的进程中进入 `skip_if_empty=True` 的评估遥测作用域 ([plugin.py:51-74](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L51-L74)) |
| `pytest_runtest_protocol` | 以 `tryfirst` 优先级把测试项名称写入 `PYTEST_RUN_TEST_NAME` ([plugin.py:77-82](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L77-L82)) |
| `pytest_runtest_call` | 在 DeepEval 运行状态下，为每个测试建立 `EVALUATE` 会话、启动自动 tracing、进入自定义 `Observer`，结束后恢复前一个会话 ([plugin.py:85-113](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L85-L113)) |
| `pytest_sessionfinish` | 关闭会话级遥测作用域；评估断言失败被视为评估结果，不主动据此改写退出状态 ([plugin.py:116-127](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L116-L127)) |
| `pytest_terminal_summary` | 输出被跳过测试及其原因 ([plugin.py:130-134](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L130-L134)) |

并行执行时，只有 xdist worker 或未启用分布式的进程负责建立评估遥测作用域，避免控制器额外产生一次空运行。普通 pytest 会话若没有 DeepEval 断言，也会因 `skip_if_empty=True` 保持静默 ([plugin.py:36-45](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L36-L45), [plugin.py:62-74](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L62-L74))。

Sources: [plugin.py:20-134](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/deepeval/plugins/plugin.py#L20-L134), [pyproject.toml:15-16](https://github.com/confident-ai/deepeval/blob/125713992704a3c556166c72aae71298326a30e8/pyproject.toml#L15-L16)
<!-- END:AUTOGEN deepeval_09_config_and_cli_pytest -->

---
