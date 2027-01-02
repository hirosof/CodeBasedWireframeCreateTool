<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UCheckbox from "@nuxt/ui/components/Checkbox.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import URadioGroup from "@nuxt/ui/components/RadioGroup.vue";
import { computed, ref, watch } from "vue";
import { planImages } from "../core/images";
import type { ImagePlan, ImageSource } from "../core/images";
import { checkState, listBlocks } from "./checkGroups";
import PngBackgroundFields from "./PngBackgroundFields.vue";
import PngSample from "./PngSample.vue";
import { KIND_LABELS } from "./useEntryActions";
import type { PngBackground, PngFill, PngScale, PngText } from "./useSettings";

export interface PngStyle {
  dark: boolean;
  /** 背景を透明にするときの塗り。透明にしないなら null */
  clear: PngFill | null;
  scale: number;
}

/** 書き出す画像 */
export interface PngImages {
  images: ImagePlan[];
  /** 複数枚を ZIP にまとめるときの名前。1枚だけの PNG なら null */
  zipName: string | null;
}

/** 選べる画面か共通部品の1つ */
interface PngChoice {
  id: number;
  name: string;
  source: ImageSource;
}

/** 選べる状態の1つ。dialog なしか、dialog を表示した状態 */
interface PngState {
  name: string;
  image: ImagePlan;
}

/** 書き出す範囲の1つ */
export type PngScope =
  | (PngImages & {
      label: string;
      /** 範囲の補足。画面の名前や枚数 */
      note: string;
      /** XML が壊れているために除く画面の名前 */
      skipped: string[];
    })
  /** 一覧から選ぶ範囲。zipName は、複数枚になったときに使う */
  | { label: string; choices: PngChoice[]; zipName: string }
  | { label: string; states: PngState[]; zipName: string };

const props = defineProps<{
  /** 最初のものを初期値にする */
  scopes: PngScope[];
  /** 最初に選んでおく背景と、透明のときの文字の色と塗り */
  initialBackground: PngBackground;
  initialText: PngText;
  initialFill: PngFill;
  /** 最初に選んでおく解像度 */
  initialScale: PngScale;
  /** プレビューを暗く表示しているか */
  previewDark: boolean;
  /** 画像を作って保存する。保存したら true */
  save: (target: PngImages, style: PngStyle) => Promise<boolean>;
  copy: (image: ImagePlan, style: PngStyle) => Promise<void>;
  /** 画像を作るだけで、保存しない。見本に使う */
  create: (image: ImagePlan, style: PngStyle) => Promise<Blob>;
}>();
const open = defineModel<boolean>("open", { required: true });

const SCALE_ITEMS = [
  { label: "等倍", value: "1" },
  { label: "2倍", value: "2" },
];
const scopeIndex = ref("0");
const background = ref<PngBackground>("light");
const text = ref<PngText>("black");
const fill = ref<PngFill>("faint");
const scale = ref<PngScale>("2");
const dark = computed(() => {
  if (background.value === "match") return props.previewDark;
  return background.value === "clear" ? text.value === "white" : background.value === "dark";
});
const style = computed(
  (): PngStyle => ({
    dark: dark.value,
    clear: background.value === "clear" ? fill.value : null,
    scale: Number(scale.value),
  }),
);
const chosen = ref<ReadonlySet<number>>(new Set());
/** 選んだ状態の番号 */
const chosenStates = ref<ReadonlySet<number>>(new Set());
const states = computed(() => props.scopes.flatMap((item) => ("states" in item ? item.states : [])));
const statesState = computed(() => checkState(chosenStates.value.size, states.value.length));
/** 一覧と同じ順に並べる */
const choices = computed(() => {
  const items = props.scopes.flatMap((item) => ("choices" in item ? item.choices : []));
  return (["screen", "component"] as const).flatMap((kind) =>
    listBlocks(
      items.filter(({ source }) => source.kind === kind).map((item) => ({ ...item, folder: item.source.folder })),
    ).flatMap((block) => block.items),
  );
});
const chosenImages = computed(() =>
  planImages(choices.value.filter(({ id }) => chosen.value.has(id)).map(({ source }) => source)),
);

