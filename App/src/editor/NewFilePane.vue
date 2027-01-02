<script setup lang="ts">
import UButton from "@nuxt/ui/components/Button.vue";
import UTabs from "@nuxt/ui/components/Tabs.vue";
import { useMediaQuery } from "@vueuse/core";
import { computed, ref, useTemplateRef } from "vue";
import { newFileCode } from "../core/newFile";
import type { GuideKind } from "../core/guideName";
import type { StartingFile } from "../document/useDocument";
import GuideButton from "./GuideButton.vue";
import GuideDialog from "./GuideDialog.vue";
import NewForm from "./NewForm.vue";
import PasteField from "./PasteField.vue";
import SampleList from "./SampleList.vue";

/** 「新規作成」のタブの中身。ファイルを開くか、始め方を選ぶ */
const props = defineProps<{ narrow: boolean }>();
const emit = defineEmits<{ open: []; start: [file: StartingFile]; saveGuide: [kind: GuideKind] }>();

type StartTab = "form" | "sample" | "paste";
const TABS: { label: string; value: StartTab; slot: StartTab }[] = [
  { label: "新しく作る", value: "form", slot: "form" },
  { label: "サンプル", value: "sample", slot: "sample" },
  { label: "コードを貼り付け", value: "paste", slot: "paste" },
];
const tab = ref<StartTab>("form");

/** スキルが何かは説明せず、使う AI で選べるようにする */
const GUIDES: { kind: GuideKind; title: string; usage: string }[] = [
  { kind: "skill", title: "スキルを使える AI", usage: "一度追加すれば、次からは渡さずに頼めます" },
  { kind: "guide", title: "そのほかの AI、分からないとき", usage: "頼むたびに、チャットに添付します" },
];
const guideOpen = ref(false);

const form = useTemplateRef<InstanceType<typeof NewForm>>("form");
const paste = useTemplateRef<InstanceType<typeof PasteField>>("paste");
const samples = useTemplateRef<InstanceType<typeof SampleList>>("samples");
const touchScreen = useMediaQuery("(pointer: coarse)");

/** 選んだらすぐ、コードを貼ったり、矢印キーでサンプルを選んだりできるようにする */
function focusTab() {
  // 欄が現れ、押したタブにフォーカスが移った後で移す。nextTick では、まだ隠れている
  setTimeout(() => {
    if (tab.value === "paste") paste.value?.focus();
    if (tab.value === "sample") samples.value?.focus();
  });
}
function onTabChange(value: string | number) {
  tab.value = value as StartTab;
  focusTab();
}
/** 部品はマウスを押したときに切り替えるため、JavaScript の click() では何も起きない。操作する AI のために受ける */
function onTabClick(event: MouseEvent) {
  const trigger = (event.target as Element).closest('[role="tab"]');
  if (!trigger || trigger.getAttribute("aria-selected") === "true") return;
  const triggers = [...trigger.parentElement!.querySelectorAll('[role="tab"]')];
  onTabChange(TABS[triggers.indexOf(trigger)].value);
}

const pasted = computed(() => paste.value?.result.accepted ?? null);
/** 狭い画面のサンプルは、押すだけで開く */
const hasFooter = computed(() => tab.value !== "sample" || !props.narrow);

defineExpose({
  /** 「新規」を押したときに、すぐ入力できるようにする。指では、画面のキーボードが出ないように何もしない */
  focus() {
    if (touchScreen.value) return;
    if (tab.value === "form") form.value?.focus();
    else focusTab();
  },
});
</script>

