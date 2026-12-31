<script setup lang="ts">
import { useElementSize } from "@vueuse/core";
import { onMounted, shallowRef, useTemplateRef, watch } from "vue";
import type { Dialog, Screen } from "../core/model";
import guidesCss from "./guides.css?inline";
import { markStretched } from "./guides";
import wireframeCss from "./wireframe.css?inline";
import WfScreen from "./WfScreen.vue";

const props = defineProps<{
  screen: Screen;
  dialogs: Dialog[];
  dark: boolean;
  /** 伸びた部品の、指定した高さの位置に破線を出す */
  guides?: boolean;
}>();

const host = useTemplateRef<HTMLElement>("host");
const mountPoint = shallowRef<HTMLElement>();

// エディタ側のスタイルが影響しないよう、Shadow DOM の中に描画する
onMounted(() => {
  const root = host.value!.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = props.guides ? wireframeCss + guidesCss : wireframeCss;
  const container = document.createElement("div");
  root.append(style, container);
  mountPoint.value = container;
});

/** 部品を描いている場所 */
defineExpose({ root: mountPoint });

// 描画が済んでから測る。大きさの監視は、初回の描画と非表示からの復帰のため
const { height } = useElementSize(host);
watch(
  [() => props.screen, () => props.dialogs, height],
  () => {
    if (props.guides && mountPoint.value) markStretched(mountPoint.value);
  },
  { flush: "post" },
);
</script>

<template>
  <div ref="host">
    <Teleport v-if="mountPoint" :to="mountPoint">
      <WfScreen :screen="screen" :dialogs="dialogs" :dark="dark" />
    </Teleport>
  </div>
</template>
