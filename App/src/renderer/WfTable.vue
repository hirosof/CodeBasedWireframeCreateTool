<script setup lang="ts">
import type { TableNode } from "../core/model";
import type { Placement } from "./style";
import WfChildren from "./WfChildren.vue";

defineProps<{ node: TableNode }>();
const placement: Placement = { direction: "row", align: "center" };
</script>

<template>
  <div>
    <table class="wf-table" :style="{ height: node.height.kind === 'auto' ? 'auto' : '100%' }">
      <tbody>
        <tr v-for="(row, r) in node.rows" :key="r">
          <component
            :is="cell.header ? 'th' : 'td'"
            v-for="(cell, c) in row"
            :key="c"
            :style="{ width: cell.width === undefined ? 'auto' : `${cell.width}px` }"
          >
            <div :class="['wf-table-cell', `wf-table-cell-${cell.textAlign}`]">
              <WfChildren :nodes="cell.children" :placement="placement" />
            </div>
          </component>
        </tr>
      </tbody>
    </table>
  </div>
</template>