/** 一覧で選んだ画像。一覧のない範囲なら null */
function listChosen(item: PngScope): ImagePlan[] | null {
  if ("choices" in item) return chosenImages.value;
  // 番号の付いたファイル名が、選び方で変わらないよう、名前を決めた後の画像から選ぶ
  return "states" in item ? item.states.filter((_, i) => chosenStates.value.has(i)).map(({ image }) => image) : null;
}
const scopeItems = computed(() =>
  props.scopes.map((item, i) => ({
    label: item.label,
    description: "note" in item ? item.note : `${listChosen(item)?.length}枚`,
    value: String(i),
  })),
);
const scope = computed(() => props.scopes[Number(scopeIndex.value)] ?? props.scopes[0]);
const target = computed(() => {
  const { value: item } = scope;
  if ("images" in item) return item;
  const images = listChosen(item) ?? [];
  return { images, zipName: images.length > 1 ? item.zipName : null, skipped: [] };
});

/** まとめて選ぶチェックに要るもの */
function summarize(items: readonly PngChoice[]) {
  const usable = items.filter(({ source }) => source.screen).map(({ id }) => id);
  return { usable, state: checkState(usable.filter((id) => chosen.value.has(id)).length, usable.length) };
}
const groups = computed(() =>
  (["screen", "component"] as const)
    .map((kind) => {
      const items = choices.value
        .filter(({ source }) => source.kind === kind)
        .map((item) => ({ ...item, count: planImages([item.source]).length }));
      const blocks = listBlocks(items).map((block) => ({ ...block, ...summarize(block.items) }));
      return { kind, blocks, ...summarize(items) };
    })
    .filter(({ blocks }) => blocks.length > 0),
);

function change(before: ReadonlySet<number>, ids: Iterable<number>, value: boolean | "indeterminate") {
  const next = new Set(before);
  for (const id of ids) {
    if (value === true) next.add(id);
    else next.delete(id);
  }
  return next;
}
function choose(ids: readonly number[], value: boolean | "indeterminate") {
  chosen.value = change(chosen.value, ids, value);
}
function chooseStates(ids: Iterable<number>, value: boolean | "indeterminate") {
  chosenStates.value = change(chosenStates.value, ids, value);
}

// 前回の選択に気づかず、意図しない画像を作るのを防ぐ
function reset(value: boolean) {
  if (!value) return;
  scopeIndex.value = "0";
  chosen.value = new Set(
    choices.value.filter(({ source }) => source.kind === "screen" && source.screen).map(({ id }) => id),
  );
  chosenStates.value = new Set(states.value.keys());
  background.value = props.initialBackground;
  text.value = props.initialText;
  fill.value = props.initialFill;
  scale.value = props.initialScale;
}
// 最初に開いたときは、開いた状態で作られる
watch(open, reset, { immediate: true });

