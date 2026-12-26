<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import { useClipboard } from "@vueuse/core";

const props = withDefaults(defineProps<{ text: string; label?: string; size?: "xs" | "md" }>(), {
  label: "コピー",
  size: "xs",
});
const { copy, copied } = useClipboard({ legacy: true });
</script>

<template>
  <UButton
    color="neutral"
    variant="outline"
    :size="size"
    :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
    :label="copied ? 'コピーしました' : props.label"
    @click="copy(text)"
  />
</template>
