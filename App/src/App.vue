<script setup lang="ts">
import UApp from "@nuxt/ui/components/App.vue";
import { ja } from "@nuxt/ui/locale";
import type { DocumentState } from "./document/useDocument";
import EditorShell from "./editor/EditorShell.vue";
import type { FilePlatform } from "./platform/types";

defineProps<{
  platform: FilePlatform;
  autosaves: boolean;
  initial: DocumentState;
  recoverable: DocumentState | null;
}>();
</script>

<template>
  <UApp :locale="ja">
    <EditorShell v-bind="$props" />
  </UApp>
</template>
