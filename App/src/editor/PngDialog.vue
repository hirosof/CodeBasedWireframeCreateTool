<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import URadioGroup from "@nuxt/ui/components/RadioGroup.vue";
import { computed, ref, watch } from "vue";
import type { ImagePlan } from "../core/images";

export interface PngStyle {
  dark: boolean;
  scale: number;
}

/** 書き出す範囲の1つ */
export interface PngScope {
  label: string;
  /** 範囲の補足。画面の名前や枚数 */
  note: string;
  images: ImagePlan[];
  /** XML が壊れているために除く画面の名前 */
  skipped: string[];
  /** 複数枚を ZIP にまとめるときの名前。1枚だけの PNG なら null */
  zipName: string | null;
}

const props = defineProps<{
  /** 最初のものを初期値にする */
  scopes: PngScope[];
  /** 画像を作って保存する。保存したら true */
  save: (scope: PngScope, style: PngStyle) => Promise<boolean>;
  copy: (image: ImagePlan, style: PngStyle) => Promise<void>;
}>();
const open = defineModel<boolean>("open", { required: true });

const BACKGROUND_ITEMS = [
  { label: "白", value: "light" },
  { label: "暗い", value: "dark" },
];
const SCALE_ITEMS = [
  { label: "等倍", value: "1" },
  { label: "2倍", value: "2" },
];
const scopeIndex = ref("0");
const background = ref("light");
const scale = ref("2");
const style = computed(
  (): PngStyle => ({ dark: background.value === "dark", scale: Number(scale.value) }),
);
// 前回の選択に気づかず、意図しない画像を作るのを防ぐ
watch(open, (value) => {
  if (!value) return;
  scopeIndex.value = "0";
  background.value = "light";
  scale.value = "2";
});

const scopeItems = computed(() =>
  props.scopes.map(({ label, note }, i) => ({ label, description: note, value: String(i) })),
);
const scope = computed(() => props.scopes[Number(scopeIndex.value)] ?? props.scopes[0]);

const running = ref<"save" | "copy" | null>(null);
async function run(kind: "save" | "copy") {
  if (running.value) return;
  running.value = kind;
  try {
    if (kind === "copy") await props.copy(scope.value.images[0], style.value);
    // 保存先の選択を取り消したときは、開いたままにする
    else if (await props.save(scope.value, style.value)) open.value = false;
  } finally {
    running.value = null;
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="PNG に書き出す"
    description="プレビューと同じ見た目の画像を作ります"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <div class="flex flex-col gap-6">
        <URadioGroup v-model="scopeIndex" legend="範囲" :items="scopeItems" />
        <URadioGroup
          v-model="background"
          legend="背景"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="BACKGROUND_ITEMS"
        />
        <URadioGroup
          v-model="scale"
          legend="解像度"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="SCALE_ITEMS"
        />
        <div>
          <div id="png-images" class="text-sm font-medium">書き出す画像</div>
          <p v-if="scope.zipName !== null && scope.images.length > 0" class="mt-1 text-sm text-muted">
            1つの ZIP ファイルにまとめます
          </p>
          <ul
            v-if="scope.images.length > 0"
            class="mt-1 max-h-40 overflow-y-auto rounded border border-default px-3 py-2 text-sm"
            aria-labelledby="png-images"
            tabindex="0"
          >
            <li v-for="{ fileName } in scope.images" :key="fileName" class="break-words">
              {{ fileName }}
            </li>
          </ul>
          <div v-if="scope.skipped.length > 0" class="mt-2 text-sm text-error" role="alert">
            <p>XML に誤りがあるため、書き出せない画面</p>
            <ul class="max-h-24 list-disc overflow-y-auto pl-5">
              <li v-for="(name, i) in scope.skipped" :key="i" class="break-words">{{ name }}</li>
            </ul>
          </div>
        </div>
      </div>
    </template>
    <template #footer>
      <UButton
        class="mr-auto"
        label="画像をコピー"
        icon="i-lucide-copy"
        color="neutral"
        variant="outline"
        :disabled="scope.zipName !== null || scope.images.length === 0"
        :loading="running === 'copy'"
        @click="run('copy')"
      />
      <UButton label="キャンセル" color="neutral" variant="outline" @click="open = false" />
      <UButton
        label="書き出す"
        :disabled="scope.images.length === 0"
        :loading="running === 'save'"
        @click="run('save')"
      />
    </template>
  </UModal>
</template>
