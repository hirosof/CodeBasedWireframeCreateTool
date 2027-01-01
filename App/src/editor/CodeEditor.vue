<script setup lang="ts">
import { acceptCompletion, closeCompletion } from "@codemirror/autocomplete";
import type { CompletionContext } from "@codemirror/autocomplete";
import {
  indentLess,
  indentMore,
  isolateHistory,
  redo,
  redoDepth,
  undo,
  undoDepth,
} from "@codemirror/commands";
import { autoCloseTags, xmlLanguage } from "@codemirror/lang-xml";
import { indentUnit } from "@codemirror/language";
import { lintGutter, setDiagnostics } from "@codemirror/lint";
import { Compartment, EditorState, Transaction } from "@codemirror/state";
import type { StateEffect } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { keymap } from "@codemirror/view";
import type { Command } from "@codemirror/view";
import { EditorView, basicSetup } from "codemirror";
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { formatXml } from "../core/format";
import { locate } from "../core/locate";
import type { Diagnostic, Span } from "../core/model";
import type { Revision } from "../document/useDocument";
import { definitionLink } from "./definitionLink";
import { completeDialogButtons } from "./dialogButtons";
import { diffLines } from "./diffLines";
import { lineWrap } from "./lineWrap";
import { completePlaceholder, completeVar, placeholderColors } from "./placeholders";
import { createCompletionSource } from "./schema";
import type { CompletionScope } from "./schema";

const code = defineModel<string>({ required: true });
const props = defineProps<{
  /** 開いているファイルの内容。別の内容に入れ替わると、カーソルと履歴を始めからにする */
  file: Revision;
  /** 編集中の画面か共通部品。変わると、カーソルと履歴を画面ごとのものに切り替える */
  entry: number | null;
  diagnostics: Diagnostic[];
  dark: boolean;
  /** 長い行を折り返すか */
  wrap: boolean;
  scope: CompletionScope;
  /** <use> から開ける共通部品の名前。プロジェクトでなければ null */
  linkable: ReadonlySet<string> | null;
}>();
const emit = defineEmits<{
  formatFailed: [error: Diagnostic];
  toggleWrap: [];
  /** <use> か <set> のタグを Ctrl+クリックした。カーソルは、押した所に移してある */
  openDefinition: [];
}>();
const host = useTemplateRef<HTMLElement>("host");
let view: EditorView | undefined;
const canUndo = ref(false);
const canRedo = ref(false);
/** カーソルの位置（先頭からの文字数） */
const cursor = ref(0);

const theme = new Compartment();
const themeExtension = () => (props.dark ? oneDark : []);
const wrapping = new Compartment();
const wrapExtension = () => (props.wrap ? lineWrap : []);

/** 画面の切り替えや共通部品の追加で候補が変わるため、補完を開くたびに最新のものを使う */
const completionSource = computed(() => createCompletionSource(props.scope));
const completeXml = (context: CompletionContext) => completionSource.value(context);

const INDENT = " ".repeat(4);

/** 複数行の選択は行ごと下げ、それ以外はカーソル位置に空白を入れる */
const indentWithSpaces: Command = (target) => {
  const { state } = target;
  if (state.readOnly) return false;
  const multiline = state.selection.ranges.some(
    (range) => state.doc.lineAt(range.from).number !== state.doc.lineAt(range.to).number,
  );
  if (multiline) return indentMore(target);
  target.dispatch(state.replaceSelection(INDENT), { scrollIntoView: true, userEvent: "input" });
  return true;
};

const toggleWrap: Command = () => {
  emit("toggleWrap");
  return true;
};

/** 全体の字下げや改行を整える。元に戻すときは1回で戻る */
const formatDocument: Command = (target) => {
  const { state } = target;
  if (state.readOnly) return false;
  const source = state.doc.toString();
  const result = formatXml(source);
  if ("error" in result) {
    emit("formatFailed", result.error);
    return true;
  }
  if (result.edits.length === 0) return true;
  const changes = state.changes(result.edits);
  // 文字の直前にあるカーソルは、字下げが増えても、その文字の直前に残す
  const map = (position: number) =>
    changes.mapPos(position, /\S/.test(source.charAt(position)) ? 1 : -1);
  const { anchor, head } = state.selection.main;
  target.dispatch({
    changes,
    selection: { anchor: map(anchor), head: map(head) },
    annotations: isolateHistory.of("full"),
    scrollIntoView: true,
    userEvent: "format",
  });
  return true;
};

const createState = (doc: string) =>
  EditorState.create({
    doc,
    extensions: [
      basicSetup,
      theme.of(themeExtension()),
      wrapping.of(wrapExtension()),
      xmlLanguage,
      autoCloseTags,
      xmlLanguage.data.of({ autocomplete: completeXml }),
      xmlLanguage.data.of({ autocomplete: completeDialogButtons }),
      xmlLanguage.data.of({ autocomplete: completePlaceholder }),
      xmlLanguage.data.of({ autocomplete: (context: CompletionContext) => completeVar(context, props.scope.vars ?? null) }),
      placeholderColors(() => props.scope.vars ?? null),
      lintGutter(),
      indentUnit.of(INDENT),
      // Esc の直後の Tab は CodeMirror が処理せず、コード欄の外へ移動できる
      keymap.of([
        { key: "Tab", run: acceptCompletion },
        { key: "Tab", run: indentWithSpaces, shift: indentLess },
        { key: "Shift-Alt-f", run: formatDocument, preventDefault: true },
        { key: "Alt-z", run: toggleWrap, preventDefault: true },
      ]),
      definitionLink({
        enabled: () => props.linkable !== null,
        canOpen: (name) => props.linkable?.has(name) ?? false,
        vars: () => props.scope.vars ?? null,
        open: () => emit("openDefinition"),
      }),
      EditorView.contentAttributes.of({ "aria-label": "XML コード" }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) code.value = update.state.doc.toString();
        showHistory(update.state);
        cursor.value = update.state.selection.main.head;
      }),
    ],
  });

