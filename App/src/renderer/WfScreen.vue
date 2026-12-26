<script setup lang="ts">
import type { Screen } from "../core/model";
import { dialogStyle, layoutStyle } from "./style";
import WfChildren from "./WfChildren.vue";

defineProps<{ screen: Screen }>();
</script>

<template>
  <div class="wf-screen" :style="{ width: `${screen.width}px` }">
    <!-- 中身が高さを超えたら下に伸ばすため、高さは最小値として指定する -->
    <div class="wf-screen-body" :style="[{ minHeight: `${screen.height}px` }, layoutStyle(screen)]">
      <WfChildren
        :nodes="screen.children"
        :placement="{ direction: 'column', align: screen.align }"
      />
    </div>
    <div v-for="(dialog, i) in screen.dialogs" :key="i" class="wf-overlay">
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
</template>
