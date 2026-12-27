<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import CopyButton from "./CopyButton.vue";
import ReadOnlyCode from "./ReadOnlyCode.vue";

/** コードを読み取り専用で表示する。action は、コピーのほかにできる操作 */
defineProps<{
  title: string;
  description: string;
  code: string;
  dark: boolean;
  wrap: boolean;
  action?: string;
}>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ action: [] }>();
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
    :ui="{ content: 'max-w-5xl', body: 'p-0 sm:p-0', footer: 'justify-end' }"
  >
    <template #body>
      <div class="h-[60vh]">
        <ReadOnlyCode :code="code" :dark="dark" :wrap="wrap" :label="title" />
      </div>
    </template>
    <template #footer>
      <CopyButton :text="code" label="すべてコピー" size="md" />
      <UButton label="閉じる" color="neutral" variant="outline" @click="open = false" />
      <UButton v-if="action" :label="action" @click="emit('action')" />
    </template>
  </UModal>
</template>
