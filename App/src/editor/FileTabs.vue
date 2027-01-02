<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import { nextTick, onMounted, useTemplateRef, watch } from "vue";
import type { FileTab } from "../document/useDocument";

const props = defineProps<{ tabs: readonly FileTab[] }>();
const emit = defineEmits<{ select: [id: number]; close: [id: number] }>();

const row = useTemplateRef("row");

/** 入りきらないときも、表示中のタブは見えるようにする */
async function showCurrent() {
  await nextTick();
  row.value?.querySelector("[data-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
}
onMounted(showCurrent);
// 名前や未保存の印が変わって幅が増えたときも、端が隠れないようにする
watch(
  () => {
    const tab = props.tabs.find(({ current }) => current);
    return [tab?.id, tab?.name, tab?.dirty, tab?.closable];
  },
  showCurrent,
);

/** 縦にしか回せないマウスでも、横にスクロールできるようにする */
function scrollSideways(event: WheelEvent) {
  if (event.deltaX === 0 && !event.ctrlKey) row.value?.scrollBy({ left: event.deltaY });
}
</script>

<template>
  <nav ref="row" class="file-tabs" aria-label="開いているファイル" @wheel.passive="scrollSideways">
    <!-- 中ボタンを押したときの、ブラウザの自動スクロールは止める -->
    <div
      v-for="{ id, name, path, dirty, current, closable } in tabs"
      :key="id"
      class="file-tab"
      :data-current="current || undefined"
      @mousedown.middle.prevent
      @auxclick.middle.prevent="emit('close', id)"
    >
      <button
        type="button"
        class="file-name"
        :aria-current="current || undefined"
        :title="path ?? name"
        @click="emit('select', id)"
      >
        <span v-if="dirty" role="img" aria-label="未保存の変更あり">● </span>{{ name }}
      </button>
      <UButton
        v-if="closable"
        size="xs"
        color="neutral"
        variant="ghost"
        icon="i-lucide-x"
        :aria-label="`「${name}」を閉じる`"
        title="閉じる"
        @click="emit('close', id)"
      />
    </div>
  </nav>
</template>

<style scoped>
.file-tabs {
  display: flex;
  flex: none;
  overflow-x: auto;
  border-bottom: 1px solid var(--ui-border);
  background: var(--ui-bg-muted);
  font-size: var(--small-text);
  scrollbar-width: thin;
}

.file-tab {
  display: flex;
  flex: none;
  align-items: center;
  max-width: 260px;
  height: var(--pane-header-height);
  padding-right: 4px;
  border-right: 1px solid var(--ui-border);
}

.file-name:only-child {
  padding-right: 8px;
}

.file-tab[data-current] {
  background: var(--ui-bg);
  box-shadow: inset 0 2px var(--ui-primary);
  font-weight: bold;
}

.file-name {
  overflow: hidden;
  height: 100%;
  padding: 0 4px 0 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

/* スクロールする行の中では、外側に描く枠が切れる */
.file-name:focus-visible {
  outline-offset: -2px;
}
</style>
