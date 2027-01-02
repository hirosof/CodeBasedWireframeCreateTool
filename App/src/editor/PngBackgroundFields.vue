<script setup lang="ts">
import URadioGroup from "@nuxt/ui/components/RadioGroup.vue";
import { computed } from "vue";
import type { PngBackground, PngFill, PngText } from "./useSettings";

/** 書き出す画像の背景の選択。書き出しのダイアログと設定で使う */
const props = defineProps<{
  /** 「プレビューに合わせる」の後ろに付ける補足 */
  matchNote?: string;
}>();
const background = defineModel<PngBackground>("background", { required: true });
const text = defineModel<PngText>("text", { required: true });
const fill = defineModel<PngFill>("fill", { required: true });

const backgroundItems = computed(() => [
  { label: "白", value: "light" },
  { label: "暗い", value: "dark" },
  { label: "透明", value: "clear" },
  { label: `プレビューに合わせる${props.matchNote ?? ""}`, value: "match" },
]);
const TEXT_ITEMS = [
  { label: "黒", value: "black" },
  { label: "白", value: "white" },
];
const FILL_ITEMS = [
  { label: "うすく残す", value: "faint" },
  { label: "なくす", value: "none" },
];
</script>

<template>
  <div class="flex flex-col gap-3">
    <URadioGroup
      v-model="background"
      legend="背景"
      orientation="horizontal"
      :ui="{ fieldset: 'gap-x-6' }"
      :items="backgroundItems"
    />
    <div v-if="background === 'clear'" class="flex flex-col gap-4 rounded border border-default px-3 py-3">
      <URadioGroup
        v-model="text"
        legend="文字の色"
        orientation="horizontal"
        :ui="{ fieldset: 'gap-x-6' }"
        :items="TEXT_ITEMS"
      />
      <URadioGroup
        v-model="fill"
        legend="見出しの帯などの塗り"
        orientation="horizontal"
        :ui="{ fieldset: 'gap-x-6' }"
        :items="FILL_ITEMS"
      />
      <slot />
    </div>
  </div>
</template>
