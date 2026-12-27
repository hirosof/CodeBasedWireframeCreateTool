<script setup lang="ts">
import type { MenuContent } from "../core/model";

defineProps<{ menu: MenuContent }>();
</script>

<template>
  <div :class="`wf-menu-${menu.direction}`">
    <template v-for="(item, i) in menu.items" :key="i">
      <div :class="['wf-choice', { 'wf-choice-on': i === menu.selected, 'wf-choice-parent': item.nested }]">
        <template v-if="item.nested">
          <div>{{ item.text }}</div>
          <div>{{ item.open ? "▾" : "▸" }}</div>
        </template>
        <template v-else>{{ item.text }}</template>
      </div>
      <WfMenu v-if="item.nested && item.open" class="wf-menu-nested" :menu="item.nested" />
    </template>
  </div>
</template>
