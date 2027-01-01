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
const shown = computed(() => {
  const text = value.value || placeholder.value;
  return props.node.type === "textarea" ? keepIndent(text) : text;
});

/** 2行目からの行頭の空白だけを残し、ほかの空白は1つにまとめる */
function keepIndent(text: string): string {
  return text
    .split("\n")
    .map((line, i) => (i > 0 ? /^ */.exec(line)![0] : "") + line.replace(/[ \t]+/g, " ").replace(/^ | $/g, ""))
    .join("\n");
}
// 高さの指定があれば、欄をその高さまで広げる
const grows = computed(() => props.node.type === "textarea" || props.node.height.kind !== "auto");
</script>

<template>
  <div class="wf-field">
    <div v-if="node.label" class="wf-label">{{ node.label }}</div>
    <div :class="['wf-control', `wf-control-${node.type}`, { 'wf-control-grow': grows, 'wf-control-disabled': node.disabled }]">
      <div :class="['wf-value', { 'wf-placeholder': !value }]" :style="{ textAlign: node.textAlign }">{{ shown }}</div>
      <div v-if="node.type === 'select'">▼</div>
    </div>
  </div>
</template>
