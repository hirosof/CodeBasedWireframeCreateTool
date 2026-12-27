<script setup lang="ts">
import USelect from "@nuxt/ui/components/Select.vue";
import { computed } from "vue";
import type { DialogView } from "../core/dialogs";
import { NO_DIALOG } from "./useDialogView";

const props = defineProps<{ views: DialogView[] }>();
const selected = defineModel<number>({ required: true });

const items = computed(() => [
  { label: "なし", value: NO_DIALOG },
  ...props.views.map(({ label }, value) => ({ label, value })),
]);
</script>

<template>
  <div class="dialog-select" title="表示するダイアログ">
    <span class="label">ダイアログ</span>
    <USelect
      v-model="selected"
      :items="items"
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
