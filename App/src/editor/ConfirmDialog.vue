<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import { confirmRequest } from "./useConfirm";
import { useLastRequest } from "./useLastRequest";

const request = useLastRequest(confirmRequest);
</script>

<template>
  <!-- 右の余白は、長い説明が閉じるボタンに重ならないようにするため -->
  <UModal
    :open="confirmRequest !== null"
    :title="request?.title"
    :description="request?.message"
    :ui="{ wrapper: 'pe-10', footer: 'justify-end' }"
    @update:open="(open: boolean) => !open && confirmRequest?.resolve(null)"
  >
    <template v-if="request?.names.length" #body>
      <ul class="flex list-disc flex-col gap-1 pl-5 text-sm" aria-label="対象のファイル">
        <!-- まだ名前のないファイルは、どれも同じ名前になる -->
        <li v-for="(name, i) in request.names" :key="i" class="break-all">{{ name }}</li>
      </ul>
    </template>
    <template #footer>
      <UButton
        v-for="action in request?.actions"
        :key="action.value"
        :label="action.label"
        :color="action.primary ? 'primary' : 'neutral'"
        :variant="action.primary ? 'solid' : 'outline'"
        @click="confirmRequest?.resolve(action.value)"
      />
    </template>
  </UModal>
</template>
