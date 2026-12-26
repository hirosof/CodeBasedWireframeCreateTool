<script setup lang="ts">
import { computed } from "vue";
import type { WfNode } from "../core/model";
import { layoutStyle, sizeStyle } from "./style";
import type { Placement } from "./style";
import WfChildren from "./WfChildren.vue";
import WfField from "./WfField.vue";
import WfTable from "./WfTable.vue";

const props = defineProps<{ node: WfNode; placement: Placement }>();
const size = computed(() => sizeStyle(props.node, props.placement));
</script>

<template>
  <!-- 余白や枠線が比率の計算に混ざらないよう、サイズは外枠が受け持つ -->
  <div class="wf-cell" :style="size">
    <div
      v-if="node.type === 'row' || node.type === 'column'"
      :class="`wf-${node.type}`"
      :style="layoutStyle(node)"
    >
      <WfChildren :nodes="node.children" :placement="{ direction: node.type, align: node.align }" />
    </div>

    <div v-else-if="node.type === 'box'" class="wf-box">
      <div v-if="node.title" class="wf-box-title">{{ node.title }}</div>
      <div class="wf-box-body" :style="layoutStyle(node)">
        <WfChildren :nodes="node.children" :placement="{ direction: 'column', align: node.align }" />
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

    <WfField
      v-else-if="node.type === 'input' || node.type === 'textarea' || node.type === 'select'"
      :node="node"
    />

    <div v-else-if="node.type === 'checkbox' || node.type === 'radio'" class="wf-check">
      <div :class="['wf-mark', `wf-mark-${node.type}`, { 'wf-mark-on': node.checked }]"></div>
      <div>{{ node.text }}</div>
    </div>

    <div v-else-if="node.type === 'button'" :class="['wf-button', { 'wf-button-primary': node.primary }]">
      {{ node.text }}
    </div>

    <div
      v-else-if="node.type === 'image'"
      :class="['wf-image', { 'wf-image-auto': node.height.kind === 'auto' }]"
    >
      <div v-if="node.text" class="wf-image-text">{{ node.text }}</div>
    </div>

    <div v-else-if="node.type === 'list'">
      <div v-for="(item, i) in node.items" :key="i" class="wf-list-item">
        <div>•</div>
        <div>{{ item }}</div>
      </div>
    </div>

    <div
      v-else-if="node.type === 'menu' || node.type === 'tabs'"
      :class="node.type === 'menu' ? `wf-menu-${node.direction}` : 'wf-tabs'"
    >
      <div
        v-for="(item, i) in node.items"
        :key="i"
        :class="['wf-choice', { 'wf-choice-on': i === node.selected }]"
      >
        {{ item }}
      </div>
    </div>

    <WfTable v-else-if="node.type === 'table'" :node="node" />

    <div v-else :class="`wf-${node.type}`"></div>
  </div>
</template>
