<script setup lang="ts">
import { computed } from "vue";
import type { Diagnostic, Span } from "../core/model";

export interface ProblemSource {
  /** 画面か共通部品の番号 */
  id: number | null;
  name: string;
  code: string;
  diagnostics: Diagnostic[];
}

const props = defineProps<{ sources: ProblemSource[]; showNames: boolean }>();
const emit = defineEmits<{ select: [id: number | null, span: Span] }>();

const LABELS = { error: "エラー", warning: "警告" } as const;

const count = (severity: Diagnostic["severity"]) =>
  items.value.filter((d) => d.severity === severity).length;

const items = computed(() =>
  props.sources.flatMap(({ id, name, code, diagnostics }) =>
    diagnostics.map((d) => ({
      ...d,
      id,
      name,
      line: code.slice(0, d.from).split("\n").length,
    })),
  ),
);
</script>

<template>
  <section class="problems" aria-label="エラーと警告">
    <header class="summary" role="status">
      <template v-if="items.length === 0">問題はありません</template>
      <template v-else>エラー {{ count("error") }}　警告 {{ count("warning") }}</template>
    </header>
    <ul v-if="items.length > 0" class="list">
      <li v-for="(item, i) in items" :key="i">
        <button type="button" class="item" @click="emit('select', item.id, item)">
          <span :class="['severity', item.severity]">{{ LABELS[item.severity] }}</span>
          <span v-if="showNames" class="name" :title="item.name">{{ item.name }}</span>
          <span class="line">{{ item.line }}行</span>
          <span class="message">{{ item.message }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.problems {
  border-top: 1px solid var(--ui-border-accented);
  font-size: var(--small-text);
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

.name {
  flex: 0 0 12em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.line {
  flex: 0 0 4em;
}

@media (pointer: coarse) {
  .item {
    align-items: center;
    min-height: 44px;
  }
}

/* 狭いときは、説明を次の行に回す */
@media (width < 768px) {
  .item {
    flex-wrap: wrap;
    gap: 0 12px;
  }

  .severity,
  .line {
    flex: none;
  }

  .name {
    flex: 0 1 auto;
  }

  .message {
    flex: 1 0 100%;
  }
}
</style>
