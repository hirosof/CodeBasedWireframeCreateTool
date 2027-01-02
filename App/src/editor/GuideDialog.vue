<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import type { GuideKind } from "../core/guideName";
import { USAGE_DOCS } from "../core/usage";
import UsageArticle from "./help/UsageArticle.vue";

/** ヘルプを開けない「新規作成」で、「AI への頼み方」を読む */
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ saveGuide: [kind: GuideKind] }>();
</script>

<template>
  <UModal
    v-model:open="open"
    :title="USAGE_DOCS.ai.title"
    description="渡し方と、頼む手順"
    :ui="{ content: 'max-w-3xl', footer: 'justify-end' }"
  >
    <template #body>
      <UsageArticle id="ai" embedded class="text-sm" @save-guide="emit('saveGuide', $event)" />
    </template>
    <template #footer>
      <UButton label="閉じる" color="neutral" variant="outline" @click="open = false" />
    </template>
  </UModal>
</template>
