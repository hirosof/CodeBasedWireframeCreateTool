<script setup lang="ts">
import USelect from "@nuxt/ui/components/Select.vue";
import { computed, ref } from "vue";
import type { DialogView } from "../core/dialogs";
import { NO_DIALOG } from "./useDialogView";

const props = defineProps<{ views: DialogView[] }>();
const selected = defineModel<number>({ required: true });

const items = computed(() => [
  { label: "なし", value: NO_DIALOG },
  ...props.views.map(({ label }, value) => ({ label, value })),
]);

const open = ref(false);
/** 候補はマウスを離したときに選ばれるため、JavaScript の click() では何も起きない。操作する AI のために受ける */
function onClick(event: MouseEvent) {
  const option = (event.target as Element).closest('[role="option"]');
  if (!option) return;
  const options = [...(event.currentTarget as Element).querySelectorAll('[role="option"]')];
  selected.value = items.value[options.indexOf(option)].value;
  open.value = false;
}
// 部品の型には onClick がないが、候補を並べる要素にそのまま渡る
const content = { side: "bottom" as const, onClick };
</script>

<template>
  <div class="dialog-select" title="表示するダイアログ">
    <span class="label">ダイアログ</span>
    <USelect
      v-model="selected"
      v-model:open="open"
      :items="items"
      :content="content"
      size="xs"
      aria-label="表示するダイアログ"
      class="w-72 min-w-0"
      :ui="{ content: 'min-w-fit max-w-96' }"
    />
  </div>
</template>

<style scoped>
.dialog-select {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
}

.label {
  flex: none;
}
</style>
