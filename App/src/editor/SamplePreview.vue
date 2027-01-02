<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import { useElementSize } from "@vueuse/core";
import { computed, ref, useTemplateRef, watch } from "vue";
import { sampleScreens } from "../core/samples";
import type { Sample } from "../core/samples";
import { frameInsets } from "../renderer/style";
import WireframePreview from "../renderer/WireframePreview.vue";
import { wireframeDark } from "./useSettings";

/** 選んだサンプルの名前、説明、表示。サンプルを替えるときは、key で作り直す */
const props = defineProps<{ sample: Sample }>();

const screens = computed(() => sampleScreens(props.sample));
const index = ref(0);
const screen = computed(() => screens.value[index.value]);

const body = useTemplateRef("body");
watch(index, () => body.value?.scrollTo(0, 0), { flush: "post" });

// 幅に合わせて縮める。縮めても元の大きさの場所を取るため、外側で縮めた後の大きさにする
const { width: bodyWidth } = useElementSize(body);
const { height } = useElementSize(useTemplateRef<HTMLElement>("content"));
const scale = computed(() =>
  screen.value && bodyWidth.value > 0
    ? Math.min(bodyWidth.value / (screen.value.width + frameInsets(screen.value).side * 2), 1)
    : 1,
);
</script>

<template>
  <div class="flex min-h-0 min-w-0 flex-col gap-3">
    <div>
      <h3 class="font-medium">{{ sample.title }}</h3>
      <p class="text-sm text-muted">{{ sample.description }}</p>
    </div>
    <div v-if="screens.length > 1" class="flex flex-wrap gap-2" role="group" aria-label="表示する画面">
      <UButton
        v-for="({ name }, i) in screens"
        :key="i"
        :label="name"
        :aria-pressed="i === index"
        :color="i === index ? 'primary' : 'neutral'"
        :variant="i === index ? 'soft' : 'outline'"
        @click="index = i"
      />
    </div>
    <p v-if="sample.note" class="text-sm">{{ sample.note }}</p>
    <!-- 縦のスクロールバーが出て幅が変わり、縮め方が行き来するのを防ぐため、場所を空けておく -->
    <div
      ref="body"
      class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-accented p-3 [scrollbar-gutter:stable]"
      role="region"
      aria-label="サンプルの表示"
      tabindex="0"
    >
      <div v-if="screen" :style="{ height: `${height * scale}px` }">
        <div
          ref="content"
          class="w-max origin-top-left shadow-md"
          :style="{ transform: `scale(${scale})` }"
        >
          <WireframePreview :screen="screen" :dialogs="[]" :dark="wireframeDark" />
        </div>
      </div>
    </div>
  </div>
</template>
