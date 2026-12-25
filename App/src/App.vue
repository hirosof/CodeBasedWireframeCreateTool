<script setup lang="ts">
import { watchDebounced } from "@vueuse/core";
import { ref, shallowRef } from "vue";
import { parseScreen } from "./core/parse";
import CodeEditor from "./editor/CodeEditor.vue";
import { SAMPLE_SCREEN } from "./editor/sample";
import WireframePreview from "./renderer/WireframePreview.vue";

const code = ref(SAMPLE_SCREEN);
const screen = shallowRef(parseScreen(code.value).screen);
const broken = ref(false);

// XML として壊れている間は、直前の正常なプレビューを残す
watchDebounced(
  code,
  (value) => {
    const result = parseScreen(value);
    broken.value = result.screen === null;
    if (result.screen) screen.value = result.screen;
  },
  { debounce: 200 },
);
</script>

<template>
  <main class="panes">
    <section class="pane" aria-label="コード">
      <header class="pane-header">コード</header>
      <div class="pane-body">
        <CodeEditor v-model="code" />
      </div>
    </section>
    <section class="pane" aria-label="プレビュー">
      <header class="pane-header">
        プレビュー
        <span v-if="broken" class="pane-note" role="status">
          XML に誤りがあるため、直前の表示を残しています
        </span>
      </header>
      <div class="pane-body preview">
        <WireframePreview v-if="screen" :screen="screen" class="preview-screen" />
      </div>
    </section>
  </main>
</template>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
}

body {
  font-family: "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
  color: #222;
  background: #fff;
}
</style>

<style scoped>
.panes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100%;
}

.pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.pane + .pane {
  border-left: 1px solid #ccc;
}

.pane-header {
  padding: 6px 12px;
  border-bottom: 1px solid #ccc;
  background: #f5f5f5;
  font-size: 13px;
}

.pane-note {
  margin-left: 12px;
  color: #b00020;
}

.pane-body {
  flex: 1;
  min-height: 0;
}

.preview {
  overflow: auto;
  padding: 16px;
  background: #ddd;
}

.preview-screen {
  width: max-content;
  box-shadow: 0 1px 4px rgb(0 0 0 / 30%);
}
</style>
