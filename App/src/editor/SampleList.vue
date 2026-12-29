<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import { SAMPLES } from "../core/samples";

const emit = defineEmits<{ choose: [code: string] }>();
</script>

<template>
  <ul class="flex flex-col gap-2">
    <li v-for="{ title, description, code } in SAMPLES" :key="title">
      <UButton
        block
        color="neutral"
        variant="outline"
        class="flex-col items-start gap-0.5 px-3 py-2 text-left"
        @click="emit('choose', code)"
      >
        <span>{{ title }}</span>
        <span class="font-normal text-muted">{{ description }}</span>
      </UButton>
    </li>
  </ul>
</template>
