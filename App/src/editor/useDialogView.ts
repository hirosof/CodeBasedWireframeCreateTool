import { computed, ref, watch } from "vue";
import type { Ref } from "vue";
import { followSelection, listDialogs } from "../core/dialogs";
import type { DialogView } from "../core/dialogs";
import type { Screen } from "../core/model";

/** dialog を表示しない */
export const NO_DIALOG = -1;

/**
 * プレビューに表示する dialog の選択。画面（entry）ごとに覚え、
 * ファイル（file）が変わると、すべて最初の表示に戻す。
 */
export function useDialogView(
  screen: Readonly<Ref<Screen | null>>,
  file: Readonly<Ref<unknown>>,
  entry: Readonly<Ref<unknown>>,
) {
  const views = computed(() => (screen.value ? listDialogs(screen.value) : []));
  const selected = ref(0);

  const others = new Map<unknown, { views: DialogView[]; selected: number }>();

  watch([views, file, entry], ([after, newFile, newEntry], [before, oldFile, oldEntry]) => {
    if (newFile !== oldFile) {
      others.clear();
      selected.value = 0;
      return;
    }
    let previous = { views: before, selected: selected.value };
    if (newEntry !== oldEntry) {
      others.set(oldEntry, previous);
      previous = others.get(newEntry) ?? { views: [], selected: 0 };
    }
    if (previous.views.length === 0) selected.value = 0;
    else if (after.length === 0 || previous.selected === NO_DIALOG) selected.value = previous.selected;
    else selected.value = followSelection(previous.views, previous.selected, after);
  });

  /** 選んでいる表示。dialog を表示しないときは undefined */
  const current = computed((): DialogView | undefined => views.value[selected.value]);
  const layers = computed(() => current.value?.layers ?? []);
  return { views, selected, current, layers };
}
