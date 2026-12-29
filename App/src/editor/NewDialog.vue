<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UCheckbox from "@nuxt/ui/components/Checkbox.vue";
import UFormField from "@nuxt/ui/components/FormField.vue";
import UInput from "@nuxt/ui/components/Input.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import URadioGroup from "@nuxt/ui/components/RadioGroup.vue";
import USelect from "@nuxt/ui/components/Select.vue";
import { computed, nextTick, reactive, useTemplateRef, watch } from "vue";
import { SIZE_PRESETS, parseLength } from "../core/newFile";
import type { NewScreen, NewScreenSize } from "../core/newFile";
import { DEVICES } from "../core/spec";
import { useLastRequest } from "./useLastRequest";
import { newRequest } from "./useNewPrompt";

const KIND_ITEMS = [
  { label: "画面1つ", value: "screen" },
  { label: "プロジェクト", value: "project" },
];
const DEVICE_LABELS = { phone: "スマートフォン", tablet: "タブレット", desktop: "デスクトップ" };
const SIZE_ITEMS = [
  ...(Object.keys(DEVICES) as (keyof typeof DEVICES)[]).map((device) => ({
    label: `${DEVICE_LABELS[device]}（${DEVICES[device].width} × ${DEVICES[device].height}）`,
    value: device,
  })),
  { label: "指定する", value: "custom" as const },
];
const FRAME_ITEMS = [
  { label: "なし", value: "none" },
  { label: "ウィンドウ", value: "window" },
  { label: "ブラウザ", value: "browser" },
];
const PRESETS = SIZE_PRESETS.flatMap(({ sizes }) => sizes);
const presetKey = (width: number, height: number) => `${width}x${height}`;
const PRESET_ITEMS = SIZE_PRESETS.map(({ title, sizes }) => [
  { type: "label" as const, label: title },
  ...sizes.map(({ width, height, note }) => ({
    label: `${width} × ${height}${note ? `（${note}）` : ""}`,
    value: presetKey(width, height),
  })),
]);

const createForm = (name: string) => ({
  kind: "screen" as "screen" | "project",
  project: "無題",
  name,
  size: "desktop" as keyof typeof DEVICES | "custom",
  width: String(DEVICES.desktop.width),
  height: String(DEVICES.desktop.height),
  autoHeight: false,
  frame: "none" as NonNullable<NewScreen["frame"]> | "none",
});
const form = reactive(createForm(""));
watch(newRequest, (request) => request && Object.assign(form, createForm(request.initialName)));

// 小さい画面では、増えた欄がスクロールしないと見えない位置に出る
const customFields = useTemplateRef("customFields");
watch(
  () => form.size,
  async (size) => {
    if (size !== "custom") return;
    await nextTick();
    customFields.value?.scrollIntoView({ block: "nearest" });
  },
);

const request = useLastRequest(newRequest);
const isFile = computed(() => request.value?.target === "file");
const isProject = computed(() => isFile.value && form.kind === "project");

const trim = (text: string) => text.replace(/\s+/g, " ").trim();
const project = computed(() => trim(form.project));
const name = computed(() => trim(form.name));
const nameProblem = computed(() =>
  name.value === "" ? null : (newRequest.value?.validate(name.value) ?? null),
);

const width = computed(() => parseLength(form.width));
const height = computed(() => parseLength(form.height));
/** 欄の大きさと同じ候補。なければ undefined になり、選んでいない表示にする */
const preset = computed({
  get: () => {
    if (form.autoHeight) return undefined;
    const same = PRESETS.find((item) => item.width === width.value && item.height === height.value);
    return same && presetKey(same.width, same.height);
  },
  set: (key) => {
    const chosen = PRESETS.find((item) => presetKey(item.width, item.height) === key);
    if (!chosen) return;
    form.width = String(chosen.width);
    form.height = String(chosen.height);
    form.autoHeight = false;
  },
});
/** 直している途中の内容も、そのまま入れ替える */
function swapLengths() {
  [form.width, form.height] = [form.height, form.width];
}
const lengthProblem = (text: string, value: number | null) =>
  text.trim() !== "" && value === null ? "1以上の整数にしてください" : undefined;

const size = computed((): NewScreenSize | null => {
  if (form.size !== "custom") return { device: form.size };
  if (width.value === null) return null;
  if (form.autoHeight) return { width: width.value, height: null };
  return height.value === null ? null : { width: width.value, height: height.value };
});
const ready = computed(
  () =>
    name.value !== "" &&
    nameProblem.value === null &&
    size.value !== null &&
    (!isProject.value || project.value !== ""),
);

