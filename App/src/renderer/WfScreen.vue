<script setup lang="ts">
import type { Screen } from "../core/model";
import { layoutStyle } from "./style";
import WfPart from "./WfPart.vue";

defineProps<{ screen: Screen }>();
</script>

<template>
  <!-- 中身が高さを超えたら下に伸ばすため、高さは最小値として指定する -->
  <div
    class="wf-screen"
    :style="[{ width: `${screen.width}px`, minHeight: `${screen.height}px` }, layoutStyle(screen)]"
  >
    <WfPart v-for="(child, i) in screen.children" :key="i" :node="child" direction="column" />
  </div>
</template>
