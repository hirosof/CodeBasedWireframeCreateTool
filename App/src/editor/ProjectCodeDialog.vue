<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import CopyButton from "./CopyButton.vue";
import ReadOnlyCode from "./ReadOnlyCode.vue";

defineProps<{ code: string; dark: boolean }>();
const open = defineModel<boolean>("open", { required: true });
</script>

<template>
  <UModal
    v-model:open="open"
    title="全体のコード"
    description="保存したときに .wfproj に書かれる内容です。ここでは編集できません"
    :ui="{ content: 'max-w-5xl', body: 'p-0 sm:p-0', footer: 'justify-end' }"
  >
    <template #body>
      <div class="h-[60vh]">
        <ReadOnlyCode :code="code" :dark="dark" label="全体のコード" />
      </div>
    </template>
    <template #footer>
      <CopyButton :text="code" label="すべてコピー" size="md" />
      <UButton label="閉じる" @click="open = false" />
    </template>
  </UModal>
</template>
