<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import { SAMPLES } from "../core/samples";
import { sampleRequest } from "./useSamplePrompt";
</script>

<template>
  <UModal
    :open="sampleRequest !== null"
    title="サンプルを開く"
    description="新しいファイルとして開きます"
    :ui="{ footer: 'justify-end' }"
    @update:open="(open: boolean) => !open && sampleRequest?.resolve(null)"
  >
    <template #body>
      <ul class="flex flex-col gap-2">
        <li v-for="{ title, description, code } in SAMPLES" :key="title">
          <UButton
            block
            color="neutral"
            variant="outline"
            class="flex-col items-start gap-0.5 px-3 py-2 text-left"
            @click="sampleRequest?.resolve(code)"
          >
            <span>{{ title }}</span>
            <span class="font-normal text-muted">{{ description }}</span>
          </UButton>
        </li>
      </ul>
    </template>
    <template #footer>
      <UButton
        label="キャンセル"
        color="neutral"
        variant="outline"
        @click="sampleRequest?.resolve(null)"
      />
    </template>
  </UModal>
</template>
