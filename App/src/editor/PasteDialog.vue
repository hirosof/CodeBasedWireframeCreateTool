<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import UTextarea from "@nuxt/ui/components/Textarea.vue";
import { computed, ref, watch } from "vue";
import { readPasted } from "../core/pasted";
import { pasteRequest } from "./usePastePrompt";

const text = ref("");
watch(pasteRequest, (request) => request && (text.value = ""));

/** 開くコードと、欄の下に出す説明。code が null なら開けない */
const result = computed((): { code: string | null; message: string } => {
  const pasted = readPasted(text.value);
  switch (pasted.kind) {
    case "empty":
      return { code: null, message: "" };
    case "blocks":
      return { code: null, message: "コードブロックが複数あります。1つだけ貼ってください" };
    case "none":
      return { code: null, message: "<screen> か <project> のコードが見つかりません" };
    case "screen":
      return {
        code: pasted.code,
        message: pasted.broken ? "画面1つ。XML に誤りがあります。開くと、誤りの場所がわかります" : "画面1つ",
      };
    case "project": {
      const { counts } = pasted;
      const message = counts
        ? `プロジェクト（画面${counts.screens}つ、共通部品${counts.components}つ）`
        : "プロジェクト。誤りがあるため、画面ごとに分けずに開きます。開くと、誤りの場所がわかります";
      return { code: pasted.code, message };
    }
    case "component":
      return {
        code: null,
        message: "共通部品だけでは開けません。プロジェクトを開き、一覧の「コードを貼り付け」から入れてください",
      };
    case "other":
      return {
        code: null,
        message: pasted.known
          ? `<${pasted.name}> だけでは開けません。画面のコードの中に貼ってください`
          : `<${pasted.name}> という要素はありません。<screen> か <project> のコードを貼ってください`,
      };
  }
});
</script>

<template>
  <UModal
    :open="pasteRequest !== null"
    title="コードを貼り付け"
    description="AI が書いたコードなどを、新しいファイルとして開きます"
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
          :class="['min-h-[2lh] text-sm', result.code === null ? 'text-error' : 'text-muted']"
          role="status"
        >
          {{ result.message }}
        </p>
      </div>
    </template>
    <template #footer>
      <UButton
        label="キャンセル"
        color="neutral"
        variant="outline"
        @click="pasteRequest?.resolve(null)"
      />
      <UButton label="開く" :disabled="result.code === null" @click="pasteRequest?.resolve(result.code)" />
    </template>
  </UModal>
</template>
