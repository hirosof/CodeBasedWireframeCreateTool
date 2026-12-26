import { computed, ref, watch } from "vue";
import type { Ref } from "vue";
import { followSelection, listDialogs } from "../core/dialogs";
import type { Screen } from "../core/model";

/** dialog を表示しない */
export const NO_DIALOG = -1;

/** プレビューに表示する dialog の選択。resetKey が変わると最初の表示に戻す */
export function useDialogView(screen: Readonly<Ref<Screen | null>>, resetKey: Readonly<Ref<unknown>>) {
  const views = computed(() => (screen.value ? listDialogs(screen.value) : []));
  const selected = ref(0);

  watch([views, resetKey], ([after, key], [before, previousKey]) => {
    if (key !== previousKey || before.length === 0) selected.value = 0;
    else if (after.length > 0 && selected.value !== NO_DIALOG) {
      selected.value = followSelection(before, selected.value, after);
    }
  });

  const layers = computed(() => views.value[selected.value]?.layers ?? []);
  return { views, selected, layers };
}
