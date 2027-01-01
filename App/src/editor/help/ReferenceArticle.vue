<script setup lang="ts">
import { computed } from "vue";
import {
  ELEMENT_DOCS,
  TOPIC_DOCS,
  describeChildren,
  describeParents,
  listAttrs,
} from "../../core/reference";
import type { ElementName, Entry, TopicDoc } from "../../core/reference";
import DocText from "./DocText.vue";
import ReferenceExample from "./ReferenceExample.vue";

const props = defineProps<{ entry: Entry; attr?: string }>();
const emit = defineEmits<{ open: [name: ElementName] }>();

const content = computed(() => {
  const { entry } = props;
  if (entry.kind === "topic") {
    const topic: TopicDoc = TOPIC_DOCS[entry.id];
    return { columns: ["書き方", "意味"], ...topic, attrs: [], places: [] };
  }
  return {
    ...ELEMENT_DOCS[entry.name],
    title: entry.name,
    columns: [],
    rows: [],
    attrs: listAttrs(entry.name),
    places: [
      { label: "書ける場所", text: describeParents(entry.name) },
      { label: "中に書けるもの", text: describeChildren(entry.name) },
    ],
  };
});
</script>

<template>
  <article>
    <h2 :class="{ code: entry.kind === 'element' }">{{ content.title }}</h2>
    <p><DocText :text="content.summary" @open="emit('open', $event)" /></p>

    <table v-if="content.rows.length > 0">
      <thead>
        <tr><th v-for="column in content.columns" :key="column">{{ column }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="[syntax, meaning] in content.rows" :key="syntax">
          <td><DocText :text="syntax" /></td>
          <td><DocText :text="meaning" @open="emit('open', $event)" /></td>
        </tr>
      </tbody>
    </table>

    <template v-if="content.attrs.length > 0">
      <h3>属性</h3>
      <table>
        <thead>
          <tr><th>名前</th><th>説明</th><th>値</th><th>省略したとき</th></tr>
        </thead>
        <tbody>
          <tr
            v-for="row in content.attrs"
            :key="row.name"
            :data-attr="row.name"
            :class="{ marked: row.name === attr }"
          >
            <td class="code name">{{ row.name }}</td>
            <td><DocText :text="row.summary" @open="emit('open', $event)" /></td>
            <td><DocText :text="row.values" /></td>
            <td><DocText :text="row.omitted" @open="emit('open', $event)" /></td>
          </tr>
        </tbody>
      </table>
    </template>

    <template v-for="place in content.places" :key="place.label">
      <h3>{{ place.label }}</h3>
      <p><DocText :text="place.text" @open="emit('open', $event)" /></p>
    </template>

    <template v-if="content.notes">
      <h3>使い方や注意点</h3>
      <ul class="notes">
        <li v-for="note in content.notes" :key="note">
          <DocText :text="note" @open="emit('open', $event)" />
        </li>
      </ul>
    </template>

    <h3>例</h3>
    <ReferenceExample v-for="example in content.examples" :key="example.xml" :example="example" />
  </article>
</template>

<style scoped>
h2 {
  font-size: 20px;
  font-weight: bold;
}

h3 {
  margin: 20px 0 6px;
  font-size: 14px;
  font-weight: bold;
}

.code {
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
}

.notes {
  padding-left: 1.4em;
  list-style: disc;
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

th {
  background: var(--ui-bg-muted);
  white-space: nowrap;
}

.name {
  white-space: nowrap;
}

.marked {
  background: color-mix(in srgb, var(--ui-primary) 18%, transparent);
}
</style>
