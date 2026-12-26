<script setup lang="ts">
import { useToast } from "@nuxt/ui/composables/useToast";
import { useElementSize, useEventListener, useLocalStorage, watchDebounced } from "@vueuse/core";
import { computed, nextTick, onMounted, ref, shallowRef, useTemplateRef, watch } from "vue";
import type { Diagnostic } from "../core/model";
import { parseScreen } from "../core/parse";
import { useDocument } from "../document/useDocument";
import type { DocumentState } from "../document/useDocument";
import { guardClose, setWindowTheme } from "../platform";
import { saveDraft, saveSnapshot } from "../platform/draftStore";
import type { FilePlatform } from "../platform/types";
import WireframePreview from "../renderer/WireframePreview.vue";
import AppToolbar from "./AppToolbar.vue";
import CodeEditor from "./CodeEditor.vue";
import CodeTools from "./CodeTools.vue";
import DialogSelect from "./DialogSelect.vue";
import ConfirmDialog from "./ConfirmDialog.vue";
import PaneSplitter from "./PaneSplitter.vue";
import ProblemList from "./ProblemList.vue";
import ReferencePane from "./reference/ReferencePane.vue";
import { describeScreenSize } from "./screenSize";
import SettingsDialog from "./SettingsDialog.vue";
import { EVEN, clampRatio } from "./splitRatio";
import { ask, confirmRequest } from "./useConfirm";
import { useDialogView } from "./useDialogView";
import { useReference } from "./useReference";
import { colorMode, settings, wireframeDark } from "./useSettings";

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

const { views: dialogViews, selected: selectedDialog, layers: dialogLayers } = useDialogView(screen, revision);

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

const reference = useReference();
const { visible: referenceVisible, page: referencePage, query: referenceQuery } = reference;

// 非表示の間はスクロール位置が失われるため、控えておいて戻す
const previewBody = useTemplateRef("previewBody");
let previewScroll = { left: 0, top: 0 };
watch(referenceVisible, async (visible) => {
  if (!previewBody.value) return;
  if (visible) {
    previewScroll = { left: previewBody.value.scrollLeft, top: previewBody.value.scrollTop };
    return;
  }
  await nextTick();
  previewBody.value.scrollTo(previewScroll);
});

const { height: actualHeight } = useElementSize(useTemplateRef("previewScreen"));
// 非表示の間は測れず 0 になる
const screenSize = computed(() =>
  screen.value && actualHeight.value > 0
    ? describeScreenSize(screen.value, actualHeight.value)
    : null,
);

// 左右の幅の割合。ウィンドウが狭い間だけ最小の幅に合わせ、保存した割合は変えない
const savedRatio = useLocalStorage("wireframe-split", EVEN);
const { width: panesWidth } = useElementSize(useTemplateRef("panes"));
// 境界の線の1を除く
const splitWidth = computed(() => Math.max(panesWidth.value - 1, 0));
const splitRatio = computed({
  get: () => clampRatio(savedRatio.value, splitWidth.value),
  set: (ratio) => (savedRatio.value = ratio),
});

function notifyFormatFailed({ from, message }: Diagnostic) {
  const line = code.value.slice(0, from).split("\n").length;
  toast.add({
    title: "XML に誤りがあるため、整形できません",
    description: `${line}行目：${message}`,
    color: "error",
    duration: 8000,
  });
}

function handleHelpKey() {
  if (settingsOpen.value || confirmRequest.value) return;
  if (editor.value?.hasFocus()) reference.openAt(editor.value.locateCursor() ?? null);
  else reference.toggle();
}

