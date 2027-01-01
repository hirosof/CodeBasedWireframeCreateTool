<script setup lang="ts">
import { computed } from "vue";
import type { CSSProperties } from "vue";
import type { TimetableEvent, TimetableNode } from "../core/model";
import { commonUnit, DEFAULT_HOUR_HEIGHT, formatTime } from "../core/schedule";
import { EVENT_GAP } from "./guides";
import { bindPart } from "./parts";
import WfEventBars from "./WfEventBars.vue";

const props = defineProps<{ node: TimetableNode }>();

const columns = computed(() => ({
  gridTemplateColumns: `48px repeat(${Math.max(props.node.lanes.length, 1)}, minmax(0, 1fr))`,
}));
const total = computed(() => props.node.to - props.node.from);
/** 行の長さ（分）。予定の始まりと終わりが、行の境目に来る */
const unit = computed(() =>
  commonUnit([total.value, ...props.node.lanes.flatMap(({ events }) => events.flatMap(({ from, to }) => [from - props.node.from, to - props.node.from]))]),
);
/**
 * 行を同じ高さの格子にする。auto では、文字が一番収まりにくい予定に合わせて、全部の行が同じだけ高くなる。
 * 数値では、格子の高さが決まっているため、予定の文字では変わらない
 */
const bodyStyle = computed((): CSSProperties => {
  const { hourHeight } = props.node;
  return {
    ...columns.value,
    gridTemplateRows: `repeat(${total.value / unit.value}, minmax(0, 1fr))`,
    height: hourHeight === "auto" ? undefined : `${(total.value * hourHeight) / 60}px`,
  };
});
const hasTitle = computed(() => props.node.lanes.some(({ title }) => title !== ""));
const hasAllDay = computed(() => props.node.lanes.some(({ bars, allDay }) => bars.length + allDay.length > 0));

/** 割合の端数が切り捨てられ、画像で線が1px上にずれるのを防ぐため、わずかに足す */
const topOf = (time: number) => `calc(${((time - props.node.from) * 100) / total.value}% + 0.02px)`;
const lineOf = (time: number) => (time - props.node.from) / unit.value + 1;
/** 表示する範囲の中の、ちょうどの時刻 */
const hours = computed(() => {
  const { from, to } = props.node;
  const first = Math.ceil(from / 60) * 60;
  return Array.from({ length: Math.ceil((to - first) / 60) }, (_, i) => first + i * 60);
});

/** 1時間の線の間に引く点線の時刻 */
const steps = computed(() => {
  const { from, to, lineStep } = props.node;
  if (lineStep === null) return [];
  const first = Math.floor(from / lineStep) + 1;
  return Array.from({ length: Math.ceil(to / lineStep) - first }, (_, i) => (first + i) * lineStep).filter((time) => time % 60 !== 0);
});

/** 列の左の線（1px）と、隣の予定から離して置く */
const eventStyle = ({ from, to, index, count }: TimetableEvent, lane: number): CSSProperties => ({
  gridArea: `${lineOf(from)} / ${lane + 2} / ${lineOf(to)}`,
  margin: `1px 0 ${EVENT_GAP - 1}px calc((100% - 1px) * ${index / count} + 3px)`,
  width: `calc((100% - 1px) / ${count} - 4px)`,
});
</script>

<template>
  <div>
    <div class="wf-timetable">
      <div v-if="hasTitle" class="wf-timetable-row wf-lane-titles" :style="columns">
        <div></div>
        <div v-for="(lane, i) in node.lanes" :key="i" class="wf-lane">{{ lane.title }}</div>
      </div>
      <div v-if="hasAllDay" class="wf-timetable-row" :style="columns">
        <div class="wf-hour wf-hour-all">終日</div>
        <div v-for="(lane, i) in node.lanes" :key="i" class="wf-lane wf-lane-all">
          <WfEventBars :rows="lane.bars" />
          <div
            v-for="(event, e) in lane.allDay"
            :key="e"
            :class="['wf-event wf-event-line', { 'wf-primary': event.primary }]"
          >{{ event.text }}</div>
        </div>
      </div>
      <div class="wf-timetable-row wf-timetable-body" :style="bodyStyle">
        <div v-if="node.hourHeight === 'auto'" class="wf-hours" :style="{ height: `${(total * DEFAULT_HOUR_HEIGHT) / 60}px` }"></div>
        <div class="wf-hours">
          <div v-for="hour in hours" :key="hour" class="wf-hour" :style="{ top: topOf(hour) }">{{ formatTime(hour) }}</div>
        </div>
        <div v-for="hour in hours.filter((time) => time > node.from)" :key="hour" class="wf-hour-line" :style="{ top: topOf(hour) }"></div>
        <div v-for="time in steps" :key="time" class="wf-step-line" :style="{ top: topOf(time) }"></div>
        <!-- 予定を格子に直接置き、どの列の予定でも行が高くなるようにする -->
        <template v-for="(lane, i) in node.lanes" :key="i">
          <div class="wf-lane" :style="{ gridArea: `1 / ${i + 2} / -1` }"></div>
          <div
            v-for="(event, e) in lane.events"
            :key="e"
            :ref="(element) => bindPart(element, { type: 'event', span: event.span, slotted: event.slotted, minutes: event.to - event.from })"
            :class="['wf-event wf-event-timed', { 'wf-primary': event.primary, 'wf-cut-start': event.cutStart, 'wf-cut-end': event.cutEnd }]"
            :style="eventStyle(event, i)"
          >{{ event.text }}</div>
        </template>
      </div>
    </div>
  </div>
</template>
