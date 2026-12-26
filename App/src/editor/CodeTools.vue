<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";

defineProps<{ canUndo: boolean; canRedo: boolean }>();
const emit = defineEmits<{ undo: []; redo: []; format: [] }>();

const button = { color: "neutral", variant: "ghost", size: "xs" } as const;
</script>

<template>
  <div class="flex items-center gap-1">
    <UButton
      v-bind="button"
      icon="i-lucide-undo-2"
      aria-label="元に戻す"
      title="元に戻す（Ctrl+Z）"
      :disabled="!canUndo"
      @click="emit('undo')"
    />
    <UButton
      v-bind="button"
      icon="i-lucide-redo-2"
      aria-label="やり直す"
      title="やり直す（Ctrl+Y）"
      :disabled="!canRedo"
      @click="emit('redo')"
    />
    <UButton v-bind="button" label="整形" title="Shift+Alt+F" @click="emit('format')" />
  </div>
</template>
