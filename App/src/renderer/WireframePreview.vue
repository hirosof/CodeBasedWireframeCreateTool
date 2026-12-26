<script setup lang="ts">
import { onMounted, shallowRef, useTemplateRef } from "vue";
import type { Screen } from "../core/model";
import wireframeCss from "./wireframe.css?inline";
import WfScreen from "./WfScreen.vue";

defineProps<{ screen: Screen; dark: boolean }>();

const host = useTemplateRef<HTMLElement>("host");
const mountPoint = shallowRef<HTMLElement>();

// エディタ側のスタイルが影響しないよう、Shadow DOM の中に描画する
onMounted(() => {
  const root = host.value!.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = wireframeCss;
  const container = document.createElement("div");
  root.append(style, container);
  mountPoint.value = container;
});
</script>

<template>
  <div ref="host">
    <Teleport v-if="mountPoint" :to="mountPoint">
      <WfScreen :screen="screen" :dark="dark" />
    </Teleport>
  </div>
</template>
