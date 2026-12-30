<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UModal from "@nuxt/ui/components/Modal.vue";
import UTabs from "@nuxt/ui/components/Tabs.vue";
import { computed, ref, useTemplateRef, watch } from "vue";
import NewForm from "./NewForm.vue";
import PasteField from "./PasteField.vue";
import SampleList from "./SampleList.vue";
import { useLastRequest } from "./useLastRequest";
import { useNarrow } from "./useNarrow";
import { newRequest } from "./useNewPrompt";
import type { NewTab } from "./useNewPrompt";

const TABS: { label: string; value: NewTab; slot: NewTab }[] = [
  { label: "新しく作る", value: "form", slot: "form" },
  { label: "サンプル", value: "sample", slot: "sample" },
  { label: "コードを貼り付け", value: "paste", slot: "paste" },
];
const DESCRIPTIONS: Record<NewTab, string> = {
  form: "名前、サイズ、枠は、後からコードで変えられます",
  sample: "新しいファイルとして開きます",
  paste: "AI が書いたコードなどを、新しいファイルとして開きます",
};

const narrow = useNarrow();
const request = useLastRequest(newRequest);
const isFile = computed(() => request.value?.target === "file");
const tab = ref<NewTab>("form");
/** 閉じきる前に開き直しても、前の入力を残さないための番号 */
const opened = ref(0);
watch(newRequest, (next) => {
  if (!next) return;
  tab.value = next.tab;
  opened.value += 1;
  focusTab();
});

const form = useTemplateRef<InstanceType<typeof NewForm>>("form");
const paste = useTemplateRef<InstanceType<typeof PasteField>>("paste");
const samples = useTemplateRef<InstanceType<typeof SampleList>>("samples");
/** 選んだらすぐ、コードを貼ったり、矢印キーでサンプルを選んだりできるようにする */
function focusTab() {
  // 欄が現れ、押したタブにフォーカスが移った後で移す。nextTick では、まだ隠れている
  setTimeout(() => {
    if (tab.value === "paste") paste.value?.focus();
    if (tab.value === "sample") samples.value?.focus();
  });
}
function onTabChange(value: string | number) {
  tab.value = value as NewTab;
  focusTab();
}
/** 部品はマウスを押したときに切り替えるため、JavaScript の click() では何も起きない。操作する AI のために受ける */
function onTabClick(event: MouseEvent) {
  const trigger = (event.target as Element).closest('[role="tab"]');
  if (!trigger || trigger.getAttribute("aria-selected") === "true") return;
  const triggers = [...trigger.parentElement!.querySelectorAll('[role="tab"]')];
  onTabChange(TABS[triggers.indexOf(trigger)].value);
}
/** 狭い画面のサンプルは、押すだけで開く */
const description = computed(() =>
  tab.value === "sample" && !narrow.value
    ? `${DESCRIPTIONS.sample}。ダブルクリックでも開けます`
    : DESCRIPTIONS[tab.value],
);
const pasted = computed(() => paste.value?.result.accepted ?? null);
</script>

<template>
  <UModal
    :open="newRequest !== null"
    :title="isFile ? '新規作成' : '画面の追加'"
    :description="description"
    :ui="{
      // タブを切り替えても大きさが変わらないよう、高さを決める。画面に収まらなければ縮み、中がスクロールする
      content: isFile ? 'max-w-4xl h-[40rem] pointer-coarse:h-[48rem]' : undefined,
      body: isFile ? 'flex min-h-0 flex-col overflow-hidden p-0 sm:p-0' : undefined,
      footer: 'justify-end',
    }"
    @update:open="(open: boolean) => !open && newRequest?.resolve(null)"
  >
    <template #body>
      <!-- 矢印キーで移るだけでは選ばない。選ぶと貼り付け欄に移り、タブを選び直せなくなるため -->
      <UTabs
        v-if="isFile"
        :key="opened"
        class="min-h-0 flex-1 gap-0"
        :model-value="tab"
        :items="TABS"
        :unmount-on-hide="false"
        activation-mode="manual"
        variant="link"
        :ui="{
          list: 'shrink-0 px-1 sm:px-3',
          indicator: 'h-0.5',
          trigger: 'pointer-coarse:min-h-11',
          content: 'min-h-0 flex-1 overflow-y-auto',
        }"
        @update:model-value="onTabChange"
        @click="onTabClick"
      >
        <template #form>
          <NewForm
            id="new-form"
            ref="form"
            class="max-w-xl p-4 sm:p-6"
            is-file
            :initial-name="request!.initialName"
            :validate="request!.validate"
            @submit="(file) => newRequest?.resolve(file)"
          />
        </template>
        <template #sample>
          <SampleList
            ref="samples"
            :narrow="narrow"
            @choose="(code) => newRequest?.resolve({ code, pasted: false })"
          />
        </template>
        <template #paste>
          <PasteField ref="paste" class="h-full p-4 sm:p-6" :project="null" />
        </template>
      </UTabs>
      <NewForm
        v-else-if="request"
        id="new-form"
        :key="opened"
        ref="form"
        :is-file="false"
        :initial-name="request.initialName"
        :validate="request.validate"
        @submit="(file) => newRequest?.resolve(file)"
      />
    </template>
    <template #footer>
      <UButton
        label="キャンセル"
        color="neutral"
        variant="outline"
        @click="newRequest?.resolve(null)"
      />
      <UButton
        v-if="tab === 'form'"
        type="submit"
        form="new-form"
        :label="isFile ? '作成' : '追加'"
        :disabled="!form?.ready"
      />
      <UButton
        v-else-if="tab === 'sample' && !narrow"
        label="開く"
        @click="samples && newRequest?.resolve({ code: samples.code, pasted: false })"
      />
      <UButton
        v-else-if="tab === 'paste'"
        label="開く"
        :disabled="pasted === null"
        @click="pasted && newRequest?.resolve({ code: pasted.code, pasted: true })"
      />
    </template>
  </UModal>
</template>
