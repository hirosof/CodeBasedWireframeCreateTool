<script setup lang="ts">
import UTextarea from "@nuxt/ui/components/Textarea.vue";
import { computed, ref, useId, useTemplateRef } from "vue";
import { readPasted } from "../core/pasted";
import type { Project } from "../core/project";
import { describePasted } from "./pasteResult";

/** コードを貼る欄と、どう扱うかの説明。project は入れる先。新しいファイルとして開くなら null */
const props = defineProps<{ project: Project | null; autofocus?: boolean }>();

const text = ref("");
const result = computed(() => describePasted(readPasted(text.value), props.project));
const resultId = useId();
const field = useTemplateRef("field");

defineExpose({ result, focus: () => field.value?.textareaRef?.focus() });
</script>

<template>
  <div class="flex flex-col gap-2">
    <UTextarea
      ref="field"
      v-model="text"
      class="min-h-24 w-full flex-1"
      :ui="{ base: 'h-full resize-none font-mono' }"
      aria-label="コード"
      :aria-describedby="resultId"
      wrap="off"
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      :autofocus="autofocus"
    />
    <p
      :id="resultId"
      :class="['min-h-[2lh] text-sm', result.accepted === null ? 'text-error' : 'text-muted']"
      role="status"
    >
      {{ result.message }}
    </p>
  </div>
</template>
