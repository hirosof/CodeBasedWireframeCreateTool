<script setup lang="ts">
import { computed } from "vue";
import type { GuideKind } from "../../core/guideName";
import type { ElementName } from "../../core/reference";
import { USAGE_DOCS } from "../../core/usage";
import type { HelpEntry, HelpHit, UsageId } from "../../core/usage";
import GuideButton from "../GuideButton.vue";
import DocText from "./DocText.vue";
import HelpList from "./HelpList.vue";

/** embedded は、見出しのあるダイアログの中に出すとき。ほかの項目へは移れない */
const props = defineProps<{ id: UsageId; embedded?: boolean }>();
const emit = defineEmits<{ open: [entry: HelpEntry]; saveGuide: [kind: GuideKind] }>();

const doc = computed(() => USAGE_DOCS[props.id]);
const openElement = (name: ElementName) => emit("open", { kind: "element", name });
const related = computed(() => (doc.value.related ?? []).map((entry): HelpHit => ({ entry, attrs: [] })));
</script>

<template>
  <article>
    <h2 v-if="!embedded">{{ doc.title }}</h2>
    <section v-for="(section, i) in doc.sections" :key="i">
      <h3 v-if="section.title">{{ section.title }}</h3>
      <p v-for="text in section.texts" :key="text"><DocText :text="text" @open="openElement" /></p>
      <ol v-if="section.steps">
        <li v-for="step in section.steps" :key="step"><DocText :text="step" @open="openElement" /></li>
      </ol>
      <table v-if="section.table" :class="{ 'with-buttons': section.table.guides }">
        <thead>
          <tr><th v-for="column in section.table.columns" :key="column">{{ column }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="(row, r) in section.table.rows" :key="row[0]">
            <td v-for="cell in row" :key="cell"><DocText :text="cell" @open="openElement" /></td>
            <td v-if="section.table.guides">
              <GuideButton :kind="section.table.guides[r]" @save="emit('saveGuide', $event)" />
            </td>
          </tr>
        </tbody>
      </table>
      <ul v-if="section.notes" class="notes">
        <li v-for="note in section.notes" :key="note"><DocText :text="note" @open="openElement" /></li>
      </ul>
    </section>
    <section v-if="!embedded && related.length > 0">
      <h3>関連する説明</h3>
      <HelpList :hits="related" @open="(entry) => emit('open', entry)" />
    </section>
  </article>
</template>

<style scoped>
article {
  container-type: inline-size;
}

h2 {
  font-size: 20px;
  font-weight: bold;
}

h3 {
  margin: 20px 0 6px;
  font-size: 14px;
  font-weight: bold;
}

p {
  margin-top: 6px;
}

ol,
.notes {
  margin-top: 6px;
  padding-left: 1.6em;
}

ol {
  list-style: decimal;
}

.notes {
  list-style: disc;
}

/* URL や記述例は長いため、途中で折り返す */
ol :deep(code),
.with-buttons :deep(code),
.notes :deep(code) {
  overflow-wrap: anywhere;
  white-space: normal;
}

table {
  width: 100%;
  margin-top: 8px;
  border-collapse: collapse;
}

th,
td {
  padding: 5px 8px;
  border: 1px solid var(--ui-border-accented);
  text-align: left;
  vertical-align: top;
}

/* 文の中の改行を、そのまま出す */
td {
  white-space: pre-line;
}

th {
  background: var(--ui-bg-muted);
  white-space: nowrap;
}

/* 3列が入らない幅では、ボタンを2列目の文の下に置く */
@container (width < 480px) {
  .with-buttons,
  .with-buttons :is(thead, tbody) {
    display: block;
  }

  .with-buttons tr {
    display: grid;
    grid-template-columns: 7.5em 1fr;
    border: 1px solid var(--ui-border-accented);
  }

  .with-buttons tr + tr,
  .with-buttons tbody tr {
    border-top: 0;
  }

  .with-buttons :is(th, td) {
    border: 0;
  }

  .with-buttons th:last-child {
    display: none;
  }

  .with-buttons td:last-child {
    grid-column: 2;
  }
}
</style>
