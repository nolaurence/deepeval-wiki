import type { DefaultTheme } from "vitepress";

export const wikiSidebar: DefaultTheme.SidebarItem[] = [
  {
    "text": "概览",
    "items": [
      {
        "text": "安装与配置\n<small>Overview</small>",
        "link": "/01_overview.html#阅读路线"
      },
      {
        "text": "核心概念\n<small>Overview</small>",
        "link": "/01_overview.html#核心概念"
      },
      {
        "text": "系统架构\n<small>Overview</small>",
        "link": "/02_architecture.html#分层架构"
      }
    ]
  },
  {
    "text": "核心评估系统",
    "items": [
      {
        "text": "测试用例与数据结构\n<small>Core Evaluation System</small>",
        "link": "/06_test-case-and-results.html#测试用例模型"
      },
      {
        "text": "评估执行\n<small>Core Evaluation System</small>",
        "link": "/04_evaluation-engine.html#evaluate-与-assert-test"
      },
      {
        "text": "测试运行管理\n<small>Core Evaluation System</small>",
        "link": "/06_test-case-and-results.html#testrun-生命周期"
      },
      {
        "text": "缓存系统\n<small>Core Evaluation System</small>",
        "link": "/04_evaluation-engine.html#缓存、错误与超时"
      }
    ]
  },
  {
    "text": "指标体系",
    "items": [
      {
        "text": "指标类型与基类\n<small>Metrics System</small>",
        "link": "/05_metrics.html#指标模型与阈值"
      },
      {
        "text": "GEval 与自定义指标\n<small>Metrics System</small>",
        "link": "/05_metrics.html#自定义指标与分类器"
      },
      {
        "text": "内置指标实现\n<small>Metrics System</small>",
        "link": "/05_metrics.html#内置指标分类"
      },
      {
        "text": "指标执行流程\n<small>Metrics System</small>",
        "link": "/05_metrics.html#llm-as-a-judge-流程"
      }
    ]
  },
  {
    "text": "数据管理",
    "items": [
      {
        "text": "评估数据集\n<small>Data Management</small>",
        "link": "/10_datasets-and-synthesis.html#数据集与-golden"
      },
      {
        "text": "Golden 记录\n<small>Data Management</small>",
        "link": "/10_datasets-and-synthesis.html#数据集与-golden"
      },
      {
        "text": "合成数据生成\n<small>Data Management</small>",
        "link": "/10_datasets-and-synthesis.html#测试数据合成"
      },
      {
        "text": "数据集操作与持久化\n<small>Data Management</small>",
        "link": "/10_datasets-and-synthesis.html#confident-ai-数据交互"
      },
      {
        "text": "多模态与工具支持\n<small>Data Management</small>",
        "link": "/08_integrations.html#框架支持矩阵"
      },
      {
        "text": "对话模拟器\n<small>Data Management</small>",
        "link": "/11_engineering.html#对话模拟器"
      }
    ]
  },
  {
    "text": "追踪与可观测性",
    "items": [
      {
        "text": "Trace Manager 与 Observer\n<small>Tracing and Observability</small>",
        "link": "/07_tracing.html#trace-与-span-模型"
      },
      {
        "text": "Span 类型与层级\n<small>Tracing and Observability</small>",
        "link": "/07_tracing.html#trace-与-span-模型"
      },
      {
        "text": "框架集成\n<small>Tracing and Observability</small>",
        "link": "/08_integrations.html#两种集成模式"
      },
      {
        "text": "OpenTelemetry 集成\n<small>Tracing and Observability</small>",
        "link": "/07_tracing.html#opentelemetry-桥接"
      },
      {
        "text": "追踪评估与指标\n<small>Tracing and Observability</small>",
        "link": "/07_tracing.html#在线评估与追踪上下文"
      },
      {
        "text": "生产监控\n<small>Tracing and Observability</small>",
        "link": "/07_tracing.html#上报与本地检查"
      }
    ]
  },
  {
    "text": "LLM 提供商集成",
    "items": [
      {
        "text": "模型抽象\n<small>LLM Provider Integration</small>",
        "link": "/08_integrations.html#两种集成模式"
      },
      {
        "text": "模型配置与初始化\n<small>LLM Provider Integration</small>",
        "link": "/03_getting-started.html#模型凭据与配置"
      }
    ]
  },
  {
    "text": "CLI 与平台集成",
    "items": [
      {
        "text": "DeepEval CLI\n<small>CLI and Platform Integration</small>",
        "link": "/09_config-and-cli.html#cli-命令地图"
      },
      {
        "text": "Confident AI 平台\n<small>CLI and Platform Integration</small>",
        "link": "/09_config-and-cli.html#pytest-插件"
      },
      {
        "text": "Pytest 插件\n<small>CLI and Platform Integration</small>",
        "link": "/09_config-and-cli.html#pytest-插件"
      }
    ]
  },
  {
    "text": "配置与设置",
    "items": [
      {
        "text": "项目配置\n<small>Configuration and Settings</small>",
        "link": "/09_config-and-cli.html#配置体系"
      },
      {
        "text": "设置与环境变量\n<small>Configuration and Settings</small>",
        "link": "/09_config-and-cli.html#关键环境变量"
      },
      {
        "text": "提供商配置管理\n<small>Configuration and Settings</small>",
        "link": "/03_getting-started.html#模型凭据与配置"
      },
      {
        "text": "版本管理与遥测\n<small>Configuration and Settings</small>",
        "link": "/09_config-and-cli.html#关键环境变量"
      }
    ]
  },
  {
    "text": "高级功能",
    "items": [
      {
        "text": "基准测试\n<small>Advanced Features</small>",
        "link": "/11_engineering.html#typescript、测试与发布"
      },
      {
        "text": "提示词优化\n<small>Advanced Features</small>",
        "link": "/11_engineering.html#提示词优化"
      },
      {
        "text": "提示词管理\n<small>Advanced Features</small>",
        "link": "/11_engineering.html#提示词优化"
      },
      {
        "text": "Arena 模型比较\n<small>Advanced Features</small>",
        "link": "/11_engineering.html#提示词优化"
      },
      {
        "text": "智能体编程技能\n<small>Advanced Features</small>",
        "link": "/11_engineering.html#typescript、测试与发布"
      }
    ]
  },
  {
    "text": "开发与测试",
    "items": [
      {
        "text": "运行测试\n<small>Development and Testing</small>",
        "link": "/11_engineering.html#ci-测试矩阵"
      },
      {
        "text": "CI/CD 集成\n<small>Development and Testing</small>",
        "link": "/11_engineering.html#ci-测试矩阵"
      }
    ]
  },
  {
    "text": "术语表",
    "link": "/wiki-index.html#术语表"
  }
];
