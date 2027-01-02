<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import URadioGroup from "@nuxt/ui/components/RadioGroup.vue";
import { computed, ref, useTemplateRef, watch } from "vue";
import PasteField from "./PasteField.vue";
import { useLastRequest } from "./useLastRequest";
import { pasteRequest } from "./usePastePrompt";
import type { PasteMode } from "./usePastePrompt";

const MODES: { value: PasteMode; label: string }[] = [
  { value: "replace", label: "全体を置き換える" },
  { value: "import", label: "選んで取り込む" },
];

const request = useLastRequest(pasteRequest);
const mode = ref<PasteMode>("replace");
/** 閉じきる前に開き直しても、前の入力を残さないための番号 */
const opened = ref(0);
watch(pasteRequest, (next) => {
  if (!next) return;
  mode.value = "replace";
  opened.value += 1;
});

const field = useTemplateRef<InstanceType<typeof PasteField>>("field");
const accepted = computed(() => field.value?.result.accepted ?? null);
const replaces = computed(() => accepted.value?.kind === "project");
/** 置き換えるか、選んで取り込むかを選べるか。空のプロジェクトには、取り込むものがない */
const choosable = computed(() => accepted.value?.kind === "project" && accepted.value.entries.length > 0);

function submit() {
  if (!accepted.value) return;
  pasteRequest.value?.resolve({ pasted: accepted.value, mode: choosable.value ? mode.value : "replace" });
}
</script>

<template>
  <!-- 右の余白は、説明が閉じるボタンに重ならないようにするため -->
  <UModal
    :open="pasteRequest !== null"
    title="コードを貼り付け"
    description="AI などが書いた本ツール用のコードを、今のプロジェクトに入れます"
    :ui="{ content: 'max-w-2xl', wrapper: 'pe-10', footer: 'justify-end' }"
    @update:open="(open: boolean) => !open && pasteRequest?.resolve(null)"
  >
    <template #body>
      <div class="flex flex-col gap-2">
        <PasteField
          v-if="request"
          :key="opened"
          ref="field"
          class="h-[48vh]"
          :project="request.project"
          autofocus
        />
        <URadioGroup v-if="choosable" v-model="mode" legend="今のプロジェクトへの入れ方" :items="MODES" />
      </div>
    </template>
    <template #footer>
      <UButton
        label="キャンセル"
        color="neutral"
        variant="outline"
        @click="pasteRequest?.resolve(null)"
      />
      <UButton
        :label="replaces ? '次へ' : '入れる'"
        :disabled="accepted === null"
        @click="submit"
      />
    </template>
  </UModal>
</template>
