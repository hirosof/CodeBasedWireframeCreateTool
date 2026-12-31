<script setup lang="ts">
import { computed, onMounted, onUpdated, ref, useTemplateRef } from "vue";
import type { CSSProperties } from "vue";
import type { Inspection } from "./usePartInspector";

const props = defineProps<{ inspection: Inspection }>();
const emit = defineEmits<{ jump: [] }>();

const label = useTemplateRef<HTMLElement>("label");
const size = ref({ width: 0, height: 0 });
function measure() {
  const { offsetWidth: width, offsetHeight: height } = label.value!;
  if (width !== size.value.width || height !== size.value.height) size.value = { width, height };
}
onMounted(measure);
onUpdated(measure);

/** 部品の左上のすぐ外に置く。入らなければ内側に、低い部品なら中身を隠さないよう下に置く */
const place = computed((): CSSProperties => {
  const { frames, visible } = props.inspection;
  const [frame] = frames;
  const { width, height } = size.value;
  const above = frame.top - height - GAP;
  let top = above;
  // 部品が見えていなければ、数値だけを画面の端に残さない
  if (above < visible.top && frame.bottom > visible.top) {
    top = frame.bottom - frame.top < height * 2 ? frame.bottom + GAP : Math.max(frame.top, visible.top) + GAP;
  }
  const left = Math.max(Math.min(frame.left, visible.right - width - GAP), visible.left + GAP);
  return { left: `${left}px`, top: `${top}px`, maxWidth: `${visible.right - visible.left - GAP * 2}px` };
});
</script>

<script lang="ts">
const GAP = 3;
</script>

<template>
  <div class="inspection">
    <div
      v-for="({ left, top, right, bottom }, i) in inspection.frames"
      :key="i"
      class="frame"
      :style="{ left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` }"
    ></div>
    <div ref="label" class="tag" :style="place">
      <span class="label">{{ inspection.text }}</span>
      <!-- 下の部品を押したことにしない -->
      <button v-if="inspection.hasButton" type="button" class="jump" @click.stop="emit('jump')">コードへ</button>
    </div>
  </div>
</template>

<style scoped>
.inspection {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
}

/* 伸びたときの破線（オレンジと赤）と見分けられ、明るい背景でも暗い背景でも見える色にする */
.frame {
  position: absolute;
  outline: 2px solid #3b82f6;
  background: rgb(59 130 246 / 12%);
}

.tag {
  position: absolute;
  display: flex;
  gap: 3px;
  align-items: flex-end;
  width: max-content;
}

.jump {
  flex: none;
  height: 40px;
  padding: 0 12px;
  border: 1px solid #fff;
  border-radius: 6px;
  background: #1d4ed8;
  color: #fff;
  font-size: 15px;
  cursor: pointer;
  pointer-events: auto;
}

.label {
  padding: 1px 6px;
  border-radius: 3px;
  background: #1d4ed8;
  color: #fff;
  font-size: 12px;
  line-height: 18px;
}

@media (pointer: coarse) {
  .label {
    font-size: 14px;
    line-height: 22px;
  }
}
</style>
