<script setup lang="ts">
import UApp from "@nuxt/ui/components/App.vue";
import { ja } from "@nuxt/ui/locale";
import type { Session } from "./document/useDocument";
import EditorShell from "./editor/EditorShell.vue";
import type { FilePlatform } from "./platform/types";

defineProps<{
  platform: FilePlatform;
  autosaves: boolean;
  initial: Session;
  recoverable: Session | null;
}>();
</script>

<template>
  <UApp :locale="ja">
    <EditorShell v-bind="$props" />
  </UApp>
</template>
