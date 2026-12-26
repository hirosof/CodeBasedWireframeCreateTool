<script setup lang="ts">
import { indentLess, indentMore } from "@codemirror/commands";
import { xml } from "@codemirror/lang-xml";
import { indentUnit } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import type { Command } from "@codemirror/view";
import { EditorView, basicSetup } from "codemirror";
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from "vue";

const code = defineModel<string>({ required: true });
const host = useTemplateRef<HTMLElement>("host");
let view: EditorView | undefined;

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

onMounted(() => {
  view = new EditorView({
    parent: host.value!,
    state: EditorState.create({
      doc: code.value,
      extensions: [
        basicSetup,
        xml(),
        indentUnit.of(INDENT),
        // Esc の直後の Tab は CodeMirror が処理せず、コード欄の外へ移動できる
        keymap.of([{ key: "Tab", run: indentWithSpaces, shift: indentLess }]),
        EditorView.contentAttributes.of({ "aria-label": "XML コード" }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) code.value = update.state.doc.toString();
        }),
      ],
    }),
  });
});

onBeforeUnmount(() => view?.destroy());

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
</style>