<template>
  <section class="new-file" aria-label="新規作成">
    <div class="opening">
      <span>保存したファイルの続きから</span>
      <UButton color="neutral" variant="outline" label="ファイルを開く" @click="emit('open')" />
      <span v-if="!narrow" class="text-sm text-muted">ウィンドウに落としても開けます</span>
    </div>
    <!-- 矢印キーで移るだけでは選ばない。選ぶと貼り付け欄に移り、タブを選び直せなくなるため -->
    <UTabs
      class="min-h-0 flex-1 gap-0"
      :model-value="tab"
      :items="TABS"
      :unmount-on-hide="false"
      activation-mode="manual"
      variant="link"
      :ui="{
        list: 'shrink-0 px-1 md:px-0',
        indicator: 'h-0.5',
        trigger: 'pointer-coarse:min-h-11',
        content: 'min-h-0 flex-1 overflow-y-auto',
      }"
      @update:model-value="onTabChange"
      @click="onTabClick"
    >
      <template #form>
        <div class="flex max-w-xl flex-col gap-4 px-4 py-4 md:px-1">
          <p class="text-sm text-muted">名前、サイズ、枠は、後からコードで変えられます</p>
          <NewForm
            id="new-file-form"
            ref="form"
            is-file
            initial-name="無題"
            :validate="() => null"
            @submit="(file) => emit('start', { code: newFileCode(file), pasted: false })"
          />
        </div>
      </template>
      <template #sample>
        <div class="flex h-full flex-col">
          <p class="px-4 pt-4 text-sm text-muted md:px-1 md:pb-3">
            {{ narrow ? "押すと、新しいファイルとして開きます" : "選ぶと、右に表示します。ダブルクリックでも開けます" }}
          </p>
          <SampleList
            ref="samples"
            class="min-h-0 md:flex-1 md:border-t md:border-default"
            :narrow="narrow"
            @choose="(code) => emit('start', { code, pasted: false })"
          />
        </div>
      </template>
      <template #paste>
        <div class="flex h-full flex-col gap-2 px-4 py-4 md:px-1">
          <p class="text-sm text-muted">AI などが書いた本ツール用のコードを、新しいファイルとして開きます</p>
          <div class="flex flex-col gap-2 rounded-md border border-default px-3 py-2.5 text-sm">
            <div class="flex items-center justify-between gap-3">
              <p>AI に書いてもらうときは、先に{{ narrow ? "" : "、書き方の" }}説明ファイルを渡します</p>
              <UButton
                class="shrink-0"
                color="neutral"
                variant="outline"
                size="sm"
                :label="narrow ? '渡し方と保存' : 'くわしい渡し方'"
                @click="guideOpen = true"
              />
            </div>
            <!-- 狭い画面では、貼り付け欄が低くなりすぎないよう、ダイアログの中だけに置く -->
            <template v-if="!narrow">
              <div v-for="{ kind, title, usage } in GUIDES" :key="kind" class="flex items-center justify-between gap-3">
                <div>
                  <p class="font-medium">{{ title }}</p>
                  <p class="text-muted">{{ usage }}</p>
                </div>
                <GuideButton class="shrink-0" :kind="kind" @save="emit('saveGuide', $event)" />
              </div>
            </template>
          </div>
          <PasteField ref="paste" class="min-h-0 flex-1" :project="null" />
        </div>
      </template>
    </UTabs>
    <GuideDialog v-model:open="guideOpen" @save-guide="emit('saveGuide', $event)" />
    <footer v-if="hasFooter" class="footer">
      <UButton
        v-if="tab === 'form'"
        type="submit"
        form="new-file-form"
        label="作成"
        :block="narrow"
        :disabled="!form?.ready"
      />
      <UButton
        v-else-if="tab === 'sample'"
        label="開く"
        @click="samples && emit('start', { code: samples.code, pasted: false })"
      />
      <UButton
        v-else
        label="開く"
        :block="narrow"
        :disabled="pasted === null"
        @click="pasted && emit('start', { code: pasted.code, pasted: true })"
      />
    </footer>
  </section>
</template>

<style scoped>
.new-file {
  display: flex;
  flex: 1;
  flex-direction: column;
  width: 100%;
  max-width: 56rem;
  min-height: 0;
  /* 高いウィンドウで、下のボタンが入力欄から離れすぎないようにする */
  max-height: 720px;
  margin-inline: auto;
}

.opening {
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
  margin: 16px 0 8px;
  padding: 10px 16px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
}

.footer {
  display: flex;
  flex: none;
  justify-content: end;
  padding: 12px 0;
  border-top: 1px solid var(--ui-border);
}

@media (width < 768px) {
  .new-file {
    max-height: none;
  }

  .opening {
    justify-content: space-between;
    margin: 0;
    padding-block: 8px;
    border-width: 0 0 1px;
    border-radius: 0;
  }

  .footer {
    padding: 10px 16px;
  }
}
</style>
