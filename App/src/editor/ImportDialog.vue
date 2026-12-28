<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UCheckbox from "@nuxt/ui/components/Checkbox.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import { computed, ref, shallowRef, watch } from "vue";
import { countAdded, planImport } from "../core/importEntries";
import type { ImportItem } from "../core/importEntries";
import { KIND_LABELS } from "./useEntryActions";
import { importRequest } from "./useImportPrompt";

const TITLES = {
  screen: "画面を取り込む",
  component: "共通部品を取り込む",
  both: "取り込むものを選ぶ",
};

/** 閉じる途中で表示が変わらないよう、次に開くまで残す */
const request = shallowRef(importRequest.value);
const selected = ref<ReadonlySet<number>>(new Set());
watch(importRequest, (next) => {
  if (!next) return;
  request.value = next;
  // 貼ったものは、ほぼ使うつもりのもの。ファイルからは、一部だけを取り出すことが多い
  selected.value = new Set(next.fileName === null ? next.entries.map(({ id }) => id) : []);
});

const plan = computed(() =>
  request.value ? planImport(request.value.project, request.value.entries, selected.value) : [],
);
const kind = computed(() => request.value?.kind ?? "both");
const groups = computed(() =>
  (["screen", "component"] as const)
    .filter((own) => kind.value === "both" || kind.value === own)
    .map((own) => {
      const items = plan.value.filter((item) => item.kind === own);
      const count = items.filter(({ included }) => included).length;
      const state: boolean | "indeterminate" = count === 0 ? false : count === items.length || "indeterminate";
      return {
        kind: own,
        label: KIND_LABELS[own],
        items,
        ids: items.map(({ id }) => id),
        state,
        /** すべてほかの項目に使われていて、外せないか */
        locked: items.every(({ usedBy }) => usedBy !== null),
      };
    })
    .filter(({ items }) => items.length > 0),
);
/** 画面だけを選ぶときに、一緒に取り込む共通部品 */
const companions = computed(() =>
  kind.value === "screen" ? plan.value.filter((item) => item.kind === "component" && item.included) : [],
);

function select(ids: readonly number[], value: boolean | "indeterminate") {
  const next = new Set(selected.value);
  for (const id of ids) {
    if (value === true) next.add(id);
    else next.delete(id);
  }
  selected.value = next;
}

const nameOf = (item: ImportItem) => item.name || "名前なし";
function noteOf({ included, name, usedBy, newName, existing }: ImportItem): string {
  if (!included) return "";
  return [
    usedBy !== null && kind.value !== "screen" ? `「${usedBy}」で使用` : "",
    existing === null ? "" : `同じものがあるため、今ある${existing === name ? "もの" : `「${existing}」`}を使う`,
    newName === null ? "" : `「${newName}」にして追加`,
  ]
    .filter((note) => note !== "")
    .join("。");
}
const added = computed(() => countAdded(plan.value));
</script>

<template>
  <UModal
    :open="importRequest !== null"
    :title="TITLES[kind]"
    :description="request?.fileName ?? '貼ったコードから、今のプロジェクトに追加します'"
    :ui="{ footer: 'justify-end', description: 'break-words' }"
    @update:open="(open: boolean) => !open && importRequest?.resolve(null)"
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <section v-for="group in groups" :key="group.kind" :aria-label="group.label">
          <UCheckbox
            class="mb-2"
            :label="kind === 'both' ? group.label : 'すべて選ぶ'"
            :model-value="group.state"
            :disabled="group.locked"
            @update:model-value="(value) => select(group.ids, value)"
          />
          <ul class="ml-6 flex flex-col gap-2">
            <li v-for="item in group.items" :key="item.id">
              <UCheckbox
                :label="nameOf(item)"
                :description="noteOf(item) || undefined"
                :model-value="item.included"
                :disabled="item.usedBy !== null"
                :ui="{ label: 'break-words font-normal', wrapper: 'min-w-0' }"
                @update:model-value="(value) => select([item.id], value)"
              />
            </li>
          </ul>
        </section>
        <section v-if="companions.length > 0" aria-labelledby="import-companions">
          <h3 id="import-companions" class="mb-2 text-sm font-medium text-muted">一緒に取り込む共通部品</h3>
          <ul class="flex flex-col gap-1 text-sm">
            <li v-for="item in companions" :key="item.id" class="break-words">
              {{ nameOf(item) }}
              <span v-if="noteOf(item)" class="text-muted">（{{ noteOf(item) }}）</span>
            </li>
          </ul>
        </section>
      </div>
    </template>
    <template #footer>
      <UButton label="キャンセル" color="neutral" variant="outline" @click="importRequest?.resolve(null)" />
      <UButton
        :label="added === 0 ? '取り込む' : `${added}${added < 10 ? 'つ' : '個'}取り込む`"
        :disabled="added === 0"
        @click="importRequest?.resolve(selected)"
      />
    </template>
  </UModal>
</template>
