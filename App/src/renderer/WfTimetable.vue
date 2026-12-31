<script setup lang="ts">
import { computed } from "vue";
import type { CSSProperties } from "vue";
import type { TimetableEvent, TimetableNode } from "../core/model";
import { formatTime } from "../core/schedule";

const props = defineProps<{ node: TimetableNode }>();

const columns = computed(() => ({
  gridTemplateColumns: `48px repeat(${Math.max(props.node.lanes.length, 1)}, minmax(0, 1fr))`,
}));
const hasTitle = computed(() => props.node.lanes.some(({ title }) => title !== ""));
const hasAllDay = computed(() => props.node.lanes.some(({ allDay }) => allDay.length > 0));

const toPx = (minutes: number) => (minutes * props.node.hourHeight) / 60;
const topOf = (minutes: number) => toPx(minutes - props.node.from);
/** 表示する範囲の中の、ちょうどの時刻 */
const hours = computed(() => {
  const { from, to } = props.node;
  const first = Math.ceil(from / 60) * 60;
  return Array.from({ length: Math.ceil((to - first) / 60) }, (_, i) => first + i * 60);
});

/** 線と、隣の予定から離して置く */
const eventStyle = ({ from, to, index, count }: TimetableEvent): CSSProperties => ({
  top: `${topOf(from) + 1}px`,
  height: `${Math.max(toPx(to - from) - 3, 1)}px`,
  left: `calc(${(index * 100) / count}% + 2px)`,
  width: `calc(${100 / count}% - 4px)`,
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
          <div
            v-for="(event, e) in lane.allDay"
            :key="e"
            :class="['wf-event wf-event-line', { 'wf-primary': event.primary }]"
          >{{ event.text }}</div>
        </div>
      </div>
      <div class="wf-timetable-row wf-timetable-body" :style="{ ...columns, height: `${toPx(node.to - node.from)}px` }">
        <div class="wf-hours">
          <div v-for="hour in hours" :key="hour" class="wf-hour" :style="{ top: `${topOf(hour)}px` }">{{ formatTime(hour) }}</div>
        </div>
        <div v-for="hour in hours.filter((time) => time > node.from)" :key="hour" class="wf-hour-line" :style="{ top: `${topOf(hour)}px` }"></div>
        <div v-for="(lane, i) in node.lanes" :key="i" class="wf-lane">
          <div
            v-for="(event, e) in lane.events"
            :key="e"
            :class="['wf-event wf-event-timed', { 'wf-primary': event.primary }]"
            :style="eventStyle(event)"
          >{{ event.text }}</div>
        </div>
      </div>
    </div>
  </div>
</template>
