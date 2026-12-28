<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UContextMenu from "@nuxt/ui/components/ContextMenu.vue";
import UDropdownMenu from "@nuxt/ui/components/DropdownMenu.vue";
import { computed } from "vue";
import type { EntryKind } from "../core/project";
import type { EntryView } from "./useEntries";
import { KIND_LABELS } from "./useEntryActions";

const props = defineProps<{
  /** プロジェクトの名前。1画面のファイルでは null */
  title: string | null;
  items: EntryView[];
  selected: number | null;
}>();
const emit = defineEmits<{
  select: [id: number];
  add: [kind: EntryKind];
  import: [];
  export: [item: EntryView];
  rename: [item: EntryView];
  renameTitle: [];
  showCode: [];
  paste: [];
  duplicate: [item: EntryView];
  move: [item: EntryView, direction: -1 | 1];
  remove: [item: EntryView];
}>();

const groups = computed(() =>
  (["screen", "component"] as const).map((kind) => ({
    kind,
    label: KIND_LABELS[kind],
    items: props.items.filter((item) => item.kind === kind),
  })),
);

const TITLE_ITEMS = [
  { label: "名前の変更", onSelect: () => emit("renameTitle") },
  { label: "全体のコードを表示", onSelect: () => emit("showCode") },
  { label: "コードを貼り付け", onSelect: () => emit("paste") },
];
const ADD_SCREEN_ITEMS = [
  { label: "新しい画面", onSelect: () => emit("add", "screen") },
  { label: ".wfdata を取り込む", onSelect: () => emit("import") },
];
const ADD_ITEMS = {
  screen: ADD_SCREEN_ITEMS,
  component: [{ label: "新しい共通部品", onSelect: () => emit("add", "component") }],
};

const button = { color: "neutral", variant: "ghost", size: "xs" } as const;

function menuOf(item: EntryView, index: number, count: number) {
  // XML が壊れている間は、名前の場所を確かめられない
  const rename = { label: "名前の変更", disabled: item.broken, onSelect: () => emit("rename", item) };
  if (props.title === null) return [[rename]];
  const duplicate = { label: "複製", disabled: item.broken, onSelect: () => emit("duplicate", item) };
  const exporting = {
    label: ".wfdata に書き出す",
    disabled: item.broken,
    onSelect: () => emit("export", item),
  };
  return [
    item.kind === "screen" ? [rename, duplicate, exporting] : [rename],
    [
      { label: "上へ", disabled: index === 0, onSelect: () => emit("move", item, -1) },
      { label: "下へ", disabled: index === count - 1, onSelect: () => emit("move", item, 1) },
    ],
    [{ label: "削除", color: "error" as const, onSelect: () => emit("remove", item) }],
  ];
}

/** 右クリックか長押しで、メニューを開いているか */
let menuOpen = false;
const setMenuOpen = (open: boolean) => (menuOpen = open);

/** 長押しの後に指を離しても、押したことにしない */
function ignoreClickAfterLongPress(event: MouseEvent) {
  if (!menuOpen) return;
  event.preventDefault();
  event.stopPropagation();
}

const hasError = (item: EntryView) => item.diagnostics.some((d) => d.severity === "error");
</script>

<template>
  <nav class="entries" aria-label="画面と共通部品" @click.capture="ignoreClickAfterLongPress">
    <!-- 右クリックでも、「…」や「＋」と同じメニューを出す -->
    <UContextMenu v-if="title !== null" :items="TITLE_ITEMS" @update:open="setMenuOpen">
      <div class="title">
        <span class="name" :title="title">{{ title }}</span>
        <UDropdownMenu :items="TITLE_ITEMS">
          <UButton v-bind="button" icon="i-lucide-ellipsis" aria-label="プロジェクトの操作" title="プロジェクトの操作" />
        </UDropdownMenu>
      </div>
    </UContextMenu>
    <section v-for="group in groups" :key="group.label">
      <UContextMenu :items="ADD_ITEMS[group.kind]" @update:open="setMenuOpen">
        <div class="group">
          <h2>{{ group.label }}</h2>
          <UDropdownMenu v-if="group.kind === 'screen'" :items="ADD_SCREEN_ITEMS">
            <UButton v-bind="button" icon="i-lucide-plus" aria-label="画面を追加" title="画面を追加" />
          </UDropdownMenu>
          <UButton
            v-else
            v-bind="button"
            icon="i-lucide-plus"
            :aria-label="`${group.label}を追加`"
            :title="`${group.label}を追加`"
            @click="emit('add', group.kind)"
          />
        </div>
      </UContextMenu>
      <ul>
        <UContextMenu
          v-for="(item, i) in group.items"
          :key="item.id"
          :items="menuOf(item, i, group.items.length)"
          @update:open="setMenuOpen"
        >
          <li :class="['row', { current: item.id === selected }]">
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
            <UDropdownMenu :items="menuOf(item, i, group.items.length)">
              <UButton
                v-bind="button"
                icon="i-lucide-ellipsis"
                :aria-label="`${item.name || '名前なし'}の操作`"
                title="操作"
              />
            </UDropdownMenu>
          </li>
        </UContextMenu>
      </ul>
    </section>
  </nav>
</template>

<style scoped>
.entries {
  flex: 0 0 200px;
  overflow-y: auto;
  border-right: 1px solid var(--ui-border-accented);
  font-size: var(--small-text);
}

/* 右側の見出しと高さを揃える */
.title {
  display: flex;
  align-items: center;
  height: var(--pane-header-height);
  padding: 0 4px 0 12px;
  border-bottom: 1px solid var(--ui-border);
  background: var(--ui-bg-muted);
  font-weight: bold;
}

.group {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 4px 2px 12px;
  color: var(--ui-text-muted);
}

.row {
  display: flex;
  align-items: center;
  padding-right: 4px;
}

.entry {
  display: flex;
  flex: 1;
  gap: 8px;
  min-width: 0;
  padding: 4px 4px 4px 20px;
  text-align: left;
  cursor: pointer;
}

.row:hover,
.row[data-state="open"] {
  background: var(--ui-bg-elevated);
}

.row.current {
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

@media (pointer: coarse) {
  .entry {
    align-items: center;
    min-height: 44px;
  }

  .entries :deep(button[data-slot="base"]) {
    min-width: 44px;
    min-height: 44px;
  }
}

.count.error {
  color: var(--ui-error);
}

.count.warning {
  color: var(--ui-warning);
}
</style>
