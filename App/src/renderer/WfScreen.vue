<script setup lang="ts">
import type { Dialog, Screen } from "../core/model";
import { dialogStyle, layoutStyle } from "./style";
import WfChildren from "./WfChildren.vue";

defineProps<{
  screen: Screen;
  /** 重ねて表示する dialog。後のものほど手前 */
  dialogs: Dialog[];
  dark: boolean;
}>();

/** 高さが auto のとき、中身が空でも見えるようにする */
const MIN_AUTO_HEIGHT = 100;
</script>

<template>
  <div :class="['wf-screen', { 'wf-dark': dark }]" :style="{ width: `${screen.width}px` }">
    <!-- 中身が高さを超えたら下に伸ばすため、高さは最小値として指定する -->
    <div class="wf-screen-body" :style="[{ minHeight: `${screen.height ?? MIN_AUTO_HEIGHT}px` }, layoutStyle(screen)]">
      <WfChildren
        :nodes="screen.children"
        :placement="{ direction: 'column', align: screen.align }"
      />
    </div>
    <div v-for="(dialog, i) in dialogs" :key="i" class="wf-overlay">
      <!-- 画面が伸びていても、本来の高さの範囲で場所を決める -->
      <div
        class="wf-overlay-area"
        :style="screen.height === null ? {} : { alignSelf: 'start', minHeight: `${screen.height}px` }"
      >
        <div class="wf-dialog" :style="dialogStyle(dialog)">
          <div v-if="dialog.title" class="wf-box-title">{{ dialog.title }}</div>
          <div class="wf-box-body" :style="layoutStyle(dialog)">
            <WfChildren
              :nodes="dialog.children"
              :placement="{ direction: 'column', align: dialog.align }"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
