<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UContextMenu from "@nuxt/ui/components/ContextMenu.vue";
import UDropdownMenu from "@nuxt/ui/components/DropdownMenu.vue";
import UIcon from "@nuxt/ui/components/Icon.vue";
import { computed } from "vue";
import type { ImportKind } from "../core/exchange";
import type { Diagnostic } from "../core/model";
import { groupByFolder } from "../core/folders";
import type { EntryKind } from "../core/project";
import { folderKey } from "./useClosedFolders";
import type { EntryView } from "./useEntries";
import { KIND_LABELS } from "./useEntryActions";

const props = defineProps<{
  /** プロジェクトの名前。1画面のファイルでは null */
  title: string | null;
  items: EntryView[];
  selected: number | null;
  /** 閉じているフォルダー */
  closed: ReadonlySet<string>;
}>();
const emit = defineEmits<{
  select: [id: number];
  toggle: [folder: string];
  add: [kind: EntryKind];
  import: [kind: ImportKind];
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
  (["screen", "component"] as const).map((kind) => {
    const items = props.items.filter((item) => item.kind === kind);
    return { kind, label: KIND_LABELS[kind], count: items.length, rows: listRows(items) };
  }),
);

interface FolderRow {
  key: string;
  name: string;
  open: boolean;
  /** 中の項目の問題。閉じているときに件数を出す */
  diagnostics: Diagnostic[];
}
interface ItemRow {
  key: number;
  item: EntryView;
  /** 同じ種類の中での、ファイルに書かれている順番 */
  index: number;
  inFolder: boolean;
}

/** 一覧に出す行。フォルダーを上、入れていない項目を下に並べる */
function listRows(items: EntryView[]): (FolderRow | ItemRow)[] {
  const { folders, loose } = groupByFolder(items);
  const toRow = (item: EntryView, inFolder: boolean): ItemRow => ({
    key: item.id,
    item,
    index: items.indexOf(item),
    inFolder,
  });
  return [
    ...folders.flatMap(({ name, items: inside }) => {
      const key = folderKey(inside[0]);
      const open = !props.closed.has(key);
      const folder: FolderRow = { key, name, open, diagnostics: inside.flatMap((item) => item.diagnostics) };
      return [folder, ...(open ? inside.map((item) => toRow(item, true)) : [])];
    }),
    ...loose.map((item) => toRow(item, false)),
  ];
}

const TITLE_ITEMS = [
  { label: "名前の変更", onSelect: () => emit("renameTitle") },
  { label: "全体のコードを表示", onSelect: () => emit("showCode") },
  { label: "ファイルから取り込む", onSelect: () => emit("import", "both") },
  { label: "コードを貼り付け", onSelect: () => emit("paste") },
];
const addItemsOf = (kind: EntryKind) => [
  { label: `新しい${KIND_LABELS[kind]}`, onSelect: () => emit("add", kind) },
  { label: "ファイルから取り込む", onSelect: () => emit("import", kind) },
];
const ADD_ITEMS = { screen: addItemsOf("screen"), component: addItemsOf("component") };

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

const hasError = (diagnostics: Diagnostic[]) => diagnostics.some((d) => d.severity === "error");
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
          <UDropdownMenu :items="ADD_ITEMS[group.kind]">
            <UButton
              v-bind="button"
              icon="i-lucide-plus"
              :aria-label="`${group.label}を追加`"
              :title="`${group.label}を追加`"
            />
          </UDropdownMenu>
        </div>
      </UContextMenu>
      <ul>
        <template v-for="row in group.rows" :key="row.key">
          <li v-if="'name' in row" class="row">
            <button
              type="button"
              class="entry"
              :title="row.name"
              :aria-expanded="row.open"
              @click="emit('toggle', row.key)"
            >
              <span class="name">{{ row.name }}</span>
              <span
                v-if="!row.open && row.diagnostics.length > 0"
                :class="['count', hasError(row.diagnostics) ? 'error' : 'warning']"
                :aria-label="`問題 ${row.diagnostics.length}件`"
                >●{{ row.diagnostics.length }}</span
              >
              <UIcon :name="row.open ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'" class="chevron" />
            </button>
          </li>
          <UContextMenu v-else :items="menuOf(row.item, row.index, group.count)" @update:open="setMenuOpen">
            <li :class="['row', { current: row.item.id === selected }]">
              <button
                type="button"
                :class="['entry', { 'in-folder': row.inFolder }]"
                :title="row.item.name || '名前なし'"
                :aria-current="row.item.id === selected"
                @click="emit('select', row.item.id)"
              >
                <span :class="['name', { unnamed: row.item.name === '' }]">{{ row.item.name || "名前なし" }}</span>
                <span
                  v-if="row.item.diagnostics.length > 0"
                  :class="['count', hasError(row.item.diagnostics) ? 'error' : 'warning']"
                  :aria-label="`問題 ${row.item.diagnostics.length}件`"
                  >●{{ row.item.diagnostics.length }}</span
                >
              </button>
              <UDropdownMenu :items="menuOf(row.item, row.index, group.count)">
                <UButton
                  v-bind="button"
                  icon="i-lucide-ellipsis"
                  :aria-label="`${row.item.name || '名前なし'}の操作`"
                  title="操作"
                />
              </UDropdownMenu>
            </li>
          </UContextMenu>
        </template>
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

.entry.in-folder {
  padding-left: 36px;
}

.chevron {
  flex: none;
  align-self: center;
  color: var(--ui-text-muted);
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
