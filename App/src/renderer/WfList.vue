<script setup lang="ts">
import type { ListContent } from "../core/model";

defineProps<{ list: ListContent }>();
</script>

<template>
  <div :class="`wf-list-${list.marker}`">
    <div v-for="(item, i) in list.items" :key="i" class="wf-list-item">
      <div class="wf-list-marker">{{ list.marker === "number" ? `${i + 1}.` : "•" }}</div>
      <div>
        <div>{{ item.text }}</div>
        <WfList v-if="item.nested" :list="item.nested" />
      </div>
    </div>
  </div>
</template>
