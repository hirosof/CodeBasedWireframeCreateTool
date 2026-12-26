<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";

defineProps<{
  fileName: string;
  /** プロジェクトで編集中の画面か共通部品の名前 */
  editing: string | null;
  listOpen: boolean;
  /** 一覧に出すものがあるか */
  hasList: boolean;
  dirty: boolean;
  /** 上書きできない環境では、保存がダウンロードになる */
  canOverwrite: boolean;
  autosaves: boolean;
  /** 画像にできる画面があるか */
  hasScreen: boolean;
}>();
const emit = defineEmits<{ toggleList: []; new: []; open: []; save: []; saveAs: []; png: []; settings: [] }>();

const button = { color: "neutral", variant: "ghost", size: "sm" } as const;
</script>

<template>
  <header class="flex items-center gap-1 border-b border-default px-2 py-1">
    <UButton
      v-bind="button"
      icon="i-lucide-menu"
      aria-label="画面と共通部品の一覧"
      title="画面と共通部品の一覧"
      :aria-expanded="listOpen"
      :disabled="!hasList"
      @click="emit('toggleList')"
    />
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
    <UButton
      v-bind="button"
      icon="i-lucide-image-down"
      label="書き出し"
      title="PNG に書き出す"
      :disabled="!hasScreen"
      @click="emit('png')"
    />
    <div class="ml-auto flex min-w-0 items-center gap-3 px-2 text-sm">
      <span v-if="!autosaves" class="text-warning">別のタブで開いているため、自動保存していません</span>
      <span class="truncate">
        <span v-if="dirty" role="img" aria-label="未保存の変更あり" title="未保存の変更あり">● </span>{{ fileName }}
      </span>
      <span v-if="editing !== null" class="truncate">編集中: {{ editing }}</span>
    </div>
    <UButton v-bind="button" icon="i-lucide-settings" aria-label="設定" title="設定" @click="emit('settings')" />
  </header>
</template>
