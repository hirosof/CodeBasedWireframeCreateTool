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
const SCALE_ITEMS = [
  { label: "等倍", value: "1" },
  { label: "2倍", value: "2" },
];
</script>

<template>
  <UModal v-model:open="open" title="設定" description="変更はすぐに反映されます">
    <template #body>
      <div class="flex flex-col gap-6">
        <section class="flex flex-col gap-5 border-b border-default pb-6" aria-labelledby="settings-view">
          <h3 id="settings-view" class="font-semibold">表示</h3>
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
        </section>
        <section class="flex flex-col gap-5 border-b border-default pb-6" aria-labelledby="settings-png">
          <div>
            <h3 id="settings-png" class="font-semibold">画像の書き出しの既定値</h3>
            <p class="text-sm text-muted">書き出すときにも選び直せます</p>
          </div>
          <URadioGroup
            v-model="settings.pngBackground"
            legend="背景"
            orientation="horizontal"
            :ui="{ fieldset: 'gap-x-6' }"
            :items="PNG_ITEMS"
          />
          <URadioGroup
            v-model="settings.pngScale"
            legend="解像度"
            orientation="horizontal"
            :ui="{ fieldset: 'gap-x-6' }"
            :items="SCALE_ITEMS"
          />
        </section>
        <section class="flex flex-col gap-5 border-b border-default pb-6" aria-labelledby="settings-session">
          <h3 id="settings-session" class="font-semibold">起動と終了</h3>
          <URadioGroup
            v-model="settings.startup"
            legend="起動したとき"
            orientation="horizontal"
            :ui="{ fieldset: 'gap-x-6' }"
            :items="STARTUP_ITEMS"
          />
          <URadioGroup
            v-model="confirmClose"
            legend="未保存のまま閉じるとき"
            orientation="horizontal"
            :ui="{ fieldset: 'gap-x-6' }"
            :items="CONFIRM_ITEMS"
          />
        </section>
        <p class="text-sm text-muted select-text">CodeBasedWireframeCreateTool<br />{{ version }}</p>
      </div>
    </template>
  </UModal>
</template>
