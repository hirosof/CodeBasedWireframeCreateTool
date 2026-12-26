<script setup lang="ts">
import type { WfNode } from "../core/model";
import type { Placement } from "./style";
import WfPart from "./WfPart.vue";

defineProps<{ nodes: WfNode[]; placement: Placement }>();
</script>

<template>
  <WfPart v-for="(node, i) in nodes" :key="i" :node="node" :placement="placement" />
</template>
