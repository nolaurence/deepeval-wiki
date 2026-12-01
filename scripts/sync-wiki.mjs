import { constants } from "node:fs";
import { access, cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = path.join(siteDir, "content");
const contentDir = siteDir;

const wikiLinkPattern = /\[\[([^\]|]+?)(?:\|([^\]]+))?\]\]/g;
const pageLinkPattern = /^[A-Za-z0-9][A-Za-z0-9_-]*\.md$/;

async function exists(filePath) {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function convertWikiLinks(content) {
  let converted = content;
  for (const match of content.matchAll(wikiLinkPattern)) {
    const label = match[1].trim();
    const target = (match[2] ?? label).trim().split("#")[0];
    if (!pageLinkPattern.test(target)) continue;
    const route = target.replace(/\.md$/, ".html");
    const displayLabel = label === target ? target.replace(/\.md$/, "") : label;
    converted = converted.replace(match[0], `[${displayLabel}](./${route})`);
  }
  converted = converted.replace(
    /\[([^\]]+)\]\(([A-Za-z0-9][A-Za-z0-9_-]*)\.md\)/g,
    (_, label, page) => `[${label}](./${page}.html)`,
  );
  return converted;
}

function placeSourceFilesAfterTitle(markdown) {
  const detailsPattern = /^<details>\s*<summary>📚 Relevant source files<\/summary>[\s\S]*?^<\/details>\s*/m;
  const details = markdown.match(detailsPattern);
  if (!details) return markdown;

  const withoutDetails = markdown.replace(detailsPattern, "");
  return withoutDetails.replace(/^# .+$/m, (title) => `${title}\n\n${details[0].trim()}`);
}

async function syncDirectory(source, destination) {
  await mkdir(destination, { recursive: true });
  const entries = await readdir(source, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith("_") && entry.name !== "_reports") continue;
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      await syncDirectory(sourcePath, destinationPath);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      const markdown = await readFile(sourcePath, "utf8");
      const outputPath = entry.name === "README.md"
        ? path.join(destination, "wiki-index.md")
        : destinationPath;
      const webMarkdown = placeSourceFilesAfterTitle(await convertWikiLinks(markdown));
      await writeFile(outputPath, webMarkdown, "utf8");
    } else if (entry.isFile() && entry.name === "toc.yaml") {
      await cp(sourcePath, destinationPath);
    }
  }
}

if (!(await exists(path.join(sourceDir, "README.md")))) {
  throw new Error(`Wiki source not found: ${sourceDir}`);
}

await syncDirectory(sourceDir, contentDir);
await rm(path.join(contentDir, "wiki"), { recursive: true, force: true });

const sourceFiles = await readdir(sourceDir, { recursive: true });
const markdownFiles = sourceFiles.filter(
  (file) => file.endsWith(".md") && !file.startsWith("_"),
);
if (markdownFiles.length === 0) {
  throw new Error("No Markdown pages found in content/");
}

const homeSource = path.join(siteDir, "home.md");
const homeMarkdown = await readFile(homeSource, "utf8");
await writeFile(path.join(siteDir, "index.md"), homeMarkdown, "utf8");
await writeFile(path.join(contentDir, "index.md"), homeMarkdown, "utf8");

const toc = await readFile(path.join(contentDir, "toc.yaml"), "utf8");
const pages = [];
const pageBlocks = toc.split(/^  - id: /m).slice(1);
for (const block of pageBlocks) {
  const id = block.split(/\r?\n/, 1)[0].trim();
  const title = block.match(/^    title: "(.+)"$/m)?.[1] ?? id;
  const filename = block.match(/^    filename: "(.+)"$/m)?.[1];
  const description = block.match(/^    description: "(.+)"$/m)?.[1] ?? "";
  if (!filename) throw new Error(`Page ${id} is missing a filename`);
  pages.push({ id, title, filename, description });
}

