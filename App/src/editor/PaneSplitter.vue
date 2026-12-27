<script setup lang="ts">
import { computed } from "vue";
import { EVEN, clampRatio } from "./splitRatio";

/** 左側の割合 */
const ratio = defineModel<number>({ required: true });
/** 左右を合わせた幅（px） */
const props = defineProps<{ width: number }>();

const KEY_STEP = 0.02;
const percent = (value: number) => Math.round(value * 100);
const min = computed(() => percent(clampRatio(0, props.width)));

function move(next: number) {
  ratio.value = clampRatio(next, props.width);
}

let drag: { x: number; ratio: number } | null = null;

function start(event: PointerEvent) {
  if (event.button !== 0) return;
  // 文字が選択されたり、コード欄からカーソルが外れたりするのを防ぐ
  event.preventDefault();
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  drag = { x: event.clientX, ratio: ratio.value };
}

function follow(event: PointerEvent) {
  if (drag) move(drag.ratio + (event.clientX - drag.x) / props.width);
}
</script>

<template>
  <!-- touchmove を止めないと、Chrome では指を離した後も惰性の動きが続き、次のタップが効かない -->
  <div
    class="splitter"
    role="separator"
    tabindex="0"
    aria-orientation="vertical"
    aria-label="コード欄とプレビューの境界"
    :aria-valuenow="percent(ratio)"
    :aria-valuemin="min"
    :aria-valuemax="100 - min"
    @pointerdown="start"
    @pointermove="follow"
    @lostpointercapture="drag = null"
    @touchmove.prevent
    @mousedown.prevent
    @dblclick="move(EVEN)"
    @keydown.left.exact.prevent="move(ratio - KEY_STEP)"
    @keydown.right.exact.prevent="move(ratio + KEY_STEP)"
  ></div>
</template>

<style scoped>
.splitter {
  position: relative;
  z-index: 1;
  background: var(--ui-border-accented);
  cursor: col-resize;
  touch-action: none;
}

/* つかめる範囲。コード欄のスクロールバーに重ならないよう、右側に広げる */
.splitter::before {
  position: absolute;
  inset: 0 -6px 0 -1px;
  content: "";
}

@media (pointer: coarse) {
  .splitter::before {
    inset: 0 -16px;
  }
}

.splitter:focus-visible {
  outline: 2px solid var(--ui-primary);
}
</style>
