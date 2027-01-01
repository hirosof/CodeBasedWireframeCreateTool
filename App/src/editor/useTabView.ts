import { computed, shallowRef, watch } from "vue";
import type { Ref } from "vue";
import type { Screen } from "../core/model";
import { switchTabs } from "../core/switchTabs";
import type { ChosenTabs } from "../core/switchTabs";
import type { Revision } from "../document/useDocument";

/**
 * プレビューで押して選んだタブ。コードは書き換えず、画面（entry）ごとに覚える。
 * ファイル（file）ごとにも覚え、別の内容に入れ替わると、コードどおりの表示に戻す。
 */
export function useTabView(
  screen: Readonly<Ref<Screen | null>>,
  file: Readonly<Ref<Revision>>,
  entry: Readonly<Ref<unknown>>,
) {
  const chosen = shallowRef<ReadonlyMap<unknown, ChosenTabs>>(new Map());
  const others = new WeakMap<Revision, ReadonlyMap<unknown, ChosenTabs>>();
  const current = computed((): ChosenTabs => chosen.value.get(entry.value) ?? new Map());
  const view = computed(() => screen.value && switchTabs(screen.value, current.value));

  const keep = (tabs: ChosenTabs) => (chosen.value = new Map(chosen.value).set(entry.value, tabs));

  watch(
    file,
    (now, before) => {
      others.set(before, chosen.value);
      chosen.value = others.get(now) ?? new Map();
    },
    { flush: "sync" },
  );
  // コードを元の形に戻したとき、前に選んだタブへ勝手に切り替わらないよう、なくなったものは忘れる
  watch(view, (shown) => {
    if (!shown) return;
    const left = [...current.value].filter(([key]) => shown.keys.includes(key));
    if (left.length < current.value.size) keep(new Map(left));
  });

  return {
    /** 選んだタブを表示する画面 */
    shown: computed(() => view.value?.screen ?? null),
    choose: (key: string, index: number) => keep(new Map(current.value).set(key, index)),
  };
}
