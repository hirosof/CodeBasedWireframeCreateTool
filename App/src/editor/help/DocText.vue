<script setup lang="ts">
import { computed } from "vue";
import { isElementName } from "../../core/reference";
import type { ElementName } from "../../core/reference";

const props = defineProps<{ text: string }>();
const emit = defineEmits<{ open: [name: ElementName] }>();

/** `` ` `` で囲んだ部分をコードとして、要素名ならリンクとして表示する */
const parts = computed(() =>
  props.text.split("`").map((text, i) => {
    const name = i % 2 === 1 ? /^<([a-zA-Z]+)>$/.exec(text)?.[1] : undefined;
    return { text, code: i % 2 === 1, link: name && isElementName(name) ? name : null };
  }),
);
</script>

<template>
  <span>
    <template v-for="(part, i) in parts" :key="i">
      <button v-if="part.link" type="button" class="link" @click="emit('open', part.link)">
        <code>{{ part.text }}</code>
      </button>
      <code v-else-if="part.code">{{ part.text }}</code>
      <template v-else>{{ part.text }}</template>
    </template>
  </span>
</template>

<style scoped>
code {
  font-family: Consolas, Menlo, "BIZ UDGothic", monospace;
  white-space: nowrap;
}

.link {
  color: var(--ui-primary);
  cursor: pointer;
}

.link:hover,
.link:focus-visible {
  text-decoration: underline;
}
</style>
