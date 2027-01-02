<script setup lang="ts">
import { onScopeDispose, ref, watch } from "vue";
import type { ImagePlan } from "../core/images";
import type { PngStyle } from "./PngDialog.vue";

/** 背景が透明な画像を、色の上に置いた見本 */
const props = defineProps<{
  image: ImagePlan;
  imageStyle: PngStyle;
  /** ほかにも書き出す画像があるか */
  several: boolean;
  create: (image: ImagePlan, style: PngStyle) => Promise<Blob>;
}>();

const url = ref<string | null>(null);
const failed = ref(false);
/** 下に敷いた色。画像と同時に変える */
const dark = ref(false);

function show(next: string | null) {
  if (url.value !== null) URL.revokeObjectURL(url.value);
  url.value = next;
}

watch(
  () => [props.image, props.imageStyle.dark, props.imageStyle.clear] as const,
  async ([image], _, onCleanup) => {
    let stale = false;
    onCleanup(() => (stale = true));
    const style = { ...props.imageStyle, scale: 1 };
    const blob = await props.create(image, style).catch(() => null);
    if (stale) return;
    show(blob && URL.createObjectURL(blob));
    failed.value = blob === null;
    dark.value = style.dark;
  },
  { immediate: true },
);
onScopeDispose(() => show(null));
</script>

<template>
  <div class="flex flex-col gap-1">
    <div id="png-sample" class="text-sm font-medium">見え方</div>
    <div
      class="h-52 overflow-y-auto rounded border border-default p-2"
      :style="{ background: dark ? '#156082' : '#cfe3f7' }"
      role="group"
      aria-labelledby="png-sample"
      tabindex="0"
    >
      <img v-if="url" :src="url" :alt="`「${image.fileName}」の見本`" class="mx-auto max-w-full" />
      <p v-else-if="failed" class="text-sm" :class="dark ? 'text-white' : 'text-black'">見本を作れませんでした</p>
    </div>
    <p class="text-sm text-muted">
      背景の色は見本です。画像には入りません<template v-if="several">。最初の1枚だけを表示しています</template>
    </p>
  </div>
</template>