useEventListener(window, "keydown", (event) => {
  if (event.key === "F1" && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
    // ブラウザのヘルプを開かせない
    event.preventDefault();
    if (!event.repeat && !event.isComposing) handleHelpKey();
    return;
  }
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
    <main
      ref="panes"
      class="panes"
      :style="{ gridTemplateColumns: `${splitRatio}fr 1px ${1 - splitRatio}fr` }"
    >
      <section class="pane" aria-label="コード">
        <header class="pane-header code-header">
          <span>コード</span>
          <CodeTools
            :can-undo="editor?.canUndo ?? false"
            :can-redo="editor?.canRedo ?? false"
            @undo="editor?.undo()"
            @redo="editor?.redo()"
            @format="editor?.format()"
          />
        </header>
        <div class="pane-body">
          <CodeEditor
            :key="revision"
            ref="editor"
            v-model="code"
            :diagnostics="result.diagnostics"
            :dark="colorMode === 'dark'"
            @format-failed="notifyFormatFailed"
          />
        </div>
      </section>
      <PaneSplitter v-model="splitRatio" :width="splitWidth" />
      <section class="pane" :aria-label="referenceVisible ? 'リファレンス' : 'プレビュー'">
        <header class="pane-header pane-tabs">
          <button
            type="button"
            class="pane-tab"
            :aria-pressed="!referenceVisible"
            @click="referenceVisible = false"
          >
            プレビュー
          </button>
          <button
            type="button"
            class="pane-tab"
            title="F1"
            :aria-pressed="referenceVisible"
            @click="referenceVisible = true"
          >
            リファレンス
          </button>
          <span v-if="broken && !referenceVisible" class="pane-note" role="status">
            {{
              screen
                ? "XML に誤りがあるため、直前の表示を残しています"
                : "XML に誤りがあるため、表示できません"
            }}
          </span>
          <div v-if="!referenceVisible" class="pane-tools">
            <DialogSelect
              v-if="dialogViews.length > 0"
              v-model="selectedDialog"
              :views="dialogViews"
            />
            <span
              v-if="screenSize"
              :class="['screen-size', { extended: screenSize.extended }]"
              :title="screenSize.text + screenSize.detail"
              >{{ screenSize.text }}<span class="pane-detail">{{ screenSize.detail }}</span></span
            >
          </div>
        </header>
        <div v-show="!referenceVisible" ref="previewBody" class="pane-body preview">
          <div v-if="screen" ref="previewScreen" class="preview-screen">
            <WireframePreview
              :screen="screen"
              :dialogs="dialogLayers"
              :dark="wireframeDark"
              guides
            />
            <div
              v-if="screenSize?.extended"
              class="fold"
              :style="{ top: `${screen.height}px` }"
              aria-hidden="true"
            >
              <span class="fold-label">{{ screen.height }}</span>
            </div>
          </div>
        </div>
        <ReferencePane
          v-show="referenceVisible"
          v-model:query="referenceQuery"
          class="pane-body"
          :page="referencePage"
          :visible="referenceVisible"
          @open="reference.open($event)"
        />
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
  /* 境界の線の重なり順を、ダイアログなど外側の要素に影響させない */
  isolation: isolate;
  flex: 1;
  min-height: 0;
}

.pane {
  display: flex;
  flex-direction: column;
  container: pane / inline-size;
  min-width: 0;
  min-height: 0;
}

.pane-header {
  padding: 6px 12px;
  border-bottom: 1px solid var(--ui-border);
  background: var(--ui-bg-muted);
  font-size: 13px;
}

/* 右側の見出しと高さを揃える */
.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 33.5px;
  padding-block: 0;
}

.pane-tabs {
  display: flex;
  align-items: center;
  padding-block: 0;
  white-space: nowrap;
}

.pane-tab {
  margin-bottom: -1px;
  padding: 6px 8px;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}

.pane-tab:first-child {
  margin-left: -8px;
}

.pane-tab[aria-pressed="true"] {
  border-bottom-color: var(--ui-primary);
  font-weight: bold;
}

/* 同じ誤りは下部にも出るため、狭いときは先に縮める */
.pane-note {
  flex: 0 100 auto;
  overflow: hidden;
  margin-left: 12px;
  color: var(--ui-error);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pane-tools {
  display: flex;
  gap: 16px;
  align-items: center;
  min-width: 0;
  margin-left: auto;
  padding-left: 12px;
}

/* 見出しが狭いときは、補足の文字を省く */
@container pane (width < 580px) {
  .pane-tools :deep(.pane-detail) {
    display: none;
  }

  .pane-tools {
    gap: 8px;
  }
}

.screen-size {
  flex: none;
}

.screen-size.extended {
  color: var(--ui-warning);
  font-weight: bold;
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
  position: relative;
  width: max-content;
  box-shadow: 0 1px 4px rgb(0 0 0 / 30%);
}

/* 本来の高さの目印。白い背景でも暗い背景でも見える色にする */
.fold {
  position: absolute;
  right: 0;
  left: 0;
  border-top: 2px dashed #d97706;
  pointer-events: none;
}

/* 中身に重ならないよう、画面の右外側に出す */
.fold-label {
  position: absolute;
  top: -1px;
  left: 100%;
  padding-left: 6px;
  color: #92400e;
  font-size: 12px;
  line-height: 1;
  transform: translateY(-50%);
}

.dark .fold-label {
  color: var(--ui-warning);
}
</style>