function submit() {
  if (!ready.value || !size.value) return;
  newRequest.value?.resolve({
    project: isProject.value ? project.value : null,
    screen: {
      name: name.value,
      size: size.value,
      frame: form.frame === "none" ? null : form.frame,
    },
  });
}

/** 選択ボタンとチェックボックスは Enter を無視するため、入力欄と同じように作成する */
function submitFromChoice(event: KeyboardEvent) {
  const role = (event.target as HTMLElement).getAttribute("role");
  if (role === "radio" || role === "checkbox") submit();
}

const selectAll = (event: FocusEvent) => (event.target as HTMLInputElement).select();
</script>

<template>
  <UModal
    :open="newRequest !== null"
    :title="isFile ? '新規作成' : '画面の追加'"
    description="名前、サイズ、枠は、後からコードで変えられます"
    :ui="{ footer: 'flex-wrap justify-end' }"
    @update:open="(open: boolean) => !open && newRequest?.resolve(null)"
  >
    <template #body>
      <form
        id="new-form"
        class="flex flex-col gap-5"
        @submit.prevent="submit"
        @keydown.enter="submitFromChoice"
      >
        <URadioGroup
          v-if="isFile"
          v-model="form.kind"
          legend="種類"
          orientation="horizontal"
          :ui="{ fieldset: 'gap-x-6' }"
          :items="KIND_ITEMS"
        />
        <UFormField v-if="isProject" label="プロジェクトの名前">
          <UInput v-model="form.project" class="w-full" autocomplete="off" @focus="selectAll" />
        </UFormField>
        <UFormField
          :label="isProject ? '最初の画面の名前' : '名前'"
          :error="nameProblem ?? undefined"
        >
          <UInput
            v-model="form.name"
            class="w-full"
            autocomplete="off"
            autofocus
            @focus="selectAll"
          />
        </UFormField>
        <URadioGroup v-model="form.size" legend="サイズ" :items="SIZE_ITEMS" />
        <div
          v-if="form.size === 'custom'"
          ref="customFields"
          class="flex flex-col gap-3 pl-6"
        >
          <UFormField label="よく使うサイズ">
            <USelect
              v-model="preset"
              class="w-full"
              :items="PRESET_ITEMS"
              placeholder="選んでください"
            />
          </UFormField>
          <div class="flex gap-2">
            <UFormField label="幅" class="flex-1" :error="lengthProblem(form.width, width)">
              <UInput
                v-model="form.width"
                class="w-full"
                inputmode="numeric"
                autocomplete="off"
                @focus="selectAll"
              />
            </UFormField>
            <!-- 上の余白は、見出しの分だけ下げて欄とそろえるため -->
            <UButton
              class="mt-6 self-start"
              icon="i-lucide-arrow-left-right"
              color="neutral"
              variant="ghost"
              aria-label="幅と高さを入れ替える"
              title="幅と高さを入れ替える"
              :disabled="form.autoHeight"
              @click="swapLengths"
            />
            <UFormField
              label="高さ"
              class="flex-1"
              :error="form.autoHeight ? undefined : lengthProblem(form.height, height)"
            >
              <UInput
                v-model="form.height"
                class="w-full"
                inputmode="numeric"
                autocomplete="off"
                :disabled="form.autoHeight"
                @focus="selectAll"
              />
            </UFormField>
          </div>
          <UCheckbox v-model="form.autoHeight" label="高さを中身に合わせる" />
        </div>
        <div class="flex flex-col gap-2">
          <URadioGroup
            v-model="form.frame"
            legend="枠"
            orientation="horizontal"
            :ui="{ fieldset: 'gap-x-6' }"
            :items="FRAME_ITEMS"
          />
          <p v-if="form.frame !== 'none'" class="text-sm text-muted" role="status">
            サイズは、枠の内側の大きさです
          </p>
        </div>
      </form>
    </template>
    <template #footer>
      <div v-if="isFile" class="mr-auto flex gap-1.5">
        <UButton
          label="サンプルを開く"
          color="neutral"
          variant="outline"
          @click="newRequest?.resolve('sample')"
        />
        <UButton
          label="コードを貼り付け"
          color="neutral"
          variant="outline"
          @click="newRequest?.resolve('paste')"
        />
      </div>
      <!-- 狭い画面で折り返すときも、2つを離さない -->
      <div class="flex gap-1.5">
        <UButton
          label="キャンセル"
          color="neutral"
          variant="outline"
          @click="newRequest?.resolve(null)"
        />
        <UButton type="submit" form="new-form" :label="isFile ? '作成' : '追加'" :disabled="!ready" />
      </div>
    </template>
  </UModal>
</template>
