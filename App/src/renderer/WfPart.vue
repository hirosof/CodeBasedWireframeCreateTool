<script setup lang="ts">
import { computed } from "vue";
import type { WfNode } from "../core/model";
import { bindPart } from "./parts";
import { gridStyle, layoutStyle, sizeStyle } from "./style";
import type { Placement } from "./style";
import WfCalendar from "./WfCalendar.vue";
import WfChildren from "./WfChildren.vue";
import WfField from "./WfField.vue";
import WfList from "./WfList.vue";
import WfMenu from "./WfMenu.vue";
import WfTable from "./WfTable.vue";
import WfTimetable from "./WfTimetable.vue";

const props = defineProps<{ node: WfNode; placement: Placement }>();
const size = computed(() => sizeStyle(props.node, props.placement));
/** 選んでいるタブの中身 */
const panel = computed(() =>
  props.node.type === "tabs" ? (props.node.panels?.[props.node.selected ?? -1] ?? null) : null,
);
/** 高さが決まっている box の形では、空のタブでも中身の枠を残す */
const emptyFrame = computed(() => {
  const { node } = props;
  return (
    node.type === "tabs" &&
    node.variant === "box" &&
    node.height.kind !== "auto" &&
    node.panels !== null &&
    node.selected !== null &&
    panel.value === null
  );
});
</script>

<template>
  <!-- 余白や枠線が比率の計算に混ざらないよう、サイズは外枠が受け持つ -->
  <div :ref="(element) => bindPart(element, node)" :class="['wf-cell', { 'wf-divider': node.type === 'divider' }]" :style="size">
    <div v-if="node.slot !== undefined" class="wf-slot">差し込み口{{ node.slot && `：${node.slot}` }}</div>

    <div v-else-if="node.type === 'box'" :class="['wf-box', { 'wf-box-group': node.titleOnBorder }]">
      <div v-if="node.titleOnBorder" :class="['wf-group-title', `wf-group-title-${node.titleAlign}`]">
        <div>{{ node.title }}</div>
      </div>
      <div
        v-else-if="node.title"
        :class="[
          'wf-box-title',
          `wf-box-title-${node.titleAlign}`,
          { 'wf-box-title-closed': node.open === false },
        ]"
      >
        <div>{{ node.title }}</div>
        <div v-if="node.open !== null">{{ node.open ? "▾" : "▸" }}</div>
      </div>
      <div v-if="node.open !== false" class="wf-box-body" :style="layoutStyle(node)">
        <WfChildren :nodes="node.children" :placement="{ direction: 'column', align: node.align, gap: node.gap }" />
      </div>
    </div>

    <div v-else-if="node.type === 'grid'" class="wf-grid" :style="gridStyle(node)">
      <WfChildren :nodes="node.children" :placement="{ direction: 'grid', align: 'stretch' }" />
    </div>

    <div v-else-if="'children' in node" :class="`wf-${node.direction}`" :style="layoutStyle(node)">
      <WfChildren :nodes="node.children" :placement="{ direction: node.direction, align: node.align, gap: node.gap }" />
    </div>

    <div
      v-else-if="node.type === 'heading'"
      :class="['wf-heading', `wf-heading-${node.level}`]"
      :style="{ textAlign: node.textAlign }"
    >
      {{ node.text }}
    </div>

    <div
      v-else-if="node.type === 'text' || node.type === 'link'"
      :class="[`wf-${node.type}`, { 'wf-note': node.note }]"
      :style="{ textAlign: node.textAlign }"
    >
      {{ node.text }}
    </div>

    <WfField
      v-else-if="node.type === 'input' || node.type === 'textarea' || node.type === 'select'"
      :node="node"
    />

    <div v-else-if="node.type === 'checkbox' || node.type === 'radio'" :class="['wf-check', { 'wf-disabled': node.disabled }]">
      <div :class="['wf-mark', `wf-mark-${node.type}`, { 'wf-mark-on': node.checked }]"></div>
      <div>{{ node.text }}</div>
    </div>

    <div v-else-if="node.type === 'switch'" :class="['wf-check', { 'wf-disabled': node.disabled }]">
      <div :class="['wf-switch', { 'wf-switch-on': node.checked }]"></div>
      <div>{{ node.text }}</div>
    </div>

    <div v-else-if="node.type === 'slider'" :class="['wf-field', `wf-field-${node.direction}`]">
      <div v-if="node.label" class="wf-label">{{ node.label }}</div>
      <div
        :class="[
          `wf-slider wf-slider-${node.direction}`,
          { 'wf-slider-fixed': node.height.kind === 'px', 'wf-disabled': node.disabled },
        ]"
      >
        <div class="wf-slider-on" :style="{ flex: `${node.position} 0 0px` }"></div>
        <div class="wf-slider-thumb"></div>
        <div class="wf-slider-off" :style="{ flex: `${100 - node.position} 0 0px` }"></div>
      </div>
    </div>

    <div v-else-if="node.type === 'progress'" class="wf-field">
      <div v-if="node.label" class="wf-label">{{ node.label }}</div>
      <div :class="['wf-progress', { 'wf-progress-sized': node.height.kind !== 'auto' }]">
        <div :style="{ width: `${node.percent}%` }"></div>
      </div>
    </div>

    <div
      v-else-if="node.type === 'button' || node.type === 'badge'"
      :class="[`wf-${node.type}`, { 'wf-primary': node.primary, 'wf-disabled': node.disabled }]"
    ><!-- ボタンでは空白をそのまま表示するため、前後に空白を入れない -->{{ node.text }}</div>

    <div
      v-else-if="node.type === 'image'"
      :class="['wf-image', { 'wf-image-auto': node.height.kind === 'auto' }]"
    >
      <div v-if="node.text" class="wf-image-text">{{ node.text }}</div>
    </div>

    <WfList v-else-if="node.type === 'list'" :list="node" />

    <WfMenu v-else-if="node.type === 'menu'" :menu="node" />

    <div v-else-if="node.type === 'tabs'" class="wf-tabs-area">
      <div :class="['wf-tabs', `wf-tabs-${node.variant}`, { 'wf-tabs-switch': node.viewKey, 'wf-tabs-only': !node.panels }]">
        <div
          v-for="(item, i) in node.items"
          :key="i"
          :class="['wf-choice', { 'wf-choice-on': i === node.selected }]"
        >
          {{ item }}
        </div>
      </div>
      <div
        v-if="panel"
        :key="node.selected ?? -1"
        :class="['wf-tab-body', { 'wf-tab-body-box': node.variant === 'box' }]"
        :style="layoutStyle(panel)"
      >
        <WfChildren :nodes="panel.children" :placement="{ direction: 'column', align: panel.align, gap: panel.gap }" />
      </div>
      <div v-else-if="emptyFrame" class="wf-tab-body wf-tab-body-box"></div>
    </div>

    <WfTable v-else-if="node.type === 'table'" :node="node" />

    <WfCalendar v-else-if="node.type === 'calendar'" :node="node" />

    <WfTimetable v-else-if="node.type === 'timetable'" :node="node" />

  </div>
</template>
