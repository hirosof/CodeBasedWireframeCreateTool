<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import type { GuideKind } from "../core/guideName";

/** AI 用の説明ファイルを保存するボタン */
defineProps<{ kind: GuideKind }>();
const emit = defineEmits<{ save: [kind: GuideKind] }>();

const LABELS: Record<GuideKind, string> = { skill: "スキルを保存", guide: "ガイドを保存" };
</script>

<template>
  <UButton
    color="neutral"
    variant="outline"
    size="sm"
    icon="i-lucide-download"
    :label="LABELS[kind]"
    @click="emit('save', kind)"
  />
</template>
