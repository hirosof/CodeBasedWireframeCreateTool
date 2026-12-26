<script setup lang="ts">
import { computed } from "vue";
import type { EntryView } from "./useEntries";

const props = defineProps<{
  /** プロジェクトの名前。1画面のファイルでは null */
  title: string | null;
  items: EntryView[];
  selected: number | null;
}>();
const emit = defineEmits<{ select: [id: number] }>();

const groups = computed(() =>
  (
    [
      ["screen", "画面"],
      ["component", "共通部品"],
    ] as const
  )
    // 1画面のファイルに、共通部品はない
    .filter(([kind]) => kind === "screen" || props.title !== null)
    .map(([kind, label]) => ({ label, items: props.items.filter((item) => item.kind === kind) })),
);

const hasError = (item: EntryView) => item.diagnostics.some((d) => d.severity === "error");
</script>

<template>
  <nav class="entries" aria-label="画面と共通部品">
    <div v-if="title !== null" class="title" :title="title">{{ title }}</div>
    <section v-for="group in groups" :key="group.label">
      <h2 class="group">{{ group.label }}</h2>
      <ul>
        <li v-for="item in group.items" :key="item.id">
          <button
            type="button"
            class="entry"
            :title="item.name || '名前なし'"
            :aria-current="item.id === selected"
            @click="emit('select', item.id)"
          >
            <span :class="['name', { unnamed: item.name === '' }]">{{ item.name || "名前なし" }}</span>
            <span
              v-if="item.diagnostics.length > 0"
              :class="['count', hasError(item) ? 'error' : 'warning']"
              :aria-label="`問題 ${item.diagnostics.length}件`"
              >●{{ item.diagnostics.length }}</span
            >
          </button>
        </li>
      </ul>
    </section>
  </nav>
</template>

<style scoped>
.entries {
  flex: 0 0 200px;
  overflow-y: auto;
  border-right: 1px solid var(--ui-border-accented);
  font-size: 13px;
}

/* 右側の見出しと高さを揃える */
.title {
  height: 33.5px;
  overflow: hidden;
  padding: 6px 12px;
  border-bottom: 1px solid var(--ui-border);
  background: var(--ui-bg-muted);
  font-weight: bold;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group {
  padding: 8px 12px 4px;
  color: var(--ui-text-muted);
}

.entry {
  display: flex;
  gap: 8px;
  width: 100%;
  padding: 4px 12px 4px 20px;
  text-align: left;
  cursor: pointer;
}

.entry:hover,
.entry:focus-visible {
  background: var(--ui-bg-elevated);
}

.entry[aria-current="true"] {
  background: var(--ui-bg-accented);
  font-weight: bold;
}

.name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.unnamed {
  color: var(--ui-text-muted);
}

.count.error {
  color: var(--ui-error);
}

.count.warning {
  color: var(--ui-warning);
}
</style>
