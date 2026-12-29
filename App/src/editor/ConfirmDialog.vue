<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import { confirmRequest } from "./useConfirm";
import { useLastRequest } from "./useLastRequest";

const request = useLastRequest(confirmRequest);
</script>

<template>
  <UModal
    :open="confirmRequest !== null"
    :title="request?.title"
    :description="request?.message"
    :ui="{ footer: 'justify-end' }"
    @update:open="(open: boolean) => !open && confirmRequest?.resolve(null)"
  >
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
