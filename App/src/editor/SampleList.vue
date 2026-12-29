<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import { computed, nextTick, shallowRef, useId, useTemplateRef } from "vue";
import { SAMPLES, isProjectSample } from "../core/samples";
import SamplePreview from "./SamplePreview.vue";

/** narrow なら一覧だけを出し、押すとすぐ開く。広ければ、選んで中身を見てから開く */
defineProps<{ narrow: boolean }>();
const emit = defineEmits<{ choose: [code: string] }>();

const GROUPS = [
  { title: "1画面", samples: SAMPLES.filter((sample) => !isProjectSample(sample)) },
  { title: "プロジェクト", samples: SAMPLES.filter(isProjectSample) },
];
/** 表示する順 */
const ORDER = GROUPS.flatMap(({ samples }) => samples);

const selected = shallowRef(ORDER[0]);
const id = useId();
const optionId = (title: string) => `${id}-${ORDER.findIndex((sample) => sample.title === title)}`;

const list = useTemplateRef("list");
async function move(step: number) {
  const next = ORDER[ORDER.indexOf(selected.value) + step];
  if (!next) return;
  selected.value = next;
  await nextTick();
  list.value?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
}

defineExpose({ code: computed(() => selected.value.code), focus: () => list.value?.focus() });
</script>

<template>
  <div v-if="narrow" class="flex flex-col gap-5 p-4">
    <section v-for="{ title: group, samples } in GROUPS" :key="group">
      <h3 class="mb-2 text-sm font-medium">{{ group }}</h3>
      <ul class="flex flex-col gap-2">
        <li v-for="{ title, description, code } in samples" :key="title">
          <UButton
            block
            color="neutral"
            variant="outline"
            class="flex-col items-start gap-0.5 px-3 py-2 text-left"
            @click="emit('choose', code)"
          >
            <span>{{ title }}</span>
            <span class="font-normal text-muted">{{ description }}</span>
          </UButton>
        </li>
      </ul>
    </section>
  </div>
  <div v-else class="flex h-full">
    <div
      ref="list"
      class="flex w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r border-default p-4 outline-primary focus-visible:outline-2 focus-visible:-outline-offset-2"
      role="listbox"
      aria-label="サンプル"
      :aria-activedescendant="optionId(selected.title)"
      tabindex="0"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="emit('choose', selected.code)"
    >
      <div
        v-for="({ title: group, samples }, i) in GROUPS"
        :key="group"
        role="group"
        :aria-labelledby="`${id}-group-${i}`"
      >
        <div :id="`${id}-group-${i}`" class="mb-1 px-2 text-sm font-medium text-muted">
          {{ group }}
        </div>
        <div
          v-for="sample in samples"
          :id="optionId(sample.title)"
          :key="sample.title"
          :class="[
            'flex cursor-default items-center rounded-md px-2 py-1.5 text-sm select-none pointer-coarse:min-h-11',
            sample === selected ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-elevated',
          ]"
          role="option"
          :aria-selected="sample === selected"
          @click="selected = sample"
          @dblclick="emit('choose', sample.code)"
        >
          {{ sample.title }}
        </div>
      </div>
    </div>
    <SamplePreview :key="selected.title" class="flex-1 p-4" :sample="selected" />
  </div>
</template>
