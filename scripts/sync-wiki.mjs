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

const groups = [
  { text: "开始使用", items: ["01_overview", "02_architecture", "03_getting-started"] },
  { text: "核心机制", items: ["04_evaluation-engine", "05_metrics", "06_test-case-and-results"] },
  { text: "集成与数据", items: ["07_tracing", "08_integrations", "09_config-and-cli", "10_datasets-and-synthesis"] },
  { text: "工程化", items: ["11_engineering"] },
];

const pageById = new Map(pages.map((page) => [page.id, page]));
const pageByFilename = new Map(
  pages.map((page) => [page.filename.replace(/\.md$/, ""), page]),
);
const sidebar = groups
  .map((group) => {
    const items = group.items
      .map((id) => pageById.get(id) ?? pageByFilename.get(id))
      .filter(Boolean)
      .map((page) => `{ text: ${JSON.stringify(page.title)}, link: "/${page.filename.replace(/\.md$/, ".html")}" }`)
      .join(",\n          ");
    return `{
          text: ${JSON.stringify(group.text)},
          collapsed: false,
          items: [
          ${items}
          ]
        }`;
  })
  .join(",\n        ");

const navigationSource = `import type { DefaultTheme } from "vitepress";

export const wikiSidebar: DefaultTheme.SidebarItem[] = [
  { text: "Wiki 首页", link: "/" },
  { text: "文档导航", link: "/wiki-index.html" },
  ${sidebar}
];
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

if (sidebar.includes("items: [\n          ]")) {
  throw new Error("One or more navigation groups are empty");
}

console.log(`Synced ${pages.length} wiki pages from content/ into the VitePress site.`);
