<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import { ref, useTemplateRef, watch } from "vue";
import NewForm from "./NewForm.vue";
import { useLastRequest } from "./useLastRequest";
import { newRequest } from "./useNewPrompt";

/** プロジェクトに画面を加えるダイアログ。新しいファイルは NewFilePane で始める */
const request = useLastRequest(newRequest);
/** 閉じきる前に開き直しても、前の入力を残さないための番号 */
const opened = ref(0);
watch(newRequest, (next) => {
  if (next) opened.value += 1;
});
const form = useTemplateRef<InstanceType<typeof NewForm>>("form");
</script>

<template>
  <UModal
    :open="newRequest !== null"
    title="画面の追加"
    description="名前、サイズ、枠は、後からコードで変えられます"
    :ui="{ footer: 'justify-end' }"
    @update:open="(open: boolean) => !open && newRequest?.resolve(null)"
  >
    <template #body>
      <NewForm
        v-if="request"
        id="new-form"
        :key="opened"
        ref="form"
        :is-file="false"
        autofocus
        :initial-name="request.initialName"
        :validate="request.validate"
        @submit="(file) => newRequest?.resolve(file.screen)"
      />
    </template>
    <template #footer>
      <UButton
        label="キャンセル"
        color="neutral"
        variant="outline"
        @click="newRequest?.resolve(null)"
      />
      <UButton type="submit" form="new-form" label="追加" :disabled="!form?.ready" />
    </template>
  </UModal>
</template>
