import { computed, ref, watch } from "vue";
import type { Ref } from "vue";
import { findAdded, followSelection, listDialogs } from "../core/dialogs";
import type { DialogView } from "../core/dialogs";
import type { Screen } from "../core/model";
import type { Revision } from "../document/useDocument";

/** dialog を表示しない */
export const NO_DIALOG = -1;

/** 最初の表示。背景を見せる。背景に部品がなければ、1つ目の dialog を見せる */
const firstView = (screen: Screen | null, views: DialogView[]) =>
  screen?.children.length === 0 && views.length > 0 ? 0 : NO_DIALOG;

/**
 * プレビューに表示する dialog の選択。ファイル（file）の画面（entry）ごとに覚え、
 * 別の内容に入れ替わると、すべて最初の表示に戻す。
 * 表示中の画面に dialog を書き足すと、それを選ぶ。
 */
export function useDialogView(
  screen: Readonly<Ref<Screen | null>>,
  file: Readonly<Ref<Revision>>,
  entry: Readonly<Ref<unknown>>,
) {
  const views = computed(() => (screen.value ? listDialogs(screen.value) : []));
  const selected = ref(firstView(screen.value, views.value));

  /** 最後に描けたときの dialog。まだ描けていなければ null */
  let known = screen.value && views.value;
  const others = new WeakMap<Revision, Map<unknown, { known: DialogView[] | null; selected: number }>>();

  watch([screen, views, file, entry], ([newScreen, after, newFile, newEntry], [, , oldFile, oldEntry]) => {
    const moved = newEntry !== oldEntry || newFile !== oldFile;
    if (moved) {
      const left = others.get(oldFile) ?? new Map();
      others.set(oldFile, left.set(oldEntry, { known, selected: selected.value }));
      const kept = others.get(newFile)?.get(newEntry);
      known = kept?.known ?? null;
      if (kept) selected.value = kept.selected;
    }

    const before = known;
    if (newScreen) known = after;
    if (!before) {
      selected.value = firstView(newScreen, after);
      return;
    }
    if (!newScreen) return;
    const added = moved ? null : findAdded(before, after);
    if (added !== null) selected.value = added;
    else if (selected.value !== NO_DIALOG) {
      selected.value = followSelection(before, selected.value, after) ?? firstView(newScreen, after);
    }
  });

  /** 選んでいる表示。dialog を表示しないときは undefined */
  const current = computed((): DialogView | undefined => views.value[selected.value]);
  const layers = computed(() => current.value?.layers ?? []);
  return { views, selected, current, layers };
}
