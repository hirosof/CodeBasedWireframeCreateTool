<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UPopover from "@nuxt/ui/components/Popover.vue";
import { computed } from "vue";
import { addScale, explainExceeded } from "./screenSize";
import type { ScreenSize } from "./screenSize";

const props = defineProps<{
  size: ScreenSize;
  /** 縮めて表示している割合。等倍なら1 */
  scale: number;
  /** 補足を省くか。高さを超えた理由は、押すと出す */
  compact: boolean;
  /** 押せることを示す印を付けるか */
  marked: boolean;
}>();
/** 理由を出しているか */
const open = defineModel<boolean>("open", { required: true });

/** 補足を省いても、割合は残す */
const shown = computed(() => props.size.text + addScale(props.compact ? "" : props.size.detail, props.scale));

const color = computed(() => {
  if (!props.size.exceeded) return "";
  return props.size.exceeded.isLimit ? "over-limit" : "extended";
});
</script>

<template>
  <UPopover v-if="compact && size.exceeded" v-model:open="open" :content="{ align: 'end', sideOffset: 4 }">
    <UButton
      :class="['screen-size', color, { unmarked: !marked }]"
      size="xs"
      color="neutral"
      variant="ghost"
      :trailing-icon="marked ? 'i-lucide-info' : undefined"
      :label="shown"
      :aria-label="`${size.text}、高さを超えた理由`"
      title="高さを超えた理由"
    />
    <template #content>
      <div class="note">
        <p v-for="line in explainExceeded(size.exceeded)" :key="line">
          <!-- 折り返すときは、読点で分ける -->
          <span v-for="phrase in line.match(/[^、]+、?/g)" :key="phrase" class="phrase">{{ phrase }}</span>
        </p>
      </div>
    </template>
  </UPopover>
  <span v-else :class="['screen-size', color]" :title="size.text + size.detail">{{ shown }}</span>
</template>

<style scoped>
.screen-size {
  flex: none;
}

.extended {
  color: var(--ui-warning);
  font-weight: bold;
}

.over-limit {
  color: var(--ui-error);
  font-weight: bold;
}

/* 選択欄の幅を残す */
.unmarked {
  padding-inline: 0;
}

.phrase {
  display: inline-block;
}

.note {
  max-width: min(320px, calc(100vw - 24px));
  padding: 10px 14px;
  font-size: var(--small-text);
  line-height: 1.7;
}
</style>
