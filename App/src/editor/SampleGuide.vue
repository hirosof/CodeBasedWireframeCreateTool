<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";

const emit = defineEmits<{ open: [] }>();
</script>

<template>
  <div class="guide">
    <span>はじめての方へ</span>
    <UButton size="xs" color="neutral" variant="outline" label="サンプルを開く" @click="emit('open')" />
  </div>
</template>

<style scoped>
.guide {
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--ui-border);
  font-size: var(--small-text);
}
</style>
