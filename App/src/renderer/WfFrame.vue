<script setup lang="ts">
import type { ScreenFrame } from "../core/model";

defineProps<{ frame: ScreenFrame }>();
</script>

<template>
  <div v-if="frame.type === 'window'" class="wf-frame wf-frame-bar">
    <div class="wf-frame-text">{{ frame.title }}</div>
    <svg class="wf-frame-icon" viewBox="0 0 12 12"><path d="M1 6h10" /></svg>
    <svg class="wf-frame-icon" viewBox="0 0 12 12"><path d="M1.5 1.5h9v9h-9z" /></svg>
    <svg class="wf-frame-icon" viewBox="0 0 12 12"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" /></svg>
  </div>
  <div v-else class="wf-frame">
    <div class="wf-frame-tabs">
      <div class="wf-frame-tab">
        <div class="wf-frame-text">{{ frame.title }}</div>
        <svg class="wf-frame-icon" viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" /></svg>
      </div>
    </div>
    <div class="wf-frame-bar wf-frame-tools">
      <svg class="wf-frame-icon" viewBox="0 0 12 12"><path d="M11 6H1.5M5.5 2l-4 4 4 4" /></svg>
      <svg class="wf-frame-icon" viewBox="0 0 12 12"><path d="M1 6h9.5M6.5 2l4 4-4 4" /></svg>
      <svg class="wf-frame-icon" viewBox="0 0 12 12"><path d="M10.5 6a4.5 4.5 0 1 1-1.4-3.3M10.5 .8v2.6H7.9" /></svg>
      <div class="wf-frame-address">
        <div class="wf-frame-text">{{ frame.url }}</div>
      </div>
    </div>
  </div>
</template>
