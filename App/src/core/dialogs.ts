import type { Dialog, Screen } from "./model";

/** プレビューで選べる表示の1つ */
export interface DialogView {
  label: string;
  /** 重ねる順に並べた dialog。最後が選んだもの */
  layers: Dialog[];
}

/** 画面の dialog を、書いた順に並べる。中の dialog は、外側の直後に置く */
export function listDialogs(screen: Screen): DialogView[] {
  const views: DialogView[] = [];
  function visit(dialogs: Dialog[], outer: DialogView | null) {
    for (const dialog of dialogs) {
      const own = dialog.name || dialog.title.trim() || `ダイアログ${views.length + 1}`;
      const view = {
        label: outer ? `${outer.label} › ${own}` : own,
        layers: [...(outer?.layers ?? []), dialog],
      };
      views.push(view);
      visit(dialog.dialogs, view);
    }
  }
  visit(screen.dialogs, null);
  return views;
}

/**
 * 編集で dialog が変わった後に、選択していたものの番号を求める。
 * 見つからなければ最初のものにする。
 */
export function followSelection(
  before: readonly DialogView[],
  selected: number,
  after: readonly DialogView[],
): number {
  const { label } = before[selected];
  if (after[selected]?.label === label) return selected;
  const moved = after.findIndex((view) => view.label === label);
  if (moved >= 0) return moved;
  // 数が同じなら、名前を変えただけとみなす
  return before.length === after.length ? selected : 0;
}
