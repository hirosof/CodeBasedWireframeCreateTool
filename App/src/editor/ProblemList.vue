<script setup lang="ts">
import { computed } from "vue";
import type { Diagnostic, Span } from "../core/model";

const props = defineProps<{ code: string; diagnostics: Diagnostic[] }>();
const emit = defineEmits<{ select: [span: Span] }>();

const LABELS = { error: "エラー", warning: "警告" } as const;

const count = (severity: Diagnostic["severity"]) =>
  props.diagnostics.filter((d) => d.severity === severity).length;

const items = computed(() =>
  props.diagnostics.map((d) => ({
    ...d,
    line: props.code.slice(0, d.from).split("\n").length,
  })),
);
</script>

<template>
  <section class="problems" aria-label="エラーと警告">
    <header class="summary" role="status">
      <template v-if="diagnostics.length === 0">問題はありません</template>
      <template v-else>エラー {{ count("error") }}　警告 {{ count("warning") }}</template>
    </header>
    <ul v-if="items.length > 0" class="list">
      <li v-for="(item, i) in items" :key="i">
        <button type="button" class="item" @click="emit('select', item)">
          <span :class="['severity', item.severity]">{{ LABELS[item.severity] }}</span>
          <span class="line">{{ item.line }}行</span>
          <span>{{ item.message }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.problems {
  border-top: 1px solid var(--ui-border-accented);
  font-size: 13px;
}

.summary {
  padding: 4px 12px;
  background: var(--ui-bg-muted);
}

.list {
  max-height: 132px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.item {
  display: flex;
  gap: 12px;
  width: 100%;
  padding: 4px 12px;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.item:hover,
.item:focus-visible {
  background: var(--ui-bg-elevated);
}

.severity {
  flex: 0 0 4em;
  font-weight: bold;
}

.severity.error {
  color: var(--ui-error);
}

.severity.warning {
  color: var(--ui-warning);
}

.line {
  flex: 0 0 4em;
}
</style>
