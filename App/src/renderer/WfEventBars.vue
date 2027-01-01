<script setup lang="ts">
import type { BarRows } from "../core/model";

/** 日を跨ぐ予定の、1日分の段。帯は始まりのマスから、続く日の上まで広げて描く */
defineProps<{ rows: BarRows }>();
</script>

<template>
  <template v-for="(bar, i) in rows" :key="i">
    <div
      v-if="bar && bar.length > 0"
      :class="['wf-event wf-event-line wf-event-bar', { 'wf-primary': bar.primary, 'wf-cut-start': bar.cutStart, 'wf-cut-end': bar.cutEnd }]"
      :style="{ '--wf-days': bar.length }"
    >{{ bar.text }}</div>
    <div v-else class="wf-event-blank"></div>
  </template>
</template>
