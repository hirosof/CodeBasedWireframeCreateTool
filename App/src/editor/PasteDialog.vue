<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import UTextarea from "@nuxt/ui/components/Textarea.vue";
import { computed, ref, watch } from "vue";
import { readPasted } from "../core/pasted";
import { describePasted } from "./pasteResult";
import { pasteRequest } from "./usePastePrompt";

const text = ref("");
/** 新しいファイルとして開くか。閉じる途中で表示が変わらないよう、次に開くまで残す */
const opens = ref(true);
watch(pasteRequest, (request) => {
  if (!request) return;
  text.value = "";
  opens.value = request.target === "file";
});

const result = computed(() => describePasted(readPasted(text.value), opens.value ? "file" : "project"));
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
        :label="opens ? '開く' : '入れる'"
        :disabled="result.accepted === null"
        @click="pasteRequest?.resolve(result.accepted)"
      />
    </template>
  </UModal>
</template>
