<script setup lang="ts">
import { xml } from "@codemirror/lang-xml";
import { EditorState } from "@codemirror/state";
import { EditorView, basicSetup } from "codemirror";
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from "vue";

const code = defineModel<string>({ required: true });
const host = useTemplateRef<HTMLElement>("host");
let view: EditorView | undefined;

onMounted(() => {
  view = new EditorView({
    parent: host.value!,
    state: EditorState.create({
      doc: code.value,
      extensions: [
        basicSetup,
        xml(),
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