const pageById = new Map(pages.map((page) => [page.id, page]));
const pageByFilename = new Map(
  pages.map((page) => [page.filename.replace(/\.md$/, ""), page]),
);
const sidebarGroups = [
  {
    text: "概览",
    items: [
      ["01_overview", "Overview", "安装与配置", "阅读路线"],
      ["01_overview", "Overview", "核心概念", "核心概念"],
      ["02_architecture", "Overview", "系统架构", "分层架构"],
    ],
  },
  {
    text: "核心评估系统",
    items: [
      ["06_test-case-and-results", "Core Evaluation System", "测试用例与数据结构", "测试用例模型"],
      ["04_evaluation-engine", "Core Evaluation System", "评估执行", "evaluate-与-assert_test"],
      ["06_test-case-and-results", "Core Evaluation System", "测试运行管理", "TestRun-生命周期"],
      ["04_evaluation-engine", "Core Evaluation System", "缓存系统", "缓存、错误与超时"],
    ],
  },
  {
    text: "指标体系",
    items: [
      ["05_metrics", "Metrics System", "指标类型与基类", "指标模型与阈值"],
      ["05_metrics", "Metrics System", "GEval 与自定义指标", "自定义指标与分类器"],
      ["05_metrics", "Metrics System", "内置指标实现", "内置指标分类"],
      ["05_metrics", "Metrics System", "指标执行流程", "LLM-as-a-Judge-流程"],
    ],
  },
  {
    text: "数据管理",
    items: [
      ["10_datasets-and-synthesis", "Data Management", "评估数据集", "数据集与-Golden"],
      ["10_datasets-and-synthesis", "Data Management", "Golden 记录", "数据集与-Golden"],
      ["10_datasets-and-synthesis", "Data Management", "合成数据生成", "测试数据合成"],
      ["10_datasets-and-synthesis", "Data Management", "数据集操作与持久化", "Confident-AI-数据交互"],
      ["08_integrations", "Data Management", "多模态与工具支持", "框架支持矩阵"],
      ["11_engineering", "Data Management", "对话模拟器", "对话模拟器"],
    ],
  },
  {
    text: "追踪与可观测性",
    items: [
      ["07_tracing", "Tracing and Observability", "Trace Manager 与 Observer", "Trace-与-Span-模型"],
      ["07_tracing", "Tracing and Observability", "Span 类型与层级", "Trace-与-Span-模型"],
      ["08_integrations", "Tracing and Observability", "框架集成", "两种集成模式"],
      ["07_tracing", "Tracing and Observability", "OpenTelemetry 集成", "OpenTelemetry-桥接"],
      ["07_tracing", "Tracing and Observability", "追踪评估与指标", "在线评估与追踪上下文"],
      ["07_tracing", "Tracing and Observability", "生产监控", "上报与本地检查"],
    ],
  },
  {
    text: "LLM 提供商集成",
    items: [
      ["08_integrations", "LLM Provider Integration", "模型抽象", "两种集成模式"],
      ["03_getting-started", "LLM Provider Integration", "模型配置与初始化", "模型凭据与配置"],
    ],
  },
  {
    text: "CLI 与平台集成",
    items: [
      ["09_config-and-cli", "CLI and Platform Integration", "DeepEval CLI", "CLI-命令地图"],
      ["09_config-and-cli", "CLI and Platform Integration", "Confident AI 平台", "pytest-插件"],
      ["09_config-and-cli", "CLI and Platform Integration", "Pytest 插件", "pytest-插件"],
    ],
  },
  {
    text: "配置与设置",
    items: [
      ["09_config-and-cli", "Configuration and Settings", "项目配置", "配置体系"],
      ["09_config-and-cli", "Configuration and Settings", "设置与环境变量", "关键环境变量"],
      ["03_getting-started", "Configuration and Settings", "提供商配置管理", "模型凭据与配置"],
      ["09_config-and-cli", "Configuration and Settings", "版本管理与遥测", "关键环境变量"],
    ],
  },
  {
    text: "高级功能",
    items: [
      ["11_engineering", "Advanced Features", "基准测试", "TypeScript、测试与发布"],
      ["11_engineering", "Advanced Features", "提示词优化", "提示词优化"],
      ["11_engineering", "Advanced Features", "提示词管理", "提示词优化"],
      ["11_engineering", "Advanced Features", "Arena 模型比较", "提示词优化"],
      ["11_engineering", "Advanced Features", "智能体编程技能", "TypeScript、测试与发布"],
    ],
  },
  {
    text: "开发与测试",
    items: [
      ["11_engineering", "Development and Testing", "运行测试", "CI-测试矩阵"],
      ["11_engineering", "Development and Testing", "CI/CD 集成", "CI-测试矩阵"],
    ],
  },
  {
    text: "术语表",
    link: "/wiki-index.html#术语表",
  },
];

function requirePage(id) {
  const page = pageById.get(id) ?? pageByFilename.get(id);
  if (!page) throw new Error(`Sidebar page ${id} was not found in toc.yaml`);
  return page;
}

const slugify = (value) => value
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[\u0000-\u001f]/g, "")
  .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, "-")
  .replace(/^-+|-+$/g, "")
  .replace(/^(\d)/, "_$1")
  .toLowerCase()
  .replace(/-{2,}/g, "-");

const sidebarItems = sidebarGroups.map((group) => {
  if (group.link) return group;
  return {
    text: group.text,
    items: group.items.map(([id, englishTitle, title, anchor]) => {
      const page = requirePage(id);
      const link = `/${page.filename.replace(/\.md$/, ".html")}#${slugify(anchor)}`;
      return {
        text: `${title}\n<small>${englishTitle}</small>`,
        link,
      };
    }),
  };
});

const sidebarSource = `export const wikiSidebar: DefaultTheme.SidebarItem[] = ${JSON.stringify(
  [
    ...sidebarItems,
  ],
  null,
  2,
)};`;

const navigationSource = `import type { DefaultTheme } from "vitepress";

${sidebarSource}
`;

await writeFile(
  path.join(siteDir, ".vitepress", "wiki-nav.generated.ts"),
  navigationSource,
  "utf8",
);
await writeFile(
  path.join(siteDir, ".vitepress", "wiki-nav.ts"),
  navigationSource,
  "utf8",
);

console.log(`Synced ${pages.length} wiki pages from content/ into the VitePress site.`);
