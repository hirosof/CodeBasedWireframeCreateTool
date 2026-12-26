<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import URadioGroup from "@nuxt/ui/components/RadioGroup.vue";
import { computed, ref, watch } from "vue";

export interface PngStyle {
  dark: boolean;
  scale: number;
}

const props = defineProps<{
  /** 書き出す画面と dialog の名前 */
  target: string;
  /** 書き出せない理由。書き出せるなら null */
  problem: string | null;
  /** 画像を作って保存する。保存したら true */
  save: (style: PngStyle) => Promise<boolean>;
  copy: (style: PngStyle) => Promise<void>;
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
const background = ref("light");
const scale = ref("2");
const style = computed(
  (): PngStyle => ({ dark: background.value === "dark", scale: Number(scale.value) }),
);
// 前回の選択に気づかず、意図しない画像を作るのを防ぐ
watch(open, (value) => {
  if (!value) return;
  background.value = "light";
  scale.value = "2";
});

const running = ref<"save" | "copy" | null>(null);
async function run(kind: "save" | "copy") {
  if (running.value) return;
  running.value = kind;
  try {
    if (kind === "copy") await props.copy(style.value);
    // 保存先の選択を取り消したときは、開いたままにする
    else if (await props.save(style.value)) open.value = false;
  } finally {
    running.value = null;
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="PNG に書き出す"
    description="プレビューに表示している状態を、画像にします"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <div class="flex flex-col gap-6">
        <div>
          <div class="text-sm font-medium">書き出す画面</div>
          <div class="mt-1 text-sm break-words">{{ target }}</div>
          <p v-if="problem" class="mt-1 text-sm text-error" role="alert">{{ problem }}</p>
        </div>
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
      </div>
    </template>
    <template #footer>
      <UButton
        class="mr-auto"
        label="画像をコピー"
        icon="i-lucide-copy"
        color="neutral"
        variant="outline"
        :disabled="problem !== null"
        :loading="running === 'copy'"
        @click="run('copy')"
      />
      <UButton label="キャンセル" color="neutral" variant="outline" @click="open = false" />
      <UButton
        label="書き出す"
        :disabled="problem !== null"
        :loading="running === 'save'"
        @click="run('save')"
      />
    </template>
  </UModal>
</template>
