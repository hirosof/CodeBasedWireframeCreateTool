<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";

const props = defineProps<{
  /** プロジェクトで編集中の画面か共通部品の名前 */
  editing: string | null;
  listOpen: boolean;
  /** 一覧に出すものがあるか */
  hasList: boolean;
  /** 保存できるファイルを表示しているか */
  canSave: boolean;
  /** 上書きできない環境では、保存がダウンロードになる */
  canOverwrite: boolean;
  /** 「新規」を Ctrl+N で押せるか */
  receivesNewKey: boolean;
  autosaves: boolean;
  /** 画像にできる画面があるか */
  hasScreen: boolean;
  /** ボタンをアイコンだけにするか */
  narrow: boolean;
}>();
const emit = defineEmits<{ toggleList: []; new: []; open: []; save: []; saveAs: []; png: []; settings: [] }>();

const button = { color: "neutral", variant: "ghost", size: "sm" } as const;

/** 狭いときは、文字を出さずに読み上げと説明だけに使う */
const named = (label: string, title?: string) =>
  props.narrow ? { "aria-label": label, title: label } : { label, title };
</script>

<template>
  <!-- 幅320で指で操作すると、ボタン8個でちょうどいっぱいになるため、隙間をなくす -->
  <header class="toolbar flex items-center gap-1 border-b border-default px-2 py-1 max-[339px]:gap-0 max-[339px]:px-0">
    <UButton
      v-bind="button"
      icon="i-lucide-menu"
      aria-label="画面と共通部品の一覧"
      title="画面と共通部品の一覧"
      :aria-expanded="listOpen"
      :disabled="!hasList"
      @click="emit('toggleList')"
    />
    <UButton v-bind="{ ...button, ...named('新規', receivesNewKey ? 'Ctrl+N' : undefined) }" icon="i-lucide-file-plus" @click="emit('new')" />
    <UButton
      v-bind="{ ...button, ...named('開く', 'Ctrl+O') }"
      icon="i-lucide-folder-open"
      @click="emit('open')"
    />
    <UButton
      v-bind="{ ...button, ...named(canOverwrite ? '保存' : 'ダウンロード', 'Ctrl+S') }"
      :icon="canOverwrite ? 'i-lucide-save' : 'i-lucide-download'"
      :disabled="!canSave"
      @click="emit('save')"
    />
    <UButton
      v-if="canOverwrite"
      v-bind="{ ...button, ...named('別名で保存', 'Ctrl+Shift+S') }"
      icon="i-lucide-save-all"
      :disabled="!canSave"
      @click="emit('saveAs')"
    />
    <UButton
      v-bind="{ ...button, ...named('書き出し', 'PNG に書き出す') }"
      icon="i-lucide-image-down"
      :disabled="!hasScreen"
      @click="emit('png')"
    />
    <div :class="['ml-auto flex min-w-0 items-center gap-3 text-sm', { 'px-2': !narrow }]">
      <!-- 狭いときは入りきらないため、EditorShell がバーの下に出す -->
      <span v-if="!autosaves && !narrow" class="text-warning">別のタブで開いているため、自動保存していません</span>
      <!-- ファイルの名前。ほかの行に出しているときは空 -->
      <slot />
      <span v-if="editing !== null && !narrow" class="truncate">編集中: {{ editing }}</span>
    </div>
    <UButton v-bind="button" icon="i-lucide-settings" aria-label="設定" title="設定" @click="emit('settings')" />
  </header>
</template>
