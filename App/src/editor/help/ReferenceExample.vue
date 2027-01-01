<script setup lang="ts">
import { computed } from "vue";
import { listDialogs } from "../../core/dialogs";
import { renderExample } from "../../core/reference";
import type { Example } from "../../core/reference";
import CopyButton from "../CopyButton.vue";
import WireframePreview from "../../renderer/WireframePreview.vue";
import { wireframeDark } from "../useSettings";

const props = defineProps<{ example: Example }>();
const screen = computed(() => renderExample(props.example).screen);
const dialogs = computed(
  () => (screen.value && listDialogs(screen.value)[props.example.dialog ?? 0]?.layers) ?? [],
);
/** そのまま貼れるよう、コード欄に表示する単位で分ける */
const sources = computed(() => {
  const { component, xml } = props.example;
  if (!component) return [{ label: "", code: xml }];
  return [
    { label: "共通部品", code: component },
    { label: "画面", code: xml },
  ];
});
</script>

<template>
  <div class="example">
    <div v-for="{ label, code } in sources" :key="label" class="source">
      <div v-if="label" class="label">{{ label }}</div>
      <pre tabindex="0" :aria-label="`記述例 ${label}`.trim()">{{ code }}</pre>
      <CopyButton class="copy" :text="code" />
    </div>
    <div class="result">
      <WireframePreview
        v-if="screen"
        :screen="screen"
        :dialogs="dialogs"
        :dark="wireframeDark"
        class="screen"
      />
    </div>
  </div>
</template>

<style scoped>
.example {
  border: 1px solid var(--ui-border-accented);
}

.source {
  position: relative;
}

pre {
  overflow-x: auto;
  padding: 40px 12px 12px;
  background: var(--ui-bg-muted);
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
  font-size: var(--small-text);
}

.source + .source {
  border-top: 1px solid var(--ui-border-accented);
}

.label {
  position: absolute;
  top: 12px;
  left: 12px;
  color: var(--ui-text-muted);
  font-size: 12px;
}

.copy {
  position: absolute;
  top: 8px;
  right: 8px;
}

.result {
  overflow-x: auto;
  padding: 12px;
  border-top: 1px solid var(--ui-border-accented);
  background: var(--ui-bg-accented);
}

.screen {
  width: max-content;
}

/* 大きくした「コピー」が、1行目に重ならないようにする */
@media (pointer: coarse) {
  pre {
    padding-top: 56px;
  }
}
</style>
