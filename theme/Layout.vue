<script setup lang="ts">
import DefaultTheme from "vitepress/theme";
import { useRoute } from "vitepress";
import { computed, onMounted, onUnmounted, watch } from "vue";

const { page } = useRoute();
const route = computed(() => page.value);
let observer: MutationObserver | undefined;

function enhanceExternalLinks() {
  const anchors = document.querySelectorAll<HTMLAnchorElement>(".vp-doc a");
  anchors.forEach((anchor) => {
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

watch(() => route.value.path, observeLinks, { immediate: true, flush: "post" });
onMounted(observeLinks);
onUnmounted(() => observer?.disconnect());
</script>

<template>
  <DefaultTheme.Layout />
</template>
