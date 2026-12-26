<script setup lang="ts">
import { xmlLanguage } from "@codemirror/lang-xml";
import { EditorState } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, basicSetup } from "codemirror";
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";

/** 表示している間に内容と配色は変わらない前提で、作るときに1回だけ読む */
const props = defineProps<{ code: string; dark: boolean; label: string }>();
const host = useTemplateRef<HTMLElement>("host");
let view: EditorView | undefined;

onMounted(() => {
  view = new EditorView({
    parent: host.value!,
    state: EditorState.create({
      doc: props.code,
      extensions: [
        basicSetup,
        props.dark ? oneDark : [],
        xmlLanguage,
        // 入力はできないが、カーソルを置いて選択やコピーができる
        EditorState.readOnly.of(true),
        EditorView.contentAttributes.of({ "aria-label": props.label, "aria-readonly": "true" }),
      ],
    }),
  });
});
onBeforeUnmount(() => view?.destroy());
</script>

<template>
  <div ref="host" class="code"></div>
</template>

<style scoped>
.code {
  height: 100%;
}

.code :deep(.cm-editor) {
  height: 100%;
  font-size: 14px;
}

.code :deep(.cm-scroller) {
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
}
</style>
