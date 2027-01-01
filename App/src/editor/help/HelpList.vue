<script setup lang="ts">
import { ELEMENT_DOCS, TOPIC_DOCS } from "../../core/reference";
import { USAGE_DOCS } from "../../core/usage";
import type { HelpEntry, HelpHit } from "../../core/usage";
import DocText from "./DocText.vue";

defineProps<{ hits: readonly HelpHit[] }>();
const emit = defineEmits<{ open: [entry: HelpEntry, attr?: string] }>();

function describe(entry: HelpEntry): { title: string; summary: string } {
  if (entry.kind === "element") return { title: entry.name, summary: ELEMENT_DOCS[entry.name].summary };
  return entry.kind === "topic" ? TOPIC_DOCS[entry.id] : USAGE_DOCS[entry.id];
}
</script>

<template>
  <ul>
    <li v-for="{ entry, attrs } in hits" :key="describe(entry).title" class="row">
      <button type="button" class="entry" @click="emit('open', entry)">
        <span :class="['title', { code: entry.kind === 'element' }]">{{ describe(entry).title }}</span>
        <DocText :text="describe(entry).summary" />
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
  /* 項目の名前は10文字まで */
  flex: 0 0 10em;
  color: var(--ui-primary);
}

.code {
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
}

.attrs {
  padding: 0 8px 5px calc(10em + 20px);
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
