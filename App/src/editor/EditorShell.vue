<script setup lang="ts">
import { useToast } from "@nuxt/ui/composables/useToast";
import { useEventListener, watchDebounced } from "@vueuse/core";
import { computed, onMounted, ref, shallowRef, useTemplateRef, watch } from "vue";
import { parseScreen } from "../core/parse";
import { useDocument } from "../document/useDocument";
import type { DocumentState } from "../document/useDocument";
import { guardClose, setWindowTheme } from "../platform";
import { saveDraft, saveSnapshot } from "../platform/draftStore";
import type { FilePlatform } from "../platform/types";
import WireframePreview from "../renderer/WireframePreview.vue";
import AppToolbar from "./AppToolbar.vue";
import CodeEditor from "./CodeEditor.vue";
import ConfirmDialog from "./ConfirmDialog.vue";
import ProblemList from "./ProblemList.vue";
import SettingsDialog from "./SettingsDialog.vue";
import { ask } from "./useConfirm";
import { colorMode, settings } from "./useSettings";

const props = defineProps<{
  platform: FilePlatform;
  autosaves: boolean;
  initial: DocumentState;
  recoverable: DocumentState | null;
}>();

const toast = useToast();
const settingsOpen = ref(false);
const editor = useTemplateRef("editor");

const result = shallowRef(parseScreen(props.initial.code));
const screen = shallowRef(result.value.screen);
const broken = computed(() => result.value.screen === null);

const doc = useDocument({
  platform: props.platform,
  initial: props.initial,
  screenName: () => screen.value?.name ?? "",
  dialogs: {
    confirmUnsaved: async (name) =>
      (await ask("未保存の変更があります", `「${name}」の変更を保存しますか？`, [
        { label: "キャンセル", value: "cancel" },
        { label: "保存しない", value: "discard" },
        { label: "保存する", value: "save", primary: true },
      ])) ?? "cancel",
    confirmOverwrite: async (name) =>
      (await ask(
        "ファイルがほかで変更されています",
        `「${name}」は、開いた後にほかのソフトなどで変更されました。上書きすると、その変更は失われます。`,
        [
          { label: "キャンセル", value: "cancel" },
          { label: "上書きする", value: "overwrite" },
          { label: "別名で保存", value: "saveAs", primary: true },
        ],
      )) ?? "cancel",
    notify: (kind, message) => {
      toast.add({ title: message, color: kind, duration: kind === "error" ? 8000 : 2500 });
    },
  },
});
const { code, dirty, displayName, revision } = doc;

function parse(clear: boolean) {
  result.value = parseScreen(code.value);
  // XML として壊れている間は、直前の正常なプレビューを残す
  if (result.value.screen || clear) screen.value = result.value.screen;
}
watchDebounced(code, () => parse(false), { debounce: 200 });
// 別のファイルに切り替えたら、前のファイルのプレビューは残さない
watch(revision, () => parse(true), { flush: "sync" });

// 自動保存。前回の内容を復元するか決まるまでは、上書きしない
let deciding = props.recoverable !== null;
let failed = false;
async function autosave() {
  if (!props.autosaves || deciding) return;
  try {
    await saveDraft(doc.getState());
    failed = false;
  } catch {
    if (!failed) toast.add({ title: "自動保存できませんでした", color: "error" });
    failed = true;
  }
}
watchDebounced(code, autosave, { debounce: 1000 });
// ファイルを開いた・保存したときは、参照を失わないようすぐに記録する
watch(doc.file, autosave);
useEventListener(window, "pagehide", () => {
  if (props.autosaves && !deciding) saveSnapshot(doc.getState());
});

onMounted(async () => {
  if (!props.recoverable) return;
  const answer = await ask(
    "未保存の内容が残っています",
    `「${props.recoverable.name ?? "新規ファイル"}」の、前回保存していない内容を復元しますか？`,
    [
      { label: "破棄する", value: "discard" },
      { label: "復元する", value: "restore", primary: true },
    ],
  );
  // 選ばずに閉じたときは、失われないほうを選ぶ
  if (answer !== "discard") doc.load(props.recoverable);
  deciding = false;
  await autosave();
});

void guardClose({
  needsConfirm: () => dirty.value && (settings.value.confirmClose || !props.autosaves),
  confirm: async () => {
    const leave = await doc.canLeave();
    // 「保存しない」を選んだ変更は、次回に復元しない
    if (leave && dirty.value) doc.revert();
    return leave === true;
  },
  beforeClose: autosave,
});

useEventListener(window, "keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === "s") void (event.shiftKey ? doc.saveAs() : doc.save());
  else if (key === "o" && !event.shiftKey) void doc.open();
  else return;
  event.preventDefault();
});

watch(
  () => settings.value.theme,
  (theme) => void setWindowTheme(theme === "auto" ? null : theme),
  { immediate: true },
);
</script>

<template>
  <div class="flex h-full flex-col">
    <AppToolbar
      :file-name="displayName"
      :dirty="dirty"
      :can-overwrite="platform.canOverwrite"
      :autosaves="autosaves"
      @new="doc.createNew()"
      @open="doc.open()"
      @save="doc.save()"
      @save-as="doc.saveAs()"
      @settings="settingsOpen = true"
    />
    <main class="panes">
      <section class="pane" aria-label="コード">
        <header class="pane-header">コード</header>
        <div class="pane-body">
          <CodeEditor
            :key="revision"
            ref="editor"
            v-model="code"
            :diagnostics="result.diagnostics"
            :dark="colorMode === 'dark'"
          />
        </div>
      </section>
      <section class="pane" aria-label="プレビュー">
        <header class="pane-header">
          プレビュー
          <span v-if="broken" class="pane-note" role="status">
            {{
              screen
                ? "XML に誤りがあるため、直前の表示を残しています"
                : "XML に誤りがあるため、表示できません"
            }}
          </span>
        </header>
        <div class="pane-body preview">
          <WireframePreview v-if="screen" :screen="screen" class="preview-screen" />
        </div>
      </section>
    </main>
    <ProblemList :code="code" :diagnostics="result.diagnostics" @select="editor?.reveal($event)" />
    <SettingsDialog v-model:open="settingsOpen" />
    <ConfirmDialog />
  </div>
</template>

<style scoped>
.panes {
  display: grid;
  flex: 1;
  grid-template-columns: 1fr 1fr;
  min-height: 0;
}

.pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.pane + .pane {
  border-left: 1px solid var(--ui-border-accented);
}

.pane-header {
  padding: 6px 12px;
  border-bottom: 1px solid var(--ui-border);
  background: var(--ui-bg-muted);
  font-size: 13px;
}

.pane-note {
  margin-left: 12px;
  color: var(--ui-error);
}

.pane-body {
  flex: 1;
  min-height: 0;
}

.preview {
  overflow: auto;
  padding: 16px;
  background: var(--ui-bg-accented);
}

.preview-screen {
  width: max-content;
  box-shadow: 0 1px 4px rgb(0 0 0 / 30%);
}
</style>
