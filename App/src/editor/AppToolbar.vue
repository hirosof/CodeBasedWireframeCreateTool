<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";

defineProps<{
  fileName: string;
  dirty: boolean;
  /** 上書きできない環境では、保存がダウンロードになる */
  canOverwrite: boolean;
  autosaves: boolean;
}>();
const emit = defineEmits<{ new: []; open: []; save: []; saveAs: []; settings: [] }>();

const button = { color: "neutral", variant: "ghost", size: "sm" } as const;
</script>

<template>
  <header class="flex items-center gap-1 border-b border-default px-2 py-1">
    <UButton v-bind="button" icon="i-lucide-file-plus" label="新規" @click="emit('new')" />
    <UButton v-bind="button" icon="i-lucide-folder-open" label="開く" title="Ctrl+O" @click="emit('open')" />
    <UButton
      v-bind="button"
      :icon="canOverwrite ? 'i-lucide-save' : 'i-lucide-download'"
      :label="canOverwrite ? '保存' : 'ダウンロード'"
      title="Ctrl+S"
      @click="emit('save')"
    />
    <UButton
      v-if="canOverwrite"
      v-bind="button"
      icon="i-lucide-save-all"
      label="別名で保存"
      title="Ctrl+Shift+S"
      @click="emit('saveAs')"
    />
    <div class="ml-auto flex min-w-0 items-center gap-3 px-2 text-sm">
      <span v-if="!autosaves" class="text-warning">別のタブで開いているため、自動保存していません</span>
      <span class="truncate">
        <span v-if="dirty" role="img" aria-label="未保存の変更あり" title="未保存の変更あり">● </span>{{ fileName }}
      </span>
    </div>
    <UButton v-bind="button" icon="i-lucide-settings" aria-label="設定" title="設定" @click="emit('settings')" />
  </header>
</template>
