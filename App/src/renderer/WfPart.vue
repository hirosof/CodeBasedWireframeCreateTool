<script setup lang="ts">
import { computed } from "vue";
import type { WfNode } from "../core/model";
import { layoutStyle, sizeStyle } from "./style";
import type { Direction } from "./style";

const props = defineProps<{ node: WfNode; direction: Direction }>();
const size = computed(() => sizeStyle(props.node, props.direction));
</script>

<template>
  <!-- 余白や枠線が比率の計算に混ざらないよう、サイズは外枠が受け持つ -->
  <div class="wf-cell" :style="size">
    <div
      v-if="node.type === 'row' || node.type === 'column'"
      :class="`wf-${node.type}`"
      :style="layoutStyle(node)"
    >
      <WfPart v-for="(child, i) in node.children" :key="i" :node="child" :direction="node.type" />
    </div>
    <div v-else-if="node.type === 'box'" class="wf-box">
      <div v-if="node.title" class="wf-box-title">{{ node.title }}</div>
      <div class="wf-box-body" :style="layoutStyle(node)">
        <WfPart v-for="(child, i) in node.children" :key="i" :node="child" direction="column" />
      </div>
    </div>
    <div
      v-else-if="node.type === 'heading'"
      :class="['wf-heading', `wf-heading-${node.level}`]"
    >
      {{ node.text }}
    </div>
    <div v-else-if="node.type === 'text' || node.type === 'link'" :class="`wf-${node.type}`">
      {{ node.text }}
    </div>
    <div v-else :class="`wf-${node.type}`"></div>
  </div>
</template>
