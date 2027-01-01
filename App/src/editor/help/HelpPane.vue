<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UInput from "@nuxt/ui/components/Input.vue";
import { computed, nextTick, useTemplateRef, watch } from "vue";
import { GROUPS, TOPIC_IDS } from "../../core/reference";
import type { GuideKind } from "../../core/guideName";
import { USAGE_GROUPS, searchHelp } from "../../core/usage";
import type { HelpHit } from "../../core/usage";
import { sectionOf } from "../useHelp";
import type { Page, Section } from "../useHelp";
import HelpList from "./HelpList.vue";
import ReferenceArticle from "./ReferenceArticle.vue";
import UsageArticle from "./UsageArticle.vue";

const props = defineProps<{ page: Page; visible: boolean }>();
const query = defineModel<string>("query", { required: true });
const emit = defineEmits<{ open: [page: Page]; saveGuide: [kind: GuideKind] }>();

const SECTIONS: { value: Section; label: string }[] = [
  { value: "syntax", label: "書き方" },
  { value: "usage", label: "使い方" },
];

interface Group {
  title: string;
  hits: HelpHit[];
}
const usageGroups = USAGE_GROUPS.map(({ title, ids }): Group => ({
  title,
  hits: ids.map((id) => ({ entry: { kind: "usage", id }, attrs: [] })),
}));
const syntaxGroups: Group[] = [
  {
    title: "共通の話題",
    hits: TOPIC_IDS.map((id) => ({ entry: { kind: "topic", id }, attrs: [] })),
  },
  ...GROUPS.map(({ title, names }) => ({
    title,
    hits: names.map((name): HelpHit => ({ entry: { kind: "element", name }, attrs: [] })),
  })),
];
const searching = computed(() => query.value.trim() !== "");
const section = computed(() => sectionOf(props.page));
const results = computed(() => {
  const { usage, syntax } = searchHelp(query.value);
  return [
    { title: "使い方", hits: usage },
    { title: "書き方", hits: syntax },
  ].filter(({ hits }) => hits.length > 0);
});

const openIndex = (next: Section) => emit("open", { kind: "index", section: next });

// 検索中に押したら、検索をやめて一覧に戻る
function showSection(next: Section) {
  if (!searching.value && next === section.value) return;
  query.value = "";
  openIndex(next);
}

// 説明を開いたまま検索したら、一覧に戻って結果を見せる
function search(value: string) {
  query.value = value;
  if (props.page.kind !== "index") openIndex(section.value);
  else if (body.value) body.value.scrollTop = 0;
}

const body = useTemplateRef("body");
/** 一覧と検索結果の、それぞれの位置 */
const indexTops: Partial<Record<Section | "search", number>> = {};
const indexKey = (page: Page, value: string) => (value.trim() === "" ? sectionOf(page) : "search");
let hiddenTop = 0;
// 表示が変わる前の位置を控える。非表示の間は位置が失われるため
watch(
  () => [props.page, props.visible, query.value] as const,
  (_, [page, visible, value]) => {
    if (!visible || !body.value) return;
    hiddenTop = body.value.scrollTop;
    if (page.kind === "index") indexTops[indexKey(page, value)] = hiddenTop;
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
      body.value.scrollTop = value === oldValue ? (indexTops[indexKey(page, value)] ?? 0) : 0;
      return;
    }
    body.value.scrollTop = 0;
    if ("attr" in page && page.attr) {
      body.value.querySelector(`[data-attr="${page.attr}"]`)?.scrollIntoView({ block: "center" });
    }
  },
);
</script>

<template>
  <div class="help">
    <div class="tools">
      <UButton
        v-if="page.kind !== 'index'"
        color="neutral"
        variant="ghost"
        size="sm"
        icon="i-lucide-chevron-left"
        :label="searching ? '検索結果' : '一覧'"
        @click="openIndex(section)"
      />
      <div v-else class="sections" role="group" aria-label="ヘルプの種類">
        <button
          v-for="{ value, label } in SECTIONS"
          :key="value"
          type="button"
          class="section-button"
          :aria-pressed="!searching && section === value"
          @click="showSection(value)"
        >
          {{ label }}
        </button>
      </div>
      <UInput
        :model-value="query"
        class="min-w-0 flex-1"
        size="sm"
        icon="i-lucide-search"
        type="search"
        placeholder="ヘルプを検索"
        aria-label="ヘルプを検索"
        @update:model-value="search(String($event))"
      />
    </div>
    <div ref="body" class="body">
      <UsageArticle
        v-if="page.kind === 'usage'"
        :id="page.id"
        @open="emit('open', $event)"
        @save-guide="emit('saveGuide', $event)"
      />
      <ReferenceArticle
        v-else-if="page.kind !== 'index'"
        :entry="page"
        :attr="page.attr"
        @open="emit('open', { kind: 'element', name: $event })"
      />
      <template v-else-if="searching">
        <p role="status" :class="{ 'sr-only': results.length > 0 }">
          {{ results.length === 0 ? "見つかりません" : results.map(({ title, hits }) => `${title} ${hits.length}件`).join("、") }}
        </p>
        <section v-for="{ title, hits } in results" :key="title" class="section">
          <h2>{{ title }}（{{ hits.length }}件）</h2>
          <HelpList :hits="hits" @open="(entry, attr) => emit('open', { ...entry, attr })" />
        </section>
      </template>
      <template v-else>
        <section v-for="group in section === 'usage' ? usageGroups : syntaxGroups" :key="group.title" class="section">
          <h2>{{ group.title }}</h2>
          <HelpList :hits="group.hits" @open="(entry) => emit('open', entry)" />
        </section>
      </template>
    </div>
  </div>
</template>

<style scoped>
.help {
  display: flex;
  flex-direction: column;
  height: 100%;
  font-size: var(--small-text);
}

.tools {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ui-border);
}

.sections {
  display: flex;
  flex-shrink: 0;
  gap: 2px;
  padding: 2px;
  border-radius: 6px;
  background: var(--ui-bg-elevated);
}

.section-button {
  padding: 2px 10px;
  border-radius: 4px;
  color: var(--ui-text-muted);
  cursor: pointer;
}

.section-button:hover,
.section-button:focus-visible {
  color: var(--ui-text-highlighted);
}

.section-button[aria-pressed="true"] {
  background: var(--ui-bg);
  color: var(--ui-text-highlighted);
  font-weight: bold;
}

@media (pointer: coarse) {
  .section-button {
    min-height: 40px;
  }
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
