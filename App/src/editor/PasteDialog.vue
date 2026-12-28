<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import URadioGroup from "@nuxt/ui/components/RadioGroup.vue";
import UTextarea from "@nuxt/ui/components/Textarea.vue";
import { computed, ref, shallowRef, watch } from "vue";
import { readPasted } from "../core/pasted";
import type { Project } from "../core/project";
import { describePasted } from "./pasteResult";
import { pasteRequest } from "./usePastePrompt";
import type { PasteMode } from "./usePastePrompt";

const MODES: { value: PasteMode; label: string }[] = [
  { value: "replace", label: "全体を置き換える" },
  { value: "import", label: "選んで取り込む" },
];

const text = ref("");
const mode = ref<PasteMode>("replace");
/** 入れる先。新しいファイルとして開くなら null。閉じる途中で表示が変わらないよう、次に開くまで残す */
const project = shallowRef<Project | null>(null);
const opens = computed(() => project.value === null);
watch(pasteRequest, (request) => {
  if (!request) return;
  text.value = "";
  mode.value = "replace";
  project.value = request.project;
});

const result = computed(() => describePasted(readPasted(text.value), project.value));
const replaces = computed(() => !opens.value && result.value.accepted?.kind === "project");
/** 置き換えるか、選んで取り込むかを選べるか。空のプロジェクトには、取り込むものがない */
const choosable = computed(() => {
  const { accepted } = result.value;
  return replaces.value && accepted?.kind === "project" && accepted.entries.length > 0;
});

function submit() {
  const { accepted } = result.value;
  if (accepted) pasteRequest.value?.resolve({ pasted: accepted, mode: choosable.value ? mode.value : "replace" });
}
</script>

<template>
  <UModal
    :open="pasteRequest !== null"
    title="コードを貼り付け"
    :description="`AI が書いたコードなどを、${opens ? '新しいファイルとして開きます' : '今のプロジェクトに入れます'}`"
    :ui="{ content: 'max-w-2xl', footer: 'justify-end' }"
    @update:open="(open: boolean) => !open && pasteRequest?.resolve(null)"
  >
    <template #body>
      <div class="flex flex-col gap-2">
        <UTextarea
          v-model="text"
          class="w-full"
          :ui="{ base: 'h-[40vh] resize-none font-mono' }"
          aria-label="コード"
          aria-describedby="paste-result"
          wrap="off"
          spellcheck="false"
          autocapitalize="off"
          autocomplete="off"
          autofocus
        />
        <p
          id="paste-result"
          :class="['min-h-[2lh] text-sm', result.accepted === null ? 'text-error' : 'text-muted']"
          role="status"
        >
          {{ result.message }}
        </p>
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
        :label="opens ? '開く' : replaces ? '次へ' : '入れる'"
        :disabled="result.accepted === null"
        @click="submit"
      />
    </template>
  </UModal>
</template>
