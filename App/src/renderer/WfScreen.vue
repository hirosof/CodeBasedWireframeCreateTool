<script setup lang="ts">
import { computed } from "vue";
import type { Dialog, Screen } from "../core/model";
import { bindPart } from "./parts";
import { dialogStyle, frameInsets, layoutStyle } from "./style";
import WfChildren from "./WfChildren.vue";
import WfFrame from "./WfFrame.vue";

const props = defineProps<{
  screen: Screen;
  /** 重ねて表示する dialog。後のものほど手前 */
  dialogs: Dialog[];
  dark: boolean;
  /** 高さが auto のとき、最低の高さを設けないか */
  fit?: boolean;
}>();

/** 高さが auto のとき、中身が空でも見えるようにする */
const MIN_AUTO_HEIGHT = 100;
const minHeight = computed(() => {
  const { height, minHeight, maxHeight } = props.screen;
  // 上限のほうが低いときに、中身が収まっているのに超えて見えるのを防ぐ
  const omitted = Math.min(MIN_AUTO_HEIGHT, maxHeight ?? MIN_AUTO_HEIGHT);
  return height ?? minHeight ?? (props.fit ? 1 : omitted);
});

const insets = computed(() => frameInsets(props.screen));
</script>

<template>
  <div
    :class="['wf-screen', { 'wf-dark': dark, 'wf-framed': screen.frame }]"
    :style="{ width: `${screen.width + insets.side * 2}px` }"
  >
    <!-- 上の枠線の分を除く -->
    <WfFrame
      v-if="screen.frame"
      :frame="screen.frame"
      :style="{ height: `${insets.top - insets.side}px` }"
    />
    <!-- 中身が高さを超えたら下に伸ばすため、高さは最小値として指定する -->
    <div class="wf-screen-body" :style="[{ minHeight: `${minHeight}px` }, layoutStyle(screen)]">
      <WfChildren
        :nodes="screen.children"
        :placement="{ direction: 'column', align: screen.align, gap: screen.gap }"
      />
    </div>
    <div v-for="(dialog, i) in dialogs" :key="i" class="wf-overlay">
      <!-- 画面が伸びていても、本来の高さの範囲で場所を決める -->
      <div
        class="wf-overlay-area"
        :style="screen.height === null ? {} : { alignSelf: 'start', minHeight: `${screen.height}px` }"
      >
        <div :ref="(element) => bindPart(element, dialog)" class="wf-dialog" :style="dialogStyle(dialog)">
          <div v-if="dialog.title" :class="['wf-box-title', `wf-box-title-${dialog.titleAlign}`]">
            <div>{{ dialog.title }}</div>
          </div>
          <div class="wf-box-body" :style="layoutStyle(dialog)">
            <WfChildren
              :nodes="dialog.children"
              :placement="{ direction: 'column', align: dialog.align, gap: dialog.gap }"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
