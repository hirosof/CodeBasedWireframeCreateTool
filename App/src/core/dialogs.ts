import type { Dialog, Screen } from "./model";

/** プレビューで選べる表示の1つ */
export interface DialogView {
  label: string;
  /** 外側から順に並べた dialog の名前 */
  names: string[];
  /** names を、書き出すファイル名に使うものに置き換えたもの */
  exportNames: string[];
  /** 重ねる順に並べた dialog。最後が選んだもの */
  layers: Dialog[];
}

/** 画面の dialog を、書いた順に並べる。中の dialog は、外側の直後に置く */
export function listDialogs(screen: Screen): DialogView[] {
  const views: DialogView[] = [];
  function visit(dialogs: Dialog[], outer: DialogView | null) {
    for (const dialog of dialogs) {
      const own = dialog.name || dialog.title.trim() || `ダイアログ${views.length + 1}`;
      const names = [...(outer?.names ?? []), own];
      const view = {
        label: names.join(" › "),
        names,
        exportNames: [...(outer?.exportNames ?? []), dialog.exportName || own],
        layers: [...(outer?.layers ?? []), dialog],
      };
      views.push(view);
      visit(dialog.dialogs, view);
    }
  }
  visit(screen.dialogs, null);
  return views;
}

/** 画像のファイル名に使う名前。「ユーザー一覧_編集_破棄の確認」のように、画面から順につなぐ */
export const imageTitle = (screenTitle: string, view: DialogView | undefined): string =>
  [screenTitle || "無題", ...(view?.exportNames ?? [])].join("_");

/**
 * 編集で dialog が変わった後に、選択していたものの番号を求める。消えていれば null。
 */
export function followSelection(
  before: readonly DialogView[],
  selected: number,
  after: readonly DialogView[],
): number | null {
  const { label } = before[selected];
  if (after[selected]?.label === label) return selected;
  const moved = after.findIndex((view) => view.label === label);
  if (moved >= 0) return moved;
  // 数が同じなら、名前を変えただけとみなす
  return before.length === after.length ? selected : null;
}

/** 編集で増えた dialog の番号を求める。複数なら最初のもの、増えていなければ null */
export function findAdded(before: readonly DialogView[], after: readonly DialogView[]): number | null {
  // 数が同じなら、名前を変えただけとみなす
  if (after.length <= before.length) return null;
  const labels = after.map((view) => view.label);
  const count = (list: readonly string[], label: string) => list.filter((item) => item === label).length;
  const old = before.map((view) => view.label);
  const added = labels.find((label) => count(labels, label) > count(old, label))!;
  // 複製して同じ名前になったときは、後ろを新しいものとみなす
  return labels.lastIndexOf(added);
}
