<script setup lang="ts">
import { xmlLanguage } from "@codemirror/lang-xml";
import { EditorState } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, basicSetup } from "codemirror";
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";
import { lineWrap } from "./lineWrap";
import { placeholderColors } from "./placeholders";

/** 表示している間に内容や設定は変わらない前提で、作るときに1回だけ読む */
const props = defineProps<{ code: string; dark: boolean; wrap: boolean; label: string }>();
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
        props.wrap ? lineWrap : [],
        xmlLanguage,
        placeholderColors(),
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
  /* 折り返した行の字下げを、欄の幅に合わせて抑えるため */
  container-type: inline-size;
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
