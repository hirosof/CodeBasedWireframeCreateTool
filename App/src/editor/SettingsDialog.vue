<script setup lang="ts">
import UModal from "@nuxt/ui/components/Modal.vue";
import URadioGroup from "@nuxt/ui/components/RadioGroup.vue";
import { computed } from "vue";
import { settings } from "./useSettings";

const open = defineModel<boolean>("open", { required: true });

const version = __APP_VERSION__ + (__APP_COMMIT__ && `（${__APP_COMMIT__}）`);

const confirmClose = computed({
  get: () => (settings.value.confirmClose ? "on" : "off"),
  set: (value) => (settings.value.confirmClose = value === "on"),
});

const wrapLines = computed({
  get: () => (settings.value.wrapLines ? "on" : "off"),
  set: (value) => (settings.value.wrapLines = value === "on"),
});

const CONFIRM_ITEMS = [
  { label: "確認する", value: "on" },
  { label: "確認しない", value: "off" },
];
const WRAP_ITEMS = [
  { label: "折り返さない", value: "off" },
  { label: "折り返す", value: "on" },
];
const STARTUP_ITEMS = [
  { label: "前回の続きを開く", value: "restore" },
  { label: "新規で始める", value: "new" },
];
const THEME_ITEMS = [
  { label: "システムに合わせる", value: "auto" },
  { label: "ライト", value: "light" },
  { label: "ダーク", value: "dark" },
];
const WIREFRAME_ITEMS = [
  { label: "配色に合わせる", value: "match" },
  { label: "ライト", value: "light" },
  { label: "ダーク", value: "dark" },
];
const PNG_ITEMS = [
  { label: "白", value: "light" },
  { label: "暗い", value: "dark" },
  { label: "プレビューに合わせる", value: "match" },
];
</script>

<template>
  <UModal v-model:open="open" title="設定" description="変更はすぐに反映されます">
    <template #body>
      <div class="flex flex-col gap-6">
        <URadioGroup
          v-model="confirmClose"
          legend="未保存のまま閉じるとき"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="CONFIRM_ITEMS"
        />
        <URadioGroup
          v-model="settings.startup"
          legend="起動したとき"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="STARTUP_ITEMS"
        />
        <URadioGroup
          v-model="settings.theme"
          legend="配色"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="THEME_ITEMS"
        />
        <URadioGroup
          v-model="settings.wireframe"
          legend="ワイヤーフレームの背景"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="WIREFRAME_ITEMS"
        />
        <URadioGroup
          v-model="settings.pngBackground"
          legend="書き出す画像の背景"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="PNG_ITEMS"
        />
        <div class="flex flex-col gap-2">
          <URadioGroup
            v-model="wrapLines"
            legend="コードの長い行"
            orientation="horizontal"
            :ui="{ fieldset: 'gap-x-6' }"
            :items="WRAP_ITEMS"
          />
          <p class="text-sm text-muted">コード欄では、Alt+Z でも切り替えられます</p>
        </div>
        <p class="text-sm text-muted select-text">CodeBasedWireframeCreateTool<br />{{ version }}</p>
      </div>
    </template>
  </UModal>
</template>
