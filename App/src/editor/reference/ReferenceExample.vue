<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import { useClipboard } from "@vueuse/core";
import { computed } from "vue";
import { listDialogs } from "../../core/dialogs";
import { parseScreen } from "../../core/parse";
import { toScreenSource } from "../../core/reference";
import type { Example } from "../../core/reference";
import WireframePreview from "../../renderer/WireframePreview.vue";
import { wireframeDark } from "../useSettings";

const props = defineProps<{ example: Example }>();
const screen = computed(() => parseScreen(toScreenSource(props.example)).screen);
const dialogs = computed(
  () => (screen.value && listDialogs(screen.value)[props.example.dialog ?? 0]?.layers) ?? [],
);
const { copy, copied } = useClipboard({ legacy: true });
</script>

<template>
  <div class="example">
    <div class="source">
      <pre tabindex="0" aria-label="記述例">{{ example.xml }}</pre>
      <UButton
        class="copy"
        color="neutral"
        variant="outline"
        size="xs"
        :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
        :label="copied ? 'コピーしました' : 'コピー'"
        @click="copy(example.xml)"
      />
    </div>
    <div class="result">
      <WireframePreview
        v-if="screen"
        :screen="screen"
        :dialogs="dialogs"
        :dark="wireframeDark"
        class="screen"
      />
    </div>
  </div>
</template>

<style scoped>
.example {
  border: 1px solid var(--ui-border-accented);
}

.source {
  position: relative;
}

pre {
  overflow-x: auto;
  padding: 40px 12px 12px;
  background: var(--ui-bg-muted);
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
  font-size: 13px;
}

.copy {
  position: absolute;
  top: 8px;
  right: 8px;
}

.result {
  overflow-x: auto;
  padding: 12px;
  border-top: 1px solid var(--ui-border-accented);
  background: var(--ui-bg-accented);
}

.screen {
  width: max-content;
}
</style>