const running = ref<"save" | "copy" | null>(null);
async function run(kind: "save" | "copy") {
  if (running.value) return;
  running.value = kind;
  try {
    if (kind === "copy") await props.copy(target.value.images[0], style.value);
    // 保存先の選択を取り消したときは、開いたままにする
    else if (await props.save(target.value, style.value)) open.value = false;
  } finally {
    running.value = null;
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="PNG に書き出す"
    description="プレビューと同じ見た目の画像を作ります"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <div class="flex flex-col gap-6">
        <URadioGroup v-model="scopeIndex" legend="範囲" :items="scopeItems" />
        <div
          v-if="'states' in scope"
          class="-mt-3 flex max-h-60 flex-col gap-2 overflow-y-auto rounded border border-default px-3 py-3"
          role="group"
          aria-label="書き出す状態"
        >
          <UCheckbox
            label="すべて"
            :model-value="statesState"
            @update:model-value="(value) => chooseStates(states.keys(), value)"
          />
          <UCheckbox
            v-for="(state, i) in states"
            :key="i"
            class="ml-6"
            :label="state.name"
            :model-value="chosenStates.has(i)"
            :ui="{ wrapper: 'min-w-0', label: 'break-words font-normal' }"
            @update:model-value="(value) => chooseStates([i], value)"
          />
        </div>
        <div
          v-if="'choices' in scope"
          class="-mt-3 flex max-h-60 flex-col gap-4 overflow-y-auto rounded border border-default px-3 py-3"
          role="group"
          aria-label="書き出す画面と共通部品"
        >
          <div v-for="group in groups" :key="group.kind" class="flex flex-col gap-2">
            <UCheckbox
              :label="KIND_LABELS[group.kind]"
              :model-value="group.state"
              :disabled="group.usable.length === 0"
              @update:model-value="(value) => choose(group.usable, value)"
            />
            <div
              v-for="block in group.blocks"
              :key="block.name"
              class="ml-6 flex flex-col gap-2"
              :role="block.name === '' ? undefined : 'group'"
              :aria-label="block.name || undefined"
            >
              <UCheckbox
                v-if="block.name !== ''"
                :label="block.name"
                :model-value="block.state"
                :disabled="block.usable.length === 0"
                :ui="{ label: 'break-words', wrapper: 'min-w-0' }"
                @update:model-value="(value) => choose(block.usable, value)"
              />
              <UCheckbox
                v-for="item in block.items"
                :key="item.id"
                :class="{ 'ml-6': block.name !== '' }"
                :model-value="chosen.has(item.id)"
                :disabled="item.source.screen === null"
                :description="item.source.screen === null ? 'XML に誤りがあるため、書き出せません' : undefined"
                :ui="{ wrapper: 'min-w-0 flex-1', label: 'flex gap-2 font-normal' }"
                @update:model-value="(value) => choose([item.id], value)"
              >
                <template #label>
                  <span class="min-w-0 flex-1 break-words">{{ item.name }}</span>
                  <span v-if="item.source.screen" class="text-muted">{{ item.count }}枚</span>
                </template>
              </UCheckbox>
            </div>
          </div>
        </div>
        <PngBackgroundFields
          v-model:background="background"
          v-model:text="text"
          v-model:fill="fill"
          :match-note="`（今は${previewDark ? '暗い' : '白'}）`"
        >
          <PngSample
            v-if="target.images.length > 0"
            :image="target.images[0]"
            :image-style="style"
            :several="target.images.length > 1"
            :create="create"
          />
        </PngBackgroundFields>
        <URadioGroup
          v-model="scale"
          legend="解像度"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="SCALE_ITEMS"
        />
        <div>
          <div id="png-images" class="text-sm font-medium">書き出す画像</div>
          <p v-if="target.zipName !== null && target.images.length > 0" class="mt-1 text-sm text-muted">
            1つの ZIP ファイルにまとめます
          </p>
          <ul
            v-if="target.images.length > 0"
            class="mt-1 max-h-40 overflow-y-auto rounded border border-default px-3 py-2 text-sm"
            aria-labelledby="png-images"
            tabindex="0"
          >
            <li v-for="{ fileName } in target.images" :key="fileName" class="break-words">
              {{ fileName }}
            </li>
          </ul>
          <div v-if="target.skipped.length > 0" class="mt-2 text-sm text-error" role="alert">
            <p>XML に誤りがあるため、書き出せない画面</p>
            <ul class="max-h-24 list-disc overflow-y-auto pl-5">
              <li v-for="(name, i) in target.skipped" :key="i" class="break-words">{{ name }}</li>
            </ul>
          </div>
        </div>
      </div>
    </template>
    <template #footer>
      <UButton
        class="mr-auto"
        label="画像をコピー"
        icon="i-lucide-copy"
        color="neutral"
        variant="outline"
        :disabled="target.zipName !== null || target.images.length === 0"
        :loading="running === 'copy'"
        @click="run('copy')"
      />
      <UButton
        label="書き出す"
        :disabled="target.images.length === 0"
        :loading="running === 'save'"
        @click="run('save')"
      />
      <UButton label="キャンセル" color="neutral" variant="outline" @click="open = false" />
    </template>
  </UModal>
</template>
