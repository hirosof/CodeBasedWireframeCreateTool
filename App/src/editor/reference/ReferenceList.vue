<script setup lang="ts">
import { ELEMENT_DOCS, TOPIC_DOCS } from "../../core/reference";
import type { Entry, SearchHit } from "../../core/reference";
import DocText from "./DocText.vue";

defineProps<{ hits: SearchHit[] }>();
const emit = defineEmits<{ open: [entry: Entry, attr?: string] }>();

const titleOf = (entry: Entry) =>
  entry.kind === "element" ? entry.name : TOPIC_DOCS[entry.id].title;
const summaryOf = (entry: Entry) =>
  (entry.kind === "element" ? ELEMENT_DOCS[entry.name] : TOPIC_DOCS[entry.id]).summary;
</script>

<template>
  <ul>
    <li v-for="{ entry, attrs } in hits" :key="titleOf(entry)" class="row">
      <button type="button" class="entry" @click="emit('open', entry)">
        <span :class="['title', { code: entry.kind === 'element' }]">{{ titleOf(entry) }}</span>
        <DocText :text="summaryOf(entry)" />
      </button>
      <div v-if="attrs.length > 0" class="attrs">
        属性：
        <button
          v-for="attr in attrs"
          :key="attr"
          type="button"
          class="attr code"
          @click="emit('open', entry, attr)"
        >
          {{ attr }}
        </button>
      </div>
    </li>
  </ul>
</template>

<style scoped>
.row {
  border-bottom: 1px solid var(--ui-border);
}

.entry {
  display: flex;
  gap: 12px;
  width: 100%;
  padding: 5px 8px;
  text-align: left;
  cursor: pointer;
}

.entry:hover,
.entry:focus-visible {
  background: var(--ui-bg-elevated);
}

.title {
  flex: 0 0 8em;
  color: var(--ui-primary);
}

.code {
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
}

.attrs {
  padding: 0 8px 5px calc(8em + 20px);
}

.attr {
  margin-right: 8px;
  color: var(--ui-primary);
  cursor: pointer;
}

@media (pointer: coarse) {
  .entry {
    align-items: center;
    min-height: 44px;
  }

  .attr {
    min-width: 40px;
    min-height: 40px;
    text-align: left;
  }
}

.attr:hover,
.attr:focus-visible {
  text-decoration: underline;
}
</style>
