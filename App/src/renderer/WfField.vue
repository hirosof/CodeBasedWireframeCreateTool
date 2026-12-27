<script setup lang="ts">
import { computed } from "vue";
import type { InputNode, SelectNode } from "../core/model";

const props = defineProps<{ node: InputNode | SelectNode }>();

const value = computed(() => {
  const { node } = props;
  if (node.type !== "select") return node.value;
  return node.selected === null ? "" : node.items[node.selected];
});
const placeholder = computed(() => (props.node.type === "select" ? "" : props.node.placeholder));
// 高さの指定があれば、欄をその高さまで広げる
const grows = computed(() => props.node.type === "textarea" || props.node.height.kind !== "auto");
</script>

<template>
  <div class="wf-field">
    <div v-if="node.label" class="wf-label">{{ node.label }}</div>
    <div :class="['wf-control', `wf-control-${node.type}`, { 'wf-control-grow': grows, 'wf-control-disabled': node.disabled }]">
      <div :class="['wf-value', { 'wf-placeholder': !value }]" :style="{ textAlign: node.textAlign }">{{ value || placeholder }}</div>
      <div v-if="node.type === 'select'">▼</div>
    </div>
  </div>
</template>