function showHistory(state: EditorState) {
  canUndo.value = undoDepth(state) > 0;
  canRedo.value = redoDepth(state) > 0;
}

onMounted(() => {
  view = new EditorView({ parent: host.value!, state: createState(code.value) });
  showDiagnostics();
});

onBeforeUnmount(() => view?.destroy());

function showDiagnostics() {
  if (!view) return;
  const { state } = view;
  const clamp = (position: number) => Math.min(position, state.doc.length);
  const marks = props.diagnostics.map((d) => ({ ...d, from: clamp(d.from), to: clamp(d.to) }));
  view.dispatch(setDiagnostics(state, marks));
}
watch(() => props.diagnostics, showDiagnostics, { flush: "post" });

/** 指定した範囲を選択し、見える位置まで移動する */
function reveal({ from, to }: Span) {
  if (!view) return;
  const length = view.state.doc.length;
  view.dispatch({
    selection: { anchor: Math.min(from, length), head: Math.min(to, length) },
    effects: EditorView.scrollIntoView(Math.min(from, length), { y: "center" }),
  });
  view.focus();
}

/** カーソルを移し、見えていなければスクロールする */
function moveTo(position: number, focus: boolean) {
  if (!view) return;
  const anchor = Math.min(position, view.state.doc.length);
  view.dispatch({
    selection: { anchor },
    effects: EditorView.scrollIntoView(anchor, { y: "nearest", yMargin: 40 }),
  });
  if (focus) view.focus();
}

/** カーソルを囲む要素と属性。要素の外なら null */
const locateCursor = () => view && locate(view.state.doc.toString(), view.state.selection.main.head);
const hasFocus = () => view?.hasFocus ?? false;
const focus = () => view?.focus();

/** ボタンから実行し、続けて入力できるようにカーソルをコード欄に戻す */
function runFromButton(command: Command) {
  if (!view) return;
  command(view);
  view.focus();
}
defineExpose({
  reveal,
  moveTo,
  locateCursor,
  hasFocus,
  focus,
  canUndo,
  canRedo,
  cursor,
  undo: () => runFromButton(undo),
  redo: () => runFromButton(redo),
  format: () => runFromButton(formatDocument),
});

watch(
  () => props.dark,
  () => view?.dispatch({ effects: theme.reconfigure(themeExtension()) }),
);

watch(
  () => props.wrap,
  () => {
    if (!view) return;
    // 行の高さが変わっても、一番上に見えている行を保つ
    const scroll = view.scrollSnapshot();
    view.dispatch({ effects: [wrapping.reconfigure(wrapExtension()), scroll] });
  },
);

/** ほかのファイルと画面の、カーソルや履歴とスクロール位置 */
const others = new WeakMap<Revision, Map<number | null, { state: EditorState; scroll: StateEffect<unknown> }>>();

watch([() => props.file, () => props.entry, code], ([file, entry, value], [oldFile, oldEntry]) => {
  if (!view) return;
  if (file !== oldFile || entry !== oldEntry) {
    closeCompletion(view);
    const left = others.get(oldFile) ?? new Map();
    others.set(oldFile, left.set(oldEntry, { state: view.state, scroll: view.scrollSnapshot() }));
    const saved = others.get(file)?.get(entry);
    view.setState(saved?.state ?? createState(value));
    if (saved) {
      view.dispatch({
        effects: [
          theme.reconfigure(themeExtension()),
          wrapping.reconfigure(wrapExtension()),
          saved.scroll,
        ],
      });
    }
    showHistory(view.state);
    cursor.value = view.state.selection.main.head;
    showDiagnostics();
  }
  // 一覧で名前を変えたときなど、外からの変更を反映する。Ctrl+Z では戻さない
  const text = view.state.doc.toString();
  if (value !== text) {
    view.dispatch({
      changes: diffLines(text, value),
      annotations: Transaction.addToHistory.of(false),
    });
  }
});
</script>

<template>
  <div ref="host" class="code-editor"></div>
</template>

<style scoped>
.code-editor {
  /* 折り返した行の字下げを、欄の幅に合わせて抑えるため */
  container-type: inline-size;
  height: 100%;
}

.code-editor :deep(.cm-editor) {
  height: 100%;
  font-size: 14px;
}

/* iPhone と iPad は、16px より小さい入力欄を押すと画面を拡大する */
@media (width < 768px), (pointer: coarse) {
  .code-editor :deep(.cm-editor) {
    font-size: 16px;
  }
}

.code-editor :deep(.cm-scroller) {
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
}

/* 候補を指で選べるようにする */
@media (pointer: coarse) {
  .code-editor :deep(.cm-tooltip-autocomplete li) {
    padding-block: 9px;
  }
}

.code-editor :deep(.cm-completionDetail) {
  font-family: "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
  font-style: normal;
  opacity: 0.75;
}
</style>
