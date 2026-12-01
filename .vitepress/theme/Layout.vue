<script setup lang="ts">
import DefaultTheme from "vitepress/theme";
import { onMounted, onUnmounted, ref } from "vue";

const sourceRepository = "https://github.com/confident-ai/deepeval";
const wikiRepository = "https://github.com/nolaurence/deepeval-wiki";
const sourceCommit = "125713992704a3c556166c72aae71298326a30e8";
const question = ref("");
const shareStatus = ref("");
let observer: MutationObserver | undefined;
let statusTimer: ReturnType<typeof setTimeout> | undefined;

function enhanceExternalLinks() {
  document.querySelectorAll<HTMLAnchorElement>(".vp-doc a").forEach((anchor) => {
    const href = anchor.getAttribute("href") ?? "";
    if (!href.startsWith("http") && !href.startsWith("//")) return;
    anchor.setAttribute("target", "_blank");
    anchor.setAttribute("rel", "noopener noreferrer");
  });
}

function observeLinks() {
  observer?.disconnect();
  enhanceExternalLinks();
  observer = new MutationObserver(enhanceExternalLinks);
  const content = document.querySelector(".vp-doc");
  if (content) observer.observe(content, { childList: true, subtree: true });
}

onMounted(() => {
  observeLinks();
});
onUnmounted(() => observer?.disconnect());

const editWikiUrl = `${wikiRepository}/edit/main/home.md`;
const shareIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg>`;

function copyPageLink() {
  const url = window.location.href;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(
      () => {
        shareStatus.value = "链接已复制";
        clearTimeout(statusTimer);
        statusTimer = setTimeout(() => (shareStatus.value = ""), 2400);
      },
      () => window.prompt("复制此页面链接", url),
    );
    return;
  }
  window.prompt("复制此页面链接", url);
}

function askDeepWiki() {
  const trimmed = question.value.trim();
  if (!trimmed) return;
  window.open(
    `https://deepwiki.com/search?q=${encodeURIComponent(`confident-ai/deepeval ${trimmed}`)}`,
    "_blank",
    "noopener,noreferrer",
  );
}
</script>

<template>
  <DefaultTheme.Layout>
    <template #nav-bar-title-after>
      <span class="wiki-repo-label">confident-ai/deepeval</span>
    </template>

    <template #nav-bar-content-before>
      <span class="wiki-source-note">中文源码 Wiki</span>
    </template>

    <template #nav-bar-content-after>
      <div class="wiki-nav-actions">
        <a class="wiki-nav-link" :href="editWikiUrl" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>
          <span>编辑 Wiki</span>
        </a>
        <a
          class="wiki-nav-link"
          href="#share"
          role="button"
          tabindex="0"
          @click.prevent="copyPageLink()"
          @keydown.enter.prevent="copyPageLink()"
          @keydown.space.prevent="copyPageLink()"
        >
          <span v-html="shareIcon" />
          <span>分享</span>
        </a>
        <span class="wiki-share-status" role="status" aria-live="polite">{{ shareStatus }}</span>
        <a class="wiki-nav-link" :href="sourceRepository" target="_blank" rel="noopener noreferrer" aria-label="访问 DeepEval 源码仓库">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.55v-2.15c-3.22.7-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.57-.29-5.27-1.29-5.27-5.72 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.05 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.44-2.71 5.42-5.29 5.71.42.36.79 1.07.79 2.16v3.2c0 .3.21.66.8.55A11.5 11.5 0 0 0 12 .5Z"/></svg>
        </a>
      </div>
    </template>

    <template #nav-screen-content-before>
      <nav class="wiki-mobile-nav" aria-label="Wiki 导航">
        <a href="/">Wiki 首页</a>
        <a href="/wiki-index.html">文档导航</a>
        <a href="/01_overview.html">项目概览</a>
        <a href="/02_architecture.html">系统架构</a>
        <a href="/03_getting-started.html">安装与快速开始</a>
        <a href="/04_evaluation-engine.html">评估执行引擎</a>
        <a href="/05_metrics.html">指标体系</a>
        <a href="/06_test-case-and-results.html">测试用例与结果模型</a>
        <a href="/07_tracing.html">追踪与可观测性</a>
        <a href="/08_integrations.html">框架集成</a>
        <a href="/09_config-and-cli.html">配置与命令行</a>
        <a href="/10_datasets-and-synthesis.html">数据集与合成</a>
        <a href="/11_engineering.html">工程化与扩展</a>
      </nav>
    </template>

    <template #doc-before>
      <div class="wiki-doc-heading">
        <p class="wiki-index-meta">
          最后索引：2026-12-01（<a :href="`${sourceRepository}/commit/${sourceCommit}`" target="_blank" rel="noopener noreferrer">{{ sourceCommit.slice(0, 7) }}</a>）
        </p>
      </div>
    </template>

    <template #home-hero-before>
      <div class="wiki-home-hero">
        <p class="wiki-index-meta">
          最后索引：2026-12-01（<a :href="`${sourceRepository}/commit/${sourceCommit}`" target="_blank" rel="noopener noreferrer">{{ sourceCommit.slice(0, 7) }}</a>）
        </p>
        <form class="wiki-ask wiki-home-ask" role="search" @submit.prevent="askDeepWiki">
          <div class="wiki-ask-field">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
            <input v-model="question" type="search" aria-label="向 DeepWiki 提问" placeholder="向 DeepWiki 提问 confident-ai/deepeval" />
            <button class="wiki-ask-submit" type="submit" aria-label="提交问题">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </button>
          </div>
          <p class="wiki-ask-hint">问题将在 DeepWiki 官方搜索中打开 · Enter 提交</p>
        </form>
      </div>
    </template>
  </DefaultTheme.Layout>
</template>
