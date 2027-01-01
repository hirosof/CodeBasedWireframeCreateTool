<script setup lang="ts">
import { computed } from "vue";
import type { CalendarDay, CalendarNode } from "../core/model";
import { bindPart } from "./parts";
import type { DrawnDay } from "./parts";
import type { Placement } from "./style";
import WfEventBars from "./WfEventBars.vue";
import WfPart from "./WfPart.vue";

const props = defineProps<{ node: CalendarNode }>();
const small = computed(() => props.node.cellHeight === null);
const placement = computed<Placement>(() => ({ direction: "column", align: small.value ? "center" : "stretch", gap: 3 }));
const rows = computed(() => {
  const { cellHeight, weekdays, weeks } = props.node;
  if (cellHeight !== "fill" || weeks.length === 0) return undefined;
  return `${weekdays.length > 0 ? "auto " : ""}repeat(${weeks.length}, minmax(min-content, 1fr))`;
});
/** 中身が収まらなければ伸ばすため、最小値として扱う */
const cellStyle = computed(() => {
  const { cellHeight } = props.node;
  return typeof cellHeight === "number" ? { minHeight: `${cellHeight}px`, "--wf-height": `${cellHeight}px` } : undefined;
});
/** 書いていない日は、カレンダー全体として調べる。日を跨ぐ予定が通っていれば、伸びた理由になるため、その始まりの日として調べる */
const drawnDay = (day: CalendarDay | null): DrawnDay | null => {
  const { cellHeight } = props.node;
  const source = day?.span ? day : day?.bars.find((bar) => bar !== null);
  if (!source?.span) return null;
  const { span, slotted } = source;
  return { type: "day", span, slotted, passing: !day?.span, cellHeight: typeof cellHeight === "number" ? cellHeight : null };
};
</script>

<template>
  <div :class="['wf-calendar', small ? 'wf-calendar-small' : 'wf-calendar-grid']" :style="{ gridTemplateRows: rows }">
    <div v-for="name in node.weekdays" :key="name" class="wf-weekday">{{ name }}</div>
    <template v-for="(week, w) in node.weeks" :key="w">
      <div
        v-for="(day, d) in week"
        :key="d"
        :ref="(element) => bindPart(element, drawnDay(day))"
        :class="['wf-day', { 'wf-sized': cellStyle }]"
        :style="cellStyle"
      >
        <template v-if="day">
          <div :class="['wf-date', { 'wf-date-on': day.selected }]">{{ day.date }}</div>
          <WfEventBars :rows="day.bars" />
          <template v-for="(child, i) in day.children" :key="i">
            <div v-if="child.type === 'event'" :class="['wf-event wf-event-line', { 'wf-primary': child.primary }]">{{ child.text }}</div>
            <WfPart v-else :node="child" :placement="placement" />
          </template>
        </template>
      </div>
    </template>
  </div>
</template>
