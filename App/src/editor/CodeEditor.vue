<script setup lang="ts">
import { acceptCompletion } from "@codemirror/autocomplete";
import {
  indentLess,
  indentMore,
  isolateHistory,
  redo,
  redoDepth,
  undo,
  undoDepth,
} from "@codemirror/commands";
import { xml, xmlLanguage } from "@codemirror/lang-xml";
import { indentUnit } from "@codemirror/language";
import { lintGutter, setDiagnostics } from "@codemirror/lint";
import { Compartment, EditorState } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { keymap } from "@codemirror/view";
import type { Command } from "@codemirror/view";
import { EditorView, basicSetup } from "codemirror";
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { formatXml } from "../core/format";
import { locate } from "../core/locate";
import type { Diagnostic, Span } from "../core/model";
import { completeDialogButtons } from "./dialogButtons";
import { completionElements } from "./schema";

const code = defineModel<string>({ required: true });
const props = defineProps<{ diagnostics: Diagnostic[]; dark: boolean }>();
const emit = defineEmits<{ formatFailed: [error: Diagnostic] }>();
const host = useTemplateRef<HTMLElement>("host");
let view: EditorView | undefined;
const canUndo = ref(false);
const canRedo = ref(false);

const theme = new Compartment();
const themeExtension = () => (props.dark ? oneDark : []);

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

onMounted(() => {
  view = new EditorView({
    parent: host.value!,
    state: EditorState.create({
      doc: code.value,
      extensions: [
        basicSetup,
        theme.of(themeExtension()),
        xml({ elements: completionElements }),
        xmlLanguage.data.of({ autocomplete: completeDialogButtons }),
        lintGutter(),
        indentUnit.of(INDENT),
        // Esc の直後の Tab は CodeMirror が処理せず、コード欄の外へ移動できる
        keymap.of([
          { key: "Tab", run: acceptCompletion },
          { key: "Tab", run: indentWithSpaces, shift: indentLess },
          { key: "Shift-Alt-f", run: formatDocument, preventDefault: true },
        ]),
        EditorView.contentAttributes.of({ "aria-label": "XML コード" }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) code.value = update.state.doc.toString();
          canUndo.value = undoDepth(update.state) > 0;
          canRedo.value = redoDepth(update.state) > 0;
        }),
      ],
    }),
  });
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

/** カーソルを囲む要素と属性。要素の外なら null */
const locateCursor = () => view && locate(view.state.doc.toString(), view.state.selection.main.head);
const hasFocus = () => view?.hasFocus ?? false;

/** ボタンから実行し、続けて入力できるようにカーソルをコード欄に戻す */
function runFromButton(command: Command) {
  if (!view) return;
  command(view);
  view.focus();
}
defineExpose({
  reveal,
  locateCursor,
  hasFocus,
  canUndo,
  canRedo,
  undo: () => runFromButton(undo),
  redo: () => runFromButton(redo),
  format: () => runFromButton(formatDocument),
});

watch(
  () => props.dark,
  () => view?.dispatch({ effects: theme.reconfigure(themeExtension()) }),
);

// 外から内容が差し替えられたときだけ、エディタに反映する
watch(code, (value) => {
  if (view && value !== view.state.doc.toString()) {
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
  }
});
</script>

<template>
  <div ref="host" class="code-editor"></div>
</template>

<style scoped>
.code-editor {
  height: 100%;
}

.code-editor :deep(.cm-editor) {
  height: 100%;
  font-size: 14px;
}

.code-editor :deep(.cm-scroller) {
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
}

.code-editor :deep(.cm-completionDetail) {
  font-family: "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
  font-style: normal;
  opacity: 0.75;
}
</style>
