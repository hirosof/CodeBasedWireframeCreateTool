<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UInput from "@nuxt/ui/components/Input.vue";
import { computed, nextTick, useTemplateRef, watch } from "vue";
import { GROUPS, TOPIC_IDS, searchReference } from "../../core/reference";
import type { SearchHit } from "../../core/reference";
import type { Page } from "../useReference";
import ReferenceArticle from "./ReferenceArticle.vue";
import ReferenceList from "./ReferenceList.vue";

const props = defineProps<{ page: Page; visible: boolean }>();
const query = defineModel<string>("query", { required: true });
const emit = defineEmits<{ open: [page: Page] }>();

const sections: { title: string; hits: SearchHit[] }[] = [
  {
    title: "共通の話題",
    hits: TOPIC_IDS.map((id) => ({ entry: { kind: "topic", id }, attrs: [] })),
  },
  ...GROUPS.map(({ title, names }) => ({
    title,
    hits: names.map((name): SearchHit => ({ entry: { kind: "element", name }, attrs: [] })),
  })),
];
const searching = computed(() => query.value.trim() !== "");
const hits = computed(() => searchReference(query.value));

// 説明を開いたまま検索したら、一覧に戻って結果を見せる
function search(value: string) {
  query.value = value;
  if (props.page.kind !== "index") emit("open", { kind: "index" });
  else if (body.value) body.value.scrollTop = 0;
}

const body = useTemplateRef("body");
let indexTop = 0;
let hiddenTop = 0;
// 表示が変わる前の位置を控える。非表示の間は位置が失われるため
watch(
  () => [props.page, props.visible] as const,
  (_, [page, visible]) => {
    if (!visible || !body.value) return;
    hiddenTop = body.value.scrollTop;
    if (page.kind === "index") indexTop = hiddenTop;
  },
  { flush: "pre" },
);
watch(
  () => [props.page, props.visible, query.value] as const,
  async ([page, visible, value], [oldPage, , oldValue]) => {
    // 表示されるまでは、位置を変えられない
    await nextTick();
    if (!visible || !body.value) return;
    if (page === oldPage) {
      if (value === oldValue) body.value.scrollTop = hiddenTop;
      return;
    }
    if (page.kind === "index") {
      body.value.scrollTop = value === oldValue ? indexTop : 0;
      return;
    }
    body.value.scrollTop = 0;
    if (page.attr) {
      body.value.querySelector(`[data-attr="${page.attr}"]`)?.scrollIntoView({ block: "center" });
    }
  },
);
</script>

<template>
  <div class="reference">
    <div class="tools">
      <UButton
        v-if="page.kind !== 'index'"
        color="neutral"
        variant="ghost"
        size="sm"
        icon="i-lucide-chevron-left"
        :label="searching ? '検索結果' : '一覧'"
        @click="emit('open', { kind: 'index' })"
      />
      <UInput
        :model-value="query"
        class="flex-1"
        size="sm"
        icon="i-lucide-search"
        type="search"
        placeholder="要素、属性、「タブ」など"
        aria-label="リファレンスを検索"
        @update:model-value="search(String($event))"
      />
    </div>
    <div ref="body" class="body">
      <ReferenceArticle
        v-if="page.kind !== 'index'"
        :entry="page"
        :attr="page.attr"
        @open="emit('open', { kind: 'element', name: $event })"
      />
      <template v-else-if="searching">
        <p role="status">{{ hits.length === 0 ? "見つかりません" : `${hits.length}件` }}</p>
        <ReferenceList :hits="hits" @open="(entry, attr) => emit('open', { ...entry, attr })" />
      </template>
      <template v-else>
        <section v-for="section in sections" :key="section.title" class="section">
          <h2>{{ section.title }}</h2>
          <ReferenceList :hits="section.hits" @open="(entry) => emit('open', entry)" />
        </section>
      </template>
    </div>
  </div>
</template>

<style scoped>
.reference {
  display: flex;
  flex-direction: column;
  height: 100%;
  font-size: var(--small-text);
}

.tools {
  display: flex;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-border);
}

.body {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px;
}

.section + .section {
  margin-top: 20px;
}

h2 {
  margin-bottom: 4px;
  font-weight: bold;
}
</style>
