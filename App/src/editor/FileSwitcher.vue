<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UIcon from "@nuxt/ui/components/Icon.vue";
import USlideover from "@nuxt/ui/components/Slideover.vue";
import { computed, ref } from "vue";
import type { FileTab } from "../document/useDocument";

/** 狭い画面で、タブの行の代わりに出す。押すと、下から一覧が出る。compact なら、行にせずツールバーの中に置く */
const props = defineProps<{ tabs: readonly FileTab[]; compact?: boolean }>();
const emit = defineEmits<{ select: [id: number]; close: [id: number] }>();

const open = ref(false);
const shown = computed(() => props.tabs.find(({ current }) => current));

function select(id: number) {
  open.value = false;
  emit("select", id);
}

function close({ id, dirty }: FileTab) {
  // 確かめる間は、閉じようとしているファイルを見せる
  if (dirty) open.value = false;
  emit("close", id);
}
</script>

<template>
  <component :is="compact ? 'div' : 'nav'" :class="compact ? 'min-w-0' : 'file-switcher'" :aria-label="compact ? undefined : '開いているファイル'">
    <UButton
      v-if="compact"
      color="neutral"
      variant="ghost"
      size="sm"
      trailing-icon="i-lucide-chevron-down"
      class="max-w-full gap-1 px-1.5"
      :title="shown?.path ?? shown?.name"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="open = true"
    >
      <span class="file-name">
        <span v-if="shown?.dirty" role="img" aria-label="未保存の変更あり">● </span>{{ shown?.name }}
      </span>
    </UButton>
    <button v-else type="button" class="shown-file" aria-haspopup="dialog" :aria-expanded="open" @click="open = true">
      <span class="file-name">
        <span v-if="shown?.dirty" role="img" aria-label="未保存の変更あり">● </span>{{ shown?.name }}
      </span>
      <UIcon name="i-lucide-chevron-down" />
    </button>
    <USlideover
      v-model:open="open"
      side="bottom"
      title="開いているファイル"
      description="選ぶと、表示するファイルを切り替えます"
      :ui="{ content: 'max-h-[70dvh]', body: 'p-0 sm:p-0', description: 'sr-only' }"
    >
      <template #body>
        <ul>
          <li v-for="tab in tabs" :key="tab.id" class="file">
            <button
              type="button"
              class="file-name"
              :aria-current="tab.current || undefined"
              :title="tab.path ?? tab.name"
              @click="select(tab.id)"
            >
              <span v-if="tab.dirty" role="img" aria-label="未保存の変更あり">● </span>{{ tab.name }}
            </button>
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-x"
              :aria-label="`「${tab.name}」を閉じる`"
              title="閉じる"
              @click="close(tab)"
            />
          </li>
        </ul>
      </template>
    </USlideover>
  </component>
</template>

<style scoped>
.file-switcher {
  flex: none;
  border-bottom: 1px solid var(--ui-border);
  font-size: var(--small-text);
}

.shown-file {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: var(--pane-header-height);
  padding: 0 12px;
}

.file {
  display: flex;
  align-items: center;
  padding-right: 8px;
  border-bottom: 1px solid var(--ui-border);
}

.file-name {
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file > .file-name {
  flex: 1;
  min-height: 44px;
  padding: 0 12px;
}

.file-name[aria-current] {
  font-weight: bold;
}
</style>
